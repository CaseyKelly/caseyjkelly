/** A source of numbers from 0 up to, but not including, 1: Math.random or a stand-in. */
export type Random = () => number;

/**
 * The same run of numbers every time for the same seed (mulberry32). For
 * anything drawn into the prerendered HTML, which the browser has to agree
 * with when it takes over.
 */
export function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
