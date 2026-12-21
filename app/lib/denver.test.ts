import { describe, expect, it } from "vitest";
import { CLOCK, DOME, LIGHTS, SKYLINE, WAVES, WINDOW } from "./denver";
import { PANORAMA } from "./mountains";

// every "x y" pair an absolute path command lands on
const corners = (d: string) =>
  Array.from(d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g), ([, x, y]) => ({
    x: Number(x),
    y: Number(y),
  }));

// Each window's left end, walking the path the way a browser would: a
// capital M moves to a place, a small one moves that far from the last
// window's right end
const windows = (d: string) => {
  const found: { x: number; y: number }[] = [];
  let x = 0;
  let y = 0;
  for (const [, command, first, second] of d.matchAll(
    /([Mm])(-?[\d.]+) (-?[\d.]+)h[\d.]+/g,
  )) {
    x = command === "M" ? Number(first) : x + Number(first);
    y = command === "M" ? Number(second) : y + Number(second);
    found.push({ x, y });
    x += WINDOW.width;
  }
  return found;
};

describe("the skyline", () => {
  it("stands in the middle of the panorama, inside its height", () => {
    const points = corners(SKYLINE);
    expect(points.length).toBeGreaterThan(50);
    const centre = PANORAMA.width / 2;
    for (const { x, y } of points) {
      expect(Math.abs(x - centre)).toBeLessThan(230);
      expect(y).toBeGreaterThan(PANORAMA.height / 3);
      expect(y).toBeLessThan(PANORAMA.height);
    }
    const left = Math.min(...points.map(({ x }) => x));
    const right = Math.max(...points.map(({ x }) => x));
    expect(Math.abs((left + right) / 2 - centre)).toBeLessThan(20);
  });

  it("gives the Capitol its dome and the clock tower its clock", () => {
    // an arc from the dome's left foot to its right, at the same height
    const dome = DOME.match(
      /^M([\d.]+) ([\d.]+)A[\d.]+ [\d.]+ 0 0 1 ([\d.]+) ([\d.]+)Z$/,
    );
    const [left, leftFoot, right, rightFoot] = (dome ?? [])
      .slice(1)
      .map(Number);
    expect(right).toBeGreaterThan(left);
    expect(rightFoot).toBe(leftFoot);
    expect(CLOCK.radius).toBeGreaterThan(1);
    // the dome is left of the towers, the clock right of them
    expect(right).toBeLessThan(PANORAMA.width / 2);
    expect(CLOCK.x).toBeGreaterThan(PANORAMA.width / 2);
  });
});

describe("the lit windows", () => {
  it("come on in waves, with windows in each", () => {
    expect(LIGHTS).toHaveLength(WAVES);
    for (const wave of LIGHTS) {
      expect(windows(wave).length).toBeGreaterThan(10);
      // nothing in the path but windows
      expect(wave).toMatch(/^([Mm]-?\d+ -?\d+h\d+)+$/);
    }
  });

  it("are all inside the city", () => {
    const city = corners(SKYLINE);
    const left = Math.min(...city.map(({ x }) => x));
    const right = Math.max(...city.map(({ x }) => x));
    const top = Math.min(...city.map(({ y }) => y));
    for (const { x, y } of LIGHTS.flatMap(windows)) {
      expect(x).toBeGreaterThan(left);
      expect(x).toBeLessThan(right);
      expect(y).toBeGreaterThan(top);
      expect(y).toBeLessThan(PANORAMA.height);
    }
  });

  it("never light the same window twice", () => {
    const all = LIGHTS.flatMap(windows).map(({ x, y }) => `${x} ${y}`);
    expect(new Set(all).size).toBe(all.length);
  });

  // prerendered, so the browser has to light the same windows Node did
  it("are the same windows as ever", () => {
    expect(LIGHTS[0].slice(0, 46)).toMatchInlineSnapshot(
      `"M1021 259h2m10 0h2m6 0h2m22 0h2M1021 264h2m46 "`,
    );
  });
});
