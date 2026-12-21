import { describe, expect, it } from "vitest";
import {
  PANORAMA,
  RIDGES,
  crest,
  silhouette,
  type CrestPoint,
} from "./mountains";

// how high a crest stands at x, on the straight line between its two nearest points
const heightAt = (points: CrestPoint[], x: number) => {
  const after = points.findIndex((point) => point.x >= x);
  const [from, to] = [points[after - 1], points[after]];
  const along = (x - from.x) / (to.x - from.x);
  return from.height + (to.height - from.height) * along;
};

describe("crest", () => {
  it("keeps every knot, in order, with crags between them", () => {
    for (const ridge of RIDGES) {
      const points = crest(ridge);
      for (const [x, height] of ridge.knots) {
        expect(points).toContainEqual({ x, height });
      }
      expect(points.length).toBeGreaterThan(ridge.knots.length);
      for (let i = 1; i < points.length; i++) {
        expect(points[i].x).toBeGreaterThan(points[i - 1].x);
      }
    }
  });

  it("splits no finer than the ridge's step, and leaves nothing wider", () => {
    for (const ridge of RIDGES) {
      const points = crest(ridge);
      for (let i = 1; i < points.length; i++) {
        const apart = points[i].x - points[i - 1].x;
        expect(apart).toBeLessThanOrEqual(ridge.step);
        expect(apart).toBeGreaterThan(ridge.step / 4);
      }
    }
  });

  it("is the same ridge every time", () => {
    for (const ridge of RIDGES) {
      expect(crest(ridge)).toEqual(crest(ridge));
    }
  });

  it("runs past both sides of the panorama and stays inside its height", () => {
    for (const ridge of RIDGES) {
      const points = crest(ridge);
      expect(points[0].x).toBeLessThan(0);
      expect(points[points.length - 1].x).toBeGreaterThan(PANORAMA.width);
      for (const { height } of points) {
        expect(height).toBeGreaterThan(0);
        expect(height).toBeLessThan(PANORAMA.height);
      }
    }
  });

  it("leaves a stretch flat where its knot asks for no crags", () => {
    const points = crest({
      seed: 1,
      roughness: 0.5,
      step: 4,
      knots: [
        [0, 10, 0],
        [64, 10],
        [128, 10],
      ],
    });
    const flat = points.filter(({ x }) => x <= 64);
    expect(flat.length).toBeGreaterThan(2);
    expect(flat.every(({ height }) => height === 10)).toBe(true);
    expect(points.some(({ height }) => height !== 10)).toBe(true);
  });
});

describe("the ridges", () => {
  it("stand clear above the one in front, all the way across", () => {
    const [far, mid, near] = RIDGES.map(crest);
    for (let x = 0; x <= PANORAMA.width; x += 10) {
      expect(heightAt(far, x)).toBeGreaterThan(heightAt(mid, x) + 12);
      expect(heightAt(mid, x)).toBeGreaterThan(heightAt(near, x) + 8);
    }
  });

  it("dip in the middle of the page, where the city stands", () => {
    const [far] = RIDGES.map(crest);
    const middle = heightAt(far, PANORAMA.width / 2);
    expect(middle).toBeLessThan(heightAt(far, 886));
    expect(middle).toBeLessThan(heightAt(far, 1566));
    expect(middle).toBeLessThan(PANORAMA.height / 2);
  });
});

describe("silhouette", () => {
  it("draws the crest, then closes underneath, outside the panorama", () => {
    for (const ridge of RIDGES) {
      const d = silhouette(ridge);
      expect(d).toMatch(/^M-24 \d+L/);
      expect(d).toMatch(/L2424 \d+V324H-24Z$/);
      // whole numbers only, to keep the HTML small
      expect(d).not.toContain(".");
    }
  });

  // The page is prerendered, so the browser has to draw exactly what Node
  // drew. If this moves, the shapes changed: make sure that was the intent
  it("draws the same far ridge as ever", () => {
    expect(silhouette(RIDGES[0]).slice(0, 60)).toMatchInlineSnapshot(
      `"M-24 204L-13 204L-2 205L9 204L20 204L30 203L41 204L52 207L63"`,
    );
  });
});
