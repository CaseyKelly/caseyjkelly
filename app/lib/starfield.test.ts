import { describe, expect, it } from "vitest";
import {
  BURST_SECONDS,
  CURSOR_RADIUS,
  DRIFT,
  MAX_RIBBON_VERTICES,
  NAME_FORMS_AT,
  PARALLAX,
  PARTICLE_FLOATS,
  RELEASE_SECONDS,
  RIBBON_FLOATS,
  STARDUST_SECONDS,
  WRAP_MARGIN,
  createDust,
  createMeteor,
  createStars,
  headStart,
  linkStars,
  settle,
  starsFor,
  streakMeteor,
} from "./starfield";
import { seeded } from "./random";

const view = { width: 1000, height: 500 };
const centre = { x: 0.5, y: 0.5 };
const still = { x: 0, y: 0 };
const noPull = { x: 0, y: 0, strength: 0 };
const RIBBON = 6;

// where things sit in a particle, as documented on PARTICLE_FLOATS
const BRIGHTNESS = 5;
const DEPTH = 7;
const DELAY = 8;
const FLIGHT = 9;
const RELEASE = 10;
const star = (x: number, y: number, depth: number, brightness = 1) => {
  const particle = new Float32Array(PARTICLE_FLOATS);
  particle.set([x, y], 0);
  particle[BRIGHTNESS] = brightness;
  particle[DEPTH] = depth;
  return particle;
};
const sky = (...stars: Float32Array[]) => {
  const all = new Float32Array(stars.length * PARTICLE_FLOATS);
  stars.forEach((particle, i) => all.set(particle, i * PARTICLE_FLOATS));
  return all;
};
const each = (particles: Float32Array) =>
  Array.from({ length: particles.length / PARTICLE_FLOATS }, (_, i) =>
    particles.subarray(i * PARTICLE_FLOATS, (i + 1) * PARTICLE_FLOATS),
  );

describe("headStart", () => {
  it("starts from the beginning when there is stardust to watch gather", () => {
    expect(headStart(true)).toBe(0);
  });

  it("skips to just before the name forms when there is none", () => {
    expect(headStart(false)).toBeGreaterThan(0);
    expect(headStart(false)).toBeLessThan(NAME_FORMS_AT);
  });
});

describe("starsFor", () => {
  it("draws more stars in a bigger view, up to a cap", () => {
    expect(starsFor({ width: 400, height: 800 })).toBe(200);
    expect(starsFor({ width: 1600, height: 900 })).toBe(900);
    expect(starsFor({ width: 8000, height: 4000 })).toBe(4000);
  });
});

describe("createStars", () => {
  const stars = each(createStars(seeded(1), centre));

  it("rests every star inside the view", () => {
    for (const [x, y] of stars) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });

  it("crowds a band of stars along the diagonal", () => {
    const nearDiagonal = stars.filter(([x, y]) => Math.abs(x - y) < 0.3);
    // an even scatter would put about half of them there
    expect(nearDiagonal.length / stars.length).toBeGreaterThan(0.65);
  });

  it("spreads that band evenly through the pool, so a small view gets its share", () => {
    const nearDiagonal = stars
      .slice(0, 200)
      .filter(([x, y]) => Math.abs(x - y) < 0.3);
    expect(nearDiagonal.length / 200).toBeGreaterThan(0.6);
  });

  it("lands every star by the end of the burst and never lets go of it", () => {
    for (const particle of stars) {
      expect(particle[DELAY] + particle[FLIGHT]).toBeLessThanOrEqual(
        BURST_SECONDS,
      );
      expect(particle[RELEASE]).toBeGreaterThan(1e4);
    }
  });

  it("is the same sky for the same random numbers", () => {
    expect(createStars(seeded(7), centre)).toEqual(
      createStars(seeded(7), centre),
    );
  });
});

describe("createDust", () => {
  const targets = new Float32Array([100, 250, 500, 250, 900, 260]);
  const origin = { x: 500, y: 250 };
  const dust = each(createDust(seeded(2), targets, view, origin, 0.8));

  it("aims one mote at each target", () => {
    expect(dust).toHaveLength(3);
    expect(dust[0][0]).toBeCloseTo(0.1);
    expect(dust[0][1]).toBeCloseTo(0.5);
    expect(dust[2][0]).toBeCloseTo(0.9);
    expect(dust[2][1]).toBeCloseTo(0.52);
  });

  it("keeps the dust still against the cursor, so it stays on the letters", () => {
    for (const mote of dust) expect(mote[DEPTH]).toBe(0);
  });

  it("forms the middle of the name first", () => {
    // the mote at the origin can only wait out its own jitter
    expect(dust[1][DELAY]).toBeLessThan(0.1);
    expect(dust[0][DELAY]).toBeGreaterThan(0.1);
  });

  it("is all gone by the time the stardust is cleared away", () => {
    for (const mote of dust) {
      expect(mote[RELEASE] + RELEASE_SECONDS).toBeLessThanOrEqual(
        STARDUST_SECONDS + 1e-6,
      );
    }
  });
});

describe("settle", () => {
  const at = (
    stars: Float32Array,
    time: number,
    parallax = still,
    pull = noPull,
  ) => {
    const out = { x: 0, y: 0 };
    settle(stars, 0, time, view, parallax, pull, out);
    return out;
  };

  it("rests a star at its place in the view", () => {
    expect(at(sky(star(0.25, 0.5, 1)), 0)).toEqual({ x: 250, y: 250 });
  });

  it("drifts near stars faster than far ones", () => {
    const near = at(sky(star(0.5, 0.5, 1)), 10);
    const far = at(sky(star(0.5, 0.5, 0.2)), 10);
    expect(near.x).toBeCloseTo(500 + DRIFT.x * 10);
    expect(near.y).toBeCloseTo(250 + DRIFT.y * 10);
    expect(far.x).toBeCloseTo(500 + DRIFT.x * 2);
  });

  it("brings a star that drifts off one edge back in on the other", () => {
    const span = view.width + WRAP_MARGIN * 2;
    const laps = at(sky(star(0.5, 0.5, 1)), (span * 3) / -DRIFT.x);
    expect(laps.x).toBeCloseTo(500, 0);
    const justGone = at(sky(star(0, 0.5, 1)), (WRAP_MARGIN + 5) / -DRIFT.x);
    expect(justGone.x).toBeCloseTo(view.width + WRAP_MARGIN - 5, 0);
  });

  it("shifts near stars against the cursor", () => {
    const shifted = at(sky(star(0.5, 0.5, 1)), 0, { x: 1, y: -1 });
    expect(shifted).toEqual({ x: 500 - PARALLAX, y: 250 + PARALLAX });
  });

  it("tugs near stars toward the cursor, and only inside its reach", () => {
    const pull = { x: 600, y: 250, strength: 1 };
    const tugged = at(sky(star(0.5, 0.5, 1)), 0, still, pull);
    expect(tugged.x).toBeGreaterThan(500);
    expect(tugged.x).toBeLessThan(600);
    expect(tugged.y).toBe(250);

    const outOfReach = { x: 500 + CURSOR_RADIUS + 1, y: 250, strength: 1 };
    expect(at(sky(star(0.5, 0.5, 1)), 0, still, outOfReach).x).toBe(500);
  });
});

describe("linkStars", () => {
  const pointer = { x: 500, y: 250 };
  const pull = { ...pointer, strength: 1 };
  const out = new Float32Array(MAX_RIBBON_VERTICES * RIBBON_FLOATS);
  const link = (stars: Float32Array, strength = 1) =>
    linkStars(
      stars,
      stars.length / PARTICLE_FLOATS,
      0,
      view,
      still,
      { ...pull, strength },
      pointer,
      out,
    );

  it("draws nothing while the cursor is away", () => {
    expect(link(sky(star(0.5, 0.5, 1)), 0)).toBe(0);
  });

  it("joins the pointer to each bright star nearby, and those stars to each other", () => {
    const pair = sky(star(0.46, 0.5, 1), star(0.54, 0.5, 1));
    // two spokes and the line between the pair
    expect(link(pair)).toBe(3 * RIBBON);
    // the first spoke starts at the pointer, one vertex on each of its edges
    expect(out[0]).toBeCloseTo(500);
    expect((out[1] + out[RIBBON_FLOATS + 1]) / 2).toBeCloseTo(250);
  });

  it("leaves out faint, far-off stars and ones beyond the cursor's reach", () => {
    expect(link(sky(star(0.46, 0.5, 0.3)))).toBe(0);
    expect(link(sky(star(0.9, 0.5, 1)))).toBe(0);
  });

  it("doesn't join stars that sit far apart", () => {
    const apart = sky(star(0.36, 0.5, 1), star(0.64, 0.5, 1));
    // a spoke to each, and nothing between them
    expect(link(apart)).toBe(2 * RIBBON);
  });

  it("stops at the room it has, however crowded the sky", () => {
    const crowd = sky(
      ...Array.from({ length: 200 }, (_, i) =>
        star(0.5 + Math.cos(i) * 0.03, 0.5 + Math.sin(i) * 0.06, 1),
      ),
    );
    expect(link(crowd)).toBeLessThanOrEqual(MAX_RIBBON_VERTICES);
  });
});

describe("meteors", () => {
  const out = new Float32Array(MAX_RIBBON_VERTICES * RIBBON_FLOATS);

  it("fall down and to the left from the upper sky", () => {
    const meteor = createMeteor(seeded(3), view, 12);
    expect(meteor.vx).toBeLessThan(0);
    expect(meteor.vy).toBeGreaterThan(0);
    expect(meteor.y).toBeLessThan(view.height * 0.3);
    expect(meteor.born).toBe(12);
  });

  it("streak as two tapering ribbons after whatever is already drawn", () => {
    const meteor = createMeteor(seeded(3), view, 0);
    expect(streakMeteor(meteor, 0.2, view, out, RIBBON)).toBe(3 * RIBBON);
    // the tail's last vertex has faded to nothing
    expect(out[3 * RIBBON * RIBBON_FLOATS - 1]).toBe(0);
  });

  it("are over once they have left the view", () => {
    const meteor = createMeteor(seeded(3), view, 0);
    expect(streakMeteor(meteor, 30, view, out, 0)).toBe(-1);
  });
});
