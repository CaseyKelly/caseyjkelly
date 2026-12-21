/**
 * The night sky as plain data and maths: where each star rests, how the
 * opening burst throws it there, the stardust that spells a name on the way,
 * and what the cursor links up. Nothing here touches the DOM or WebGL;
 * sky-renderer.ts draws what this describes.
 */

import type { Random } from "./random";

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Where the cursor's pull is centred, and how much of it is switched on (0 to 1). */
export interface Pull extends Point {
  strength: number;
}

/**
 * One particle is twelve floats: its resting place and the point its flight
 * bends toward (both as fractions of the view), then core radius in pixels,
 * brightness, colour temperature (0 warm, 1 cool) and depth, then the delay
 * and length of its flight, when it lets go, and a phase for its twinkle.
 */
export const PARTICLE_FLOATS = 12;
const HOME = 0;
const BEND = 2;
const RADIUS = 4;
const BRIGHTNESS = 5;
const TEMPERATURE = 6;
const DEPTH = 7;
const DELAY = 8;
const FLIGHT = 9;
const RELEASE = 10;
const PHASE = 11;

/** A ribbon vertex: position in pixels, which edge it sits on (-1 or 1), premultiplied colour. */
export const RIBBON_FLOATS = 7;
const RIBBON_VERTICES = 6;
/** room for the cursor's whole constellation and a shooting star */
export const MAX_RIBBON_VERTICES = 240 * RIBBON_VERTICES;

const MAX_STARS = 4000;
const PIXELS_PER_STAR = 1600;
/** share of the stars that crowd into the band of light across the sky */
const BAND_SHARE = 0.6;
const BAND_WIDTH = 0.075;
/** depth is parallax: 0 never moves (stardust), stars run from far to near */
export const FAR = 0.2;
/** only stars this near are bright enough to join a constellation */
const LINK_DEPTH = FAR + 0.3;
// far past any burst, yet small enough that a float can still tell it from
// the same moment plus the time a mote takes to fade
const NEVER = 1e5;

/** how far past each edge a star drifts before it comes back in on the other side */
export const WRAP_MARGIN = 20;
/** the nearest stars slide this many pixels a second; farther ones lag behind */
export const DRIFT: Point = { x: -2.4, y: 1.1 };
/** how far the nearest stars shift against the cursor */
export const PARALLAX = 28;
export const CURSOR_RADIUS = 230;
export const CURSOR_PULL = 30;
const LINK_DISTANCE = 125;
/** tailwind indigo-300, as red, green and blue from 0 to 1 */
export const ACCENT = [165 / 255, 180 / 255, 252 / 255];

/** seconds after the burst by which every star has landed */
export const BURST_SECONDS = 2.9;
/** seconds after the burst when the stardust reads as the name */
export const NAME_FORMS_AT = 0.75;
/**
 * How far into the opening a burst begins: with no stardust to watch gather,
 * whatever follows the burst skips to just before the name would have formed.
 */
/** seconds the page waits to hear from the sky before opening without it */
export const MAX_SKY_WAIT = 1;

export function headStart(spelled: boolean): number {
  return spelled ? 0 : NAME_FORMS_AT - 0.1;
}
/** how long a mote of stardust takes to fade once it lets go */
export const RELEASE_SECONDS = 0.8;
/** how far a mote floats off while it fades */
export const RELEASE_FLOAT = 26;
const HOLD_SECONDS = 1.15;
/** seconds after the burst by which the last mote of stardust is gone */
export const STARDUST_SECONDS = HOLD_SECONDS + 0.7 + RELEASE_SECONDS;

const METEOR_LENGTH = 170;
const METEOR_FADE_IN = 0.17;

const TURN = Math.PI * 2;

export function starsFor({ width, height }: Size): number {
  return Math.min(MAX_STARS, Math.round((width * height) / PIXELS_PER_STAR));
}

/**
 * Every star the sky could need, in an order where any first few are an even
 * sample of the whole, so a smaller view simply draws fewer. `origin` is
 * where the burst starts, as a fraction of the view.
 */
export function createStars(random: Random, origin: Point): Float32Array {
  const stars = new Float32Array(MAX_STARS * PARTICLE_FLOATS);
  for (let i = 0; i < MAX_STARS; i++) {
    const at = i * PARTICLE_FLOATS;
    let x = random();
    let y = random();
    // depth from 0 (far) to 1 (near); near stars are bigger and brighter
    let z = random() ** 1.6;
    let radius = 0.35 + z * 1.5;
    let brightness = 0.25 + z * 0.65;

    if (random() < BAND_SHARE) {
      // a faint, far-off crowd along the diagonal, thickest down its middle
      do {
        const along = random();
        const across = (random() + random() + random() - 1.5) * 2 * BAND_WIDTH;
        x = along + across;
        y = along - across;
      } while (x < 0 || x > 1 || y < 0 || y > 1);
      z = random() * 0.12;
      radius = 0.3 + random() ** 2 * 0.4;
      brightness = 0.16 + random() * 0.3;
    }

    // arc out from the burst instead of flying dead straight
    const turn = (random() - 0.5) * 1.4;
    const dx = (x - origin.x) * 0.55;
    const dy = (y - origin.y) * 0.55;
    stars[at + HOME] = x;
    stars[at + HOME + 1] = y;
    stars[at + BEND] = origin.x + dx * Math.cos(turn) - dy * Math.sin(turn);
    stars[at + BEND + 1] = origin.y + dx * Math.sin(turn) + dy * Math.cos(turn);
    stars[at + RADIUS] = radius;
    stars[at + BRIGHTNESS] = brightness;
    // mostly blue-white, with the odd warm one
    stars[at + TEMPERATURE] =
      random() < 0.14 ? random() * 0.35 : 0.5 + random() * 0.5;
    stars[at + DEPTH] = FAR + z;
    // far stars arrive a little later than near ones
    stars[at + DELAY] = (1 - z) * 0.5;
    stars[at + FLIGHT] = BURST_SECONDS - 0.5;
    stars[at + RELEASE] = NEVER;
    stars[at + PHASE] = random() * TURN;
  }
  return stars;
}

/**
 * Stardust that flies out of the burst, curls back and settles on `targets`
 * (x,y pairs in pixels, the ink of the name), then lets go and drifts off.
 * The middle of the name forms first.
 */
export function createDust(
  random: Random,
  targets: Float32Array,
  view: Size,
  origin: Point,
  radius: number,
): Float32Array {
  const count = targets.length / 2;
  const dust = new Float32Array(count * PARTICLE_FLOATS);
  let reach = 1;
  for (let i = 0; i < count; i++) {
    reach = Math.max(
      reach,
      Math.hypot(targets[i * 2] - origin.x, targets[i * 2 + 1] - origin.y),
    );
  }

  for (let i = 0; i < count; i++) {
    const at = i * PARTICLE_FLOATS;
    const x = targets[i * 2];
    const y = targets[i * 2 + 1];
    const dx = x - origin.x;
    const dy = y - origin.y;
    const outward = Math.hypot(dx, dy) / reach;
    // thrown past its place and off to one side, so it has to curl back in
    const turn = (random() - 0.5) * 2.6;
    const overshoot = 1.15 + random() * 1.2;
    const flare = 30 + random() * 110;
    const flareAngle = random() * TURN;
    const bendX =
      origin.x +
      (dx * Math.cos(turn) - dy * Math.sin(turn)) * overshoot +
      Math.cos(flareAngle) * flare;
    const bendY =
      origin.y +
      (dx * Math.sin(turn) + dy * Math.cos(turn)) * overshoot +
      Math.sin(flareAngle) * flare;

    dust[at + HOME] = x / view.width;
    dust[at + HOME + 1] = y / view.height;
    dust[at + BEND] = bendX / view.width;
    dust[at + BEND + 1] = bendY / view.height;
    dust[at + RADIUS] = radius * (0.7 + random() * 0.6);
    dust[at + BRIGHTNESS] = 0.5 + random() * 0.5;
    dust[at + TEMPERATURE] = 0.55 + random() * 0.45;
    dust[at + DEPTH] = 0;
    dust[at + DELAY] = outward * 0.16 + random() * 0.1;
    dust[at + FLIGHT] = 0.85 + random() * 0.35;
    dust[at + RELEASE] = HOLD_SECONDS + outward * 0.25 + random() * 0.45;
    dust[at + PHASE] = random() * TURN;
  }
  return dust;
}

const wrap = (value: number, size: number): number => {
  const span = size + WRAP_MARGIN * 2;
  return ((((value + WRAP_MARGIN) % span) + span) % span) - WRAP_MARGIN;
};

/**
 * Where a landed star is on screen, in pixels: its resting place, slid along
 * by the drift, shifted against the cursor and tugged toward it. The vertex
 * shader in sky-renderer.ts does the same sums for every particle; change one
 * and change the other.
 */
export function settle(
  stars: Float32Array,
  index: number,
  time: number,
  view: Size,
  parallax: Point,
  pull: Pull,
  out: Point,
): void {
  const at = index * PARTICLE_FLOATS;
  const depth = stars[at + DEPTH];
  const x =
    wrap(stars[at + HOME] * view.width + DRIFT.x * depth * time, view.width) -
    parallax.x * PARALLAX * depth;
  const y =
    wrap(
      stars[at + HOME + 1] * view.height + DRIFT.y * depth * time,
      view.height,
    ) -
    parallax.y * PARALLAX * depth;
  const dx = pull.x - x;
  const dy = pull.y - y;
  const distance = Math.hypot(dx, dy);
  const reach = Math.max(0, 1 - distance / CURSOR_RADIUS);
  const tug =
    (reach * reach * CURSOR_PULL * Math.max(depth - FAR, 0) * pull.strength) /
    Math.max(distance, 0.001);
  out.x = x + dx * tug;
  out.y = y + dy * tug;
}

/** Appends one soft-edged line from a to b, each end with its own half-width and colour. */
function ribbon(
  out: Float32Array,
  vertices: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  halfA: number,
  halfB: number,
  colourA: readonly number[],
  alphaA: number,
  colourB: readonly number[],
  alphaB: number,
): number {
  if (vertices + RIBBON_VERTICES > MAX_RIBBON_VERTICES) return vertices;
  const length = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / length;
  const ny = (bx - ax) / length;
  let at = vertices * RIBBON_FLOATS;
  const vertex = (
    x: number,
    y: number,
    half: number,
    edge: number,
    colour: readonly number[],
    alpha: number,
  ) => {
    out[at++] = x + nx * half * edge;
    out[at++] = y + ny * half * edge;
    out[at++] = edge;
    out[at++] = colour[0] * alpha;
    out[at++] = colour[1] * alpha;
    out[at++] = colour[2] * alpha;
    out[at++] = alpha;
  };
  vertex(ax, ay, halfA, -1, colourA, alphaA);
  vertex(ax, ay, halfA, 1, colourA, alphaA);
  vertex(bx, by, halfB, -1, colourB, alphaB);
  vertex(ax, ay, halfA, 1, colourA, alphaA);
  vertex(bx, by, halfB, 1, colourB, alphaB);
  vertex(bx, by, halfB, -1, colourB, alphaB);
  return vertices + RIBBON_VERTICES;
}

// scratch space, reused every frame so that linking allocates nothing
const MAX_LINKED = 48;
const linkedX = new Float32Array(MAX_LINKED);
const linkedY = new Float32Array(MAX_LINKED);
const linkedGlow = new Float32Array(MAX_LINKED);
const settled: Point = { x: 0, y: 0 };
const LINK_HALF_WIDTH = 0.9;

/**
 * The constellation the cursor draws: a line from the pointer to each bright
 * star near it, and between those stars where they sit close together. Writes
 * ribbon vertices to `out` and returns how many `out` then holds.
 */
export function linkStars(
  stars: Float32Array,
  count: number,
  time: number,
  view: Size,
  parallax: Point,
  pull: Pull,
  pointer: Point,
  out: Float32Array,
): number {
  let vertices = 0;
  if (pull.strength <= 0.002) return vertices;
  let linked = 0;
  for (let i = 0; i < count && linked < MAX_LINKED; i++) {
    const at = i * PARTICLE_FLOATS;
    if (stars[at + DEPTH] < LINK_DEPTH) continue;
    settle(stars, i, time, view, parallax, pull, settled);
    const distance = Math.hypot(settled.x - pointer.x, settled.y - pointer.y);
    if (distance > CURSOR_RADIUS) continue;
    linkedX[linked] = settled.x;
    linkedY[linked] = settled.y;
    linkedGlow[linked] = stars[at + BRIGHTNESS] * pull.strength;
    linked += 1;

    const spoke = 1 - distance / (CURSOR_RADIUS * 0.8);
    if (spoke > 0) {
      const alpha = spoke * 0.75 * linkedGlow[linked - 1];
      vertices = ribbon(
        out,
        vertices,
        pointer.x,
        pointer.y,
        settled.x,
        settled.y,
        LINK_HALF_WIDTH,
        LINK_HALF_WIDTH,
        ACCENT,
        alpha,
        ACCENT,
        alpha,
      );
    }
  }

  for (let a = 0; a < linked; a++) {
    for (let b = a + 1; b < linked; b++) {
      const apart = Math.hypot(
        linkedX[a] - linkedX[b],
        linkedY[a] - linkedY[b],
      );
      if (apart > LINK_DISTANCE) continue;
      // brightest where the pair sits right under the pointer
      const near =
        1 -
        Math.hypot(
          (linkedX[a] + linkedX[b]) / 2 - pointer.x,
          (linkedY[a] + linkedY[b]) / 2 - pointer.y,
        ) /
          CURSOR_RADIUS;
      const alpha =
        (1 - apart / LINK_DISTANCE) *
        Math.max(near, 0) *
        Math.min(linkedGlow[a], linkedGlow[b]);
      vertices = ribbon(
        out,
        vertices,
        linkedX[a],
        linkedY[a],
        linkedX[b],
        linkedY[b],
        LINK_HALF_WIDTH,
        LINK_HALF_WIDTH,
        ACCENT,
        alpha,
        ACCENT,
        alpha,
      );
    }
  }
  return vertices;
}

export interface Meteor extends Point {
  /** pixels a second */
  vx: number;
  vy: number;
  /** when it appeared, on the sky's clock */
  born: number;
}

/** A shooting star that crosses the upper sky, down and to the left. */
export function createMeteor(random: Random, view: Size, now: number): Meteor {
  const speed = 540 + random() * 360;
  const angle = Math.PI * (0.78 + random() * 0.1);
  return {
    x: view.width * (0.35 + random() * 0.75),
    y: -20 + random() * view.height * 0.3,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    born: now,
  };
}

const WHITE = [1, 1, 1];

/**
 * Appends a meteor's streak to `out`: a bright head tapering to nothing.
 * Returns the vertices `out` then holds, or -1 once the meteor has left the view.
 */
export function streakMeteor(
  meteor: Meteor,
  now: number,
  view: Size,
  out: Float32Array,
  vertices: number,
): number {
  const age = now - meteor.born;
  const x = meteor.x + meteor.vx * age;
  const y = meteor.y + meteor.vy * age;
  if (x < -METEOR_LENGTH || y > view.height + METEOR_LENGTH) return -1;
  const speed = Math.hypot(meteor.vx, meteor.vy);
  const ux = meteor.vx / speed;
  const uy = meteor.vy / speed;
  const fade = Math.min(1, age / METEOR_FADE_IN);
  const midX = x - ux * METEOR_LENGTH * 0.3;
  const midY = y - uy * METEOR_LENGTH * 0.3;
  vertices = ribbon(
    out,
    vertices,
    x,
    y,
    midX,
    midY,
    1.5,
    1.1,
    WHITE,
    0.9 * fade,
    ACCENT,
    0.35 * fade,
  );
  return ribbon(
    out,
    vertices,
    midX,
    midY,
    x - ux * METEOR_LENGTH,
    y - uy * METEOR_LENGTH,
    1.1,
    0.3,
    ACCENT,
    0.35 * fade,
    ACCENT,
    0,
  );
}
