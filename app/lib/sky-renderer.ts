import {
  ACCENT,
  CURSOR_PULL,
  CURSOR_RADIUS,
  DRIFT,
  FAR,
  MAX_RIBBON_VERTICES,
  PARALLAX,
  PARTICLE_FLOATS,
  RELEASE_FLOAT,
  RELEASE_SECONDS,
  RIBBON_FLOATS,
  WRAP_MARGIN,
  type Point,
  type Pull,
  type Size,
} from "./starfield";

/** What one frame of the sky looks like. Positions are in CSS pixels. */
export interface SkyFrame {
  /** seconds on the sky's clock: drives the drift and the twinkle */
  time: number;
  /** seconds since the burst began; far past its end once everything has landed */
  sinceBurst: number;
  origin: Point;
  parallax: Point;
  pull: Pull;
  starCount: number;
  ribbons: Float32Array;
  ribbonVertices: number;
}

export interface SkyRenderer {
  resize(view: Size, pixelRatio: number): void;
  setStars(stars: Float32Array): void;
  /** Stardust flies with the stars until it is cleared with `null`. */
  setDust(dust: Float32Array | null): void;
  draw(frame: SkyFrame): void;
  /** Frees what the renderer made, leaving the context usable. */
  dispose(): void;
}

// GLSL wants a decimal point in every float
const f = (value: number): string => value.toFixed(4);

// Stars are sub-pixel dots, so each is a point sprite this many core radii
// across with a soft falloff inside it
const SPRITE = 5;
// the nearest stars get a wide, faint halo around the core
const HALO = 3.5;
const HALO_DEPTH = 0.95;

const PARTICLE_VERTEX = `
attribute vec2 a_home;
attribute vec2 a_bend;
attribute vec4 a_look; // core radius, brightness, temperature, depth
attribute vec4 a_when; // flight delay, flight length, release, phase

uniform vec2 u_view;
uniform vec2 u_origin;
uniform vec2 u_parallax;
uniform vec3 u_pull;
uniform float u_time;
uniform float u_burst;
uniform float u_pixels;
uniform float u_maxPoint;

varying vec4 v_colour;
varying float v_halo;

void main() {
  float depth = a_look.w;

  // settle() in starfield.ts does these same sums for the cursor's links
  vec2 span = u_view + ${f(WRAP_MARGIN * 2)};
  vec2 rest = a_home * u_view + vec2(${f(DRIFT.x)}, ${f(DRIFT.y)}) * depth * u_time;
  rest = mod(rest + ${f(WRAP_MARGIN)}, span) - ${f(WRAP_MARGIN)};

  // the burst: out from the origin, around the bend, into place
  float flight = clamp((u_burst - a_when.x) / a_when.y, 0.0, 1.0);
  float eased = min(1.0, (1.0 - pow(2.0, -10.0 * flight)) * 1.0009775);
  float left = 1.0 - eased;
  vec2 position = left * left * u_origin
    + 2.0 * left * eased * a_bend * u_view
    + eased * eased * rest;

  // stardust lets go of the name and floats off as it fades
  float gone = smoothstep(a_when.z, a_when.z + ${f(RELEASE_SECONDS)}, u_burst);
  position += vec2(cos(a_when.w), sin(a_when.w) - 0.6) * gone * ${f(RELEASE_FLOAT)};

  position -= u_parallax * ${f(PARALLAX)} * depth;
  vec2 toward = u_pull.xy - position;
  float apart = length(toward);
  float reach = max(0.0, 1.0 - apart / ${f(CURSOR_RADIUS)});
  position += toward / max(apart, 0.001)
    * reach * reach * ${f(CURSOR_PULL)} * max(depth - ${f(FAR)}, 0.0) * u_pull.z;

  // stardust glitters; stars twinkle slowly
  float rate = mix(9.0, 1.2, step(0.01, depth)) * (0.5 + fract(a_when.w * 3.7));
  float twinkle = 0.72 + 0.28 * sin(u_time * rate + a_when.w * 5.0);
  // white hot as it leaves the burst, cooling as it lands
  float heat = 1.0 + 1.6 * left * left;
  float alpha = a_look.y * twinkle * heat * smoothstep(0.0, 0.04, flight) * (1.0 - gone);

  v_halo = step(${f(HALO_DEPTH)}, depth);
  float size = a_look.x * ${f(SPRITE)} * u_pixels
    * (1.0 + 0.5 * left) * (1.0 - 0.4 * gone) * mix(1.0, ${f(HALO)}, v_halo);
  // a sprite can't be smaller than a couple of pixels, so dim it instead
  float shown = max(size, 2.0);
  alpha *= (size * size) / (shown * shown);
  gl_PointSize = min(shown, u_maxPoint);

  vec3 tint = a_look.z < 0.5
    ? mix(vec3(1.0, 0.8, 0.62), vec3(1.0), a_look.z * 2.0)
    : mix(vec3(1.0), vec3(0.72, 0.79, 1.0), a_look.z * 2.0 - 1.0);
  v_colour = vec4(tint * alpha, alpha);

  vec2 clip = position / u_view * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const PARTICLE_FRAGMENT = `
precision mediump float;
varying vec4 v_colour;
varying float v_halo;

void main() {
  vec2 offset = gl_PointCoord * 2.0 - 1.0;
  float spread = dot(offset, offset);
  float scale = mix(1.0, ${f(HALO * HALO)}, v_halo);
  float core = exp(-spread * scale * 5.0);
  float halo = v_halo * 0.18 * exp(-spread * 5.0);
  gl_FragColor = v_colour * core
    + vec4(${ACCENT.map(f).join(", ")}, 1.0) * v_colour.a * halo;
}`;

const RIBBON_VERTEX = `
attribute vec2 a_position;
attribute float a_edge;
attribute vec4 a_colour;
uniform vec2 u_view;
varying float v_edge;
varying vec4 v_colour;

void main() {
  v_edge = a_edge;
  v_colour = a_colour;
  vec2 clip = a_position / u_view * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const RIBBON_FRAGMENT = `
precision mediump float;
varying float v_edge;
varying vec4 v_colour;

void main() {
  gl_FragColor = v_colour * (1.0 - smoothstep(0.3, 1.0, abs(v_edge)));
}`;

function compile(
  gl: WebGLRenderingContext,
  vertex: string,
  fragment: string,
  attributes: string[],
): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  attributes.forEach((name, index) =>
    gl.bindAttribLocation(program, index, name),
  );
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

const BYTES = Float32Array.BYTES_PER_ELEMENT;

/**
 * Draws the sky with WebGL: every star and mote of stardust is one point
 * sprite whose whole flight is worked out on the GPU from the two clocks in
 * the frame, so a frame costs a handful of uniforms and a draw call. Returns
 * null if the shaders won't build.
 */
export function createSkyRenderer(
  gl: WebGLRenderingContext,
): SkyRenderer | null {
  const particles = compile(gl, PARTICLE_VERTEX, PARTICLE_FRAGMENT, [
    "a_home",
    "a_bend",
    "a_look",
    "a_when",
  ]);
  const ribbons = compile(gl, RIBBON_VERTEX, RIBBON_FRAGMENT, [
    "a_position",
    "a_edge",
    "a_colour",
  ]);
  if (!particles || !ribbons) return null;

  const uniform = (program: WebGLProgram, name: string) =>
    gl.getUniformLocation(program, name);
  const u = {
    view: uniform(particles, "u_view"),
    origin: uniform(particles, "u_origin"),
    parallax: uniform(particles, "u_parallax"),
    pull: uniform(particles, "u_pull"),
    time: uniform(particles, "u_time"),
    burst: uniform(particles, "u_burst"),
    pixels: uniform(particles, "u_pixels"),
    maxPoint: uniform(particles, "u_maxPoint"),
    ribbonView: uniform(ribbons, "u_view"),
  };

  const starBuffer = gl.createBuffer();
  const ribbonBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    MAX_RIBBON_VERTICES * RIBBON_FLOATS * BYTES,
    gl.DYNAMIC_DRAW,
  );
  let dustBuffer: WebGLBuffer | null = null;
  let dustCount = 0;
  const view: Size = { width: 1, height: 1 };
  let pixels = 1;
  const maxPoint = (
    gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array
  )[1];

  // light adds up where particles overlap, which is what makes the burst flare
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);
  for (let index = 0; index < 4; index++) gl.enableVertexAttribArray(index);

  const drawParticles = (buffer: WebGLBuffer | null, count: number) => {
    const stride = PARTICLE_FLOATS * BYTES;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 2 * BYTES);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 4 * BYTES);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 8 * BYTES);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  return {
    resize(size, pixelRatio) {
      view.width = size.width;
      view.height = size.height;
      pixels = pixelRatio;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    },

    setStars(stars) {
      gl.bindBuffer(gl.ARRAY_BUFFER, starBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
    },

    setDust(dust) {
      gl.deleteBuffer(dustBuffer);
      dustBuffer = dust && gl.createBuffer();
      dustCount = dust ? dust.length / PARTICLE_FLOATS : 0;
      if (dust) {
        gl.bindBuffer(gl.ARRAY_BUFFER, dustBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, dust, gl.STATIC_DRAW);
      }
    },

    draw(frame) {
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(particles);
      gl.uniform2f(u.view, view.width, view.height);
      gl.uniform2f(u.origin, frame.origin.x, frame.origin.y);
      gl.uniform2f(u.parallax, frame.parallax.x, frame.parallax.y);
      gl.uniform3f(u.pull, frame.pull.x, frame.pull.y, frame.pull.strength);
      gl.uniform1f(u.time, frame.time);
      gl.uniform1f(u.burst, frame.sinceBurst);
      gl.uniform1f(u.pixels, pixels);
      gl.uniform1f(u.maxPoint, maxPoint);
      drawParticles(starBuffer, frame.starCount);
      if (dustBuffer) drawParticles(dustBuffer, dustCount);

      if (frame.ribbonVertices > 0) {
        const stride = RIBBON_FLOATS * BYTES;
        gl.useProgram(ribbons);
        gl.uniform2f(u.ribbonView, view.width, view.height);
        gl.bindBuffer(gl.ARRAY_BUFFER, ribbonBuffer);
        gl.bufferSubData(
          gl.ARRAY_BUFFER,
          0,
          frame.ribbons.subarray(0, frame.ribbonVertices * RIBBON_FLOATS),
        );
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
        gl.vertexAttribPointer(1, 1, gl.FLOAT, false, stride, 2 * BYTES);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 3 * BYTES);
        gl.drawArrays(gl.TRIANGLES, 0, frame.ribbonVertices);
      }
    },

    dispose() {
      gl.deleteBuffer(starBuffer);
      gl.deleteBuffer(dustBuffer);
      gl.deleteBuffer(ribbonBuffer);
      gl.deleteProgram(particles);
      gl.deleteProgram(ribbons);
    },
  };
}
