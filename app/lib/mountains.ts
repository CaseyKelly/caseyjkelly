/**
 * The mountains along the foot of the sky, as plain data: three ridges
 * loosely after the Front Range as Denver sees it, looking west, with the
 * south on the left. Each is a run of hand-placed knots with seeded crags
 * between them, so the prerendered HTML and the browser draw the same
 * mountains.
 */

import { seeded } from "./random";

/** the box the ridges are drawn in, eight times as wide as it is tall */
export const PANORAMA = { width: 2400, height: 300 };
// how far past the box a ridge runs, so only its crest is ever in view
const OVERHANG = 24;

/** how long after the burst begins a light starts tracing the peaks */
export const TRACE_AT = 1.25;

/** a fixed point on a ridge: how far across, how high, and how craggy it is from here to the next */
type Knot = readonly [x: number, height: number, roughness?: number];

export interface Ridge {
  seed: number;
  /** how tall the band a crag may land in, centred on the line between its neighbours, as a share of their distance apart */
  roughness: number;
  /** crags are split in two until they are this narrow */
  step: number;
  knots: readonly Knot[];
}

export interface CrestPoint {
  x: number;
  height: number;
}

/**
 * A ridge's crest from left to right: its knots, with the stretch between
 * each pair split at its midpoint, the midpoint knocked up or down, and the
 * halves split again.
 *
 * Only + - * / and rounding from here down. The browser has to arrive at
 * exactly the path the prerendered HTML holds, and engines don't agree to the
 * last digit on the likes of sin, pow and exp.
 */
export function crest(ridge: Ridge): CrestPoint[] {
  const random = seeded(ridge.seed);
  const points: CrestPoint[] = [];
  const split = (from: CrestPoint, to: CrestPoint, roughness: number): void => {
    const apart = to.x - from.x;
    if (apart <= ridge.step) return;
    const middle = {
      x: (from.x + to.x) / 2,
      height:
        (from.height + to.height) / 2 + (random() - 0.5) * roughness * apart,
    };
    split(from, middle, roughness);
    points.push(middle);
    split(middle, to, roughness);
  };
  ridge.knots.forEach(([x, height], index) => {
    const knot = { x, height };
    if (index > 0) {
      const [fromX, fromHeight, roughness = ridge.roughness] =
        ridge.knots[index - 1];
      split({ x: fromX, height: fromHeight }, knot, roughness);
    }
    points.push(knot);
  });
  return points;
}

/**
 * A ridge as SVG path data: along its crest, then down and back underneath,
 * outside the box, so it can be filled and stroked as one shape. Whole
 * numbers are fine enough at the size it is drawn, and keep the HTML small.
 */
export function silhouette(ridge: Ridge): string {
  const line = crest(ridge)
    .map(
      ({ x, height }) =>
        `${Math.round(x)} ${Math.round(PANORAMA.height - height)}`,
    )
    .join("L");
  return `M${line}V${PANORAMA.height + OVERHANG}H${-OVERHANG}Z`;
}

/**
 * The mountains, from the high peaks to the foothills. Every ridge stands clear
 * above the one in front of it, all the way across.
 */
export const RIDGES: readonly Ridge[] = [
  {
    // the Divide: Pikes Peak, Mount Blue Sky, Grays and Torreys, a low pass
    // in the middle of the page, then the Indian Peaks, Meeker and
    // flat-topped Longs
    seed: 5280,
    roughness: 0.11,
    step: 16,
    knots: [
      [-24, 96],
      [150, 104],
      [270, 114],
      [340, 138],
      [410, 116],
      [520, 110],
      [640, 116],
      [730, 140],
      [800, 178],
      [846, 222],
      [864, 206],
      [886, 236],
      [930, 214],
      [975, 180],
      [1004, 184],
      [1022, 206],
      [1034, 192],
      [1046, 200],
      [1075, 162],
      [1140, 132],
      [1200, 116],
      [1262, 126],
      [1296, 150],
      [1312, 168],
      [1340, 150],
      [1400, 172],
      [1446, 196],
      [1470, 180],
      [1504, 204],
      [1530, 184],
      [1566, 210],
      [1596, 188],
      [1630, 200],
      [1668, 176],
      [1716, 184],
      [1770, 226],
      [1792, 246],
      [1814, 234],
      [1836, 260, 0],
      [1866, 262],
      [1884, 222],
      [1912, 206],
      [1960, 178],
      [2030, 160],
      [2096, 174],
      [2170, 156],
      [2260, 150],
      [2340, 134],
      [2424, 120],
    ],
  },
  {
    // the forested foothills, low behind the city, with the Flatirons'
    // tilted teeth right of centre
    seed: 5281,
    roughness: 0.06,
    step: 20,
    knots: [
      [-24, 70],
      [140, 76],
      [300, 84],
      [430, 90],
      [560, 84],
      [690, 104],
      [800, 132],
      [900, 118],
      [1000, 94],
      [1100, 72],
      [1200, 60],
      [1290, 58],
      [1380, 78],
      [1470, 104],
      [1540, 108, 0.02],
      [1580, 132, 0.02],
      [1596, 114, 0.02],
      [1630, 138, 0.02],
      [1648, 118, 0.02],
      [1682, 130, 0.02],
      [1700, 110],
      [1790, 116],
      [1900, 102],
      [2020, 114],
      [2150, 98],
      [2290, 106],
      [2424, 92],
    ],
  },
  {
    // the last swell of the plains, dipping where the city shows over it
    seed: 5282,
    roughness: 0.025,
    step: 24,
    knots: [
      [-24, 50],
      [160, 42],
      [330, 56],
      [470, 44],
      [600, 50],
      [740, 60],
      [860, 48],
      [980, 40],
      [1080, 32],
      [1200, 30],
      [1320, 33],
      [1440, 42],
      [1560, 54],
      [1700, 46],
      [1832, 52],
      [1960, 40],
      [2100, 50],
      [2260, 42],
      [2424, 48],
    ],
  },
];
