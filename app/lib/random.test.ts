import { describe, expect, it } from "vitest";
import { seeded } from "./random";

describe("seeded", () => {
  it("gives the same run of numbers for the same seed", () => {
    const first = seeded(7);
    const second = seeded(7);
    expect(Array.from({ length: 5 }, first)).toEqual(
      Array.from({ length: 5 }, second),
    );
  });

  it("gives a different run for a different seed", () => {
    expect(seeded(7)()).not.toBe(seeded(8)());
  });

  it("stays from 0 up to, but not including, 1", () => {
    const random = seeded(42);
    for (let i = 0; i < 1000; i++) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
