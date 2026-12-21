import { describe, expect, it } from "vitest";
import { GLOW, LAYERS, WAVES, WINDOW } from "./denver";
import { PANORAMA } from "./mountains";

const CENTRE = PANORAMA.width / 2;

// every "x y" pair a path command lands on, leaving out an arc's radii and flags
const corners = (d: string) =>
  Array.from(
    d.replace(/A[\d.]+ [\d.]+ 0 0 1 /g, "L").matchAll(/(-?[\d.]+) (-?[\d.]+)/g),
    ([, x, y]) => ({ x: Number(x), y: Number(y) }),
  );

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

// a row's walls are filled and never wait for a wave; its windows are
// nothing but dashes
const walls = LAYERS.filter(({ fill, d }) => fill && d.length > 200);
const glazing = LAYERS.filter(
  ({ d }) => /^([Mm]-?\d+ -?\d+h\d+)+$/.test(d) && d.length > 200,
);
const city = walls.flatMap(({ d }) => corners(d));
const left = Math.min(...city.map(({ x }) => x));
const right = Math.max(...city.map(({ x }) => x));

describe("the skyline", () => {
  it("stands in the middle of the panorama, inside its height", () => {
    expect(city.length).toBeGreaterThan(100);
    for (const { x, y } of city) {
      expect(Math.abs(x - CENTRE)).toBeLessThan(230);
      expect(y).toBeGreaterThan(PANORAMA.height / 3);
      expect(y).toBeLessThan(PANORAMA.height);
    }
    expect(Math.abs((left + right) / 2 - CENTRE)).toBeLessThan(20);
  });

  it("is built in rows, the furthest painted first and palest", () => {
    expect(walls.length).toBeGreaterThan(1);
    const shades = walls.map(({ fill }) => parseInt(fill!.slice(1), 16));
    expect(shades).toEqual([...shades].sort((a, b) => b - a));
    // each row's windows are painted straight after its walls
    for (const row of walls) {
      const after = LAYERS.slice(
        LAYERS.indexOf(row) + 1,
        LAYERS.indexOf(row) + 1 + WAVES,
      );
      expect(after.map(({ wave }) => wave)).toEqual(
        Array.from({ length: WAVES }, (_, wave) => wave),
      );
    }
  });

  it("stands two towers well clear of the rest", () => {
    // the Wells Fargo Center and Republic Plaza on the left, 1801 California
    // on the right, and sky between them
    const rooftop = (from: number, to: number) =>
      Math.min(
        ...city.filter(({ x }) => x >= from && x <= to).map(({ y }) => y),
      );
    const tallest = Math.min(...city.map(({ y }) => y));
    expect(rooftop(left, CENTRE - 30)).toBe(tallest);
    expect(rooftop(CENTRE + 30, right)).toBeLessThan(tallest + 20);
    expect(rooftop(CENTRE - 30, CENTRE + 30)).toBeGreaterThan(tallest + 30);
  });

  it("gives the Capitol its dome, left of the towers", () => {
    // an arc from the dome's left foot to its right, at the same height
    const dome = LAYERS.map(({ d }) =>
      d.match(/^M([\d.]+) ([\d.]+)A[\d.]+ [\d.]+ 0 0 1 ([\d.]+) ([\d.]+)Z$/),
    ).find(Boolean);
    const [domeLeft, leftFoot, domeRight, rightFoot] = (dome ?? [])
      .slice(1)
      .map(Number);
    expect(domeRight).toBeGreaterThan(domeLeft);
    expect(rightFoot).toBe(leftFoot);
    expect(domeRight).toBeLessThan(CENTRE - 150);
  });

  it("puts its glow behind the middle of the city", () => {
    expect(GLOW.cx).toBe((left + right) / 2);
    expect(GLOW.cy).toBeLessThan(PANORAMA.height);
  });
});

describe("the lit windows", () => {
  it("come on in waves, with windows in each", () => {
    expect(glazing).toHaveLength(walls.length * WAVES);
    for (const { d, wave } of glazing) {
      expect(wave).toBeLessThan(WAVES);
      expect(windows(d).length).toBeGreaterThan(10);
    }
  });

  it("are all inside the city", () => {
    const top = Math.min(...city.map(({ y }) => y));
    for (const { x, y } of glazing.flatMap(({ d }) => windows(d))) {
      expect(x).toBeGreaterThan(left);
      expect(x).toBeLessThan(right);
      expect(y).toBeGreaterThan(top);
      expect(y).toBeLessThan(PANORAMA.height);
    }
  });

  it("never light the same window of a row twice", () => {
    for (let row = 0; row < glazing.length; row += WAVES) {
      const all = glazing
        .slice(row, row + WAVES)
        .flatMap(({ d }) => windows(d))
        .map(({ x, y }) => `${x} ${y}`);
      expect(new Set(all).size).toBe(all.length);
    }
  });

  // prerendered, so the browser has to light the same windows Node did
  it("are the same windows as ever", () => {
    expect(glazing[0].d.slice(0, 46)).toMatchInlineSnapshot(
      `"M1103 203h2M1100 212h2M1103 215h2M1103 221h2M1"`,
    );
  });
});
