import { describe, expect, it } from "vitest";
import { inkedPixels, scatterOverInk, scatterOverText } from "./glyphs";

// a 4x2 image with ink at (1,0) and (3,1)
const image = () => {
  const rgba = new Uint8ClampedArray(4 * 2 * 4);
  rgba[1 * 4 + 3] = 255;
  rgba[(4 + 3) * 4 + 3] = 200;
  // too faint to count as ink
  rgba[2 * 4 + 3] = 40;
  return rgba;
};

describe("inkedPixels", () => {
  it("finds the pixels that are more ink than not", () => {
    expect(inkedPixels(image())).toEqual([1, 7]);
  });
});

describe("scatterOverInk", () => {
  it("puts every point on an inked pixel", () => {
    const points = scatterOverInk(inkedPixels(image()), 4, 50, Math.random);
    expect(points).toHaveLength(100);
    for (let i = 0; i < points.length; i += 2) {
      const pixel = [Math.floor(points[i]), Math.floor(points[i + 1])];
      expect([
        [1, 0],
        [3, 1],
      ]).toContainEqual(pixel);
    }
  });

  it("has nothing to scatter over a blank image", () => {
    expect(scatterOverInk([], 4, 50, Math.random)).toHaveLength(0);
  });
});

describe("scatterOverText", () => {
  it("gives up when the text can't be drawn", () => {
    // jsdom has no 2D canvas
    const heading = document.createElement("h1");
    heading.textContent = "casey";
    expect(scatterOverText(heading, Math.random)).toBeNull();
  });
});
