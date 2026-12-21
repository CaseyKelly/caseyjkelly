/**
 * Downtown Denver in silhouette, to stand in front of the mountains: a few of
 * its landmarks, drawn small and not to survey, and the windows lit in them.
 * Everything is placed in the mountains' panorama, and like the mountains it
 * has to come out the same in the prerendered HTML and in the browser, so
 * there is only + - * / and rounding here.
 */

import { PANORAMA } from "./mountains";
import { seeded } from "./random";

// The buildings are laid out below at one size, around the middle of the
// panorama and standing on ground that the rise in front of them hides, then
// all scaled together about the point where that middle meets the ground
const CENTRE = PANORAMA.width / 2;
const GROUND = 24;
const SCALE = 1.2;

const tenths = (value: number) => Math.round(value * 10) / 10;
const across = (x: number) => tenths(CENTRE + (x - CENTRE) * SCALE);
const down = (height: number) =>
  tenths(PANORAMA.height - GROUND - (height - GROUND) * SCALE);
const at = (x: number, height: number) => `${across(x)} ${down(height)}`;

/** A building with straight walls, as the corners of its outline. */
const walls = (...corners: [x: number, height: number][]) =>
  `M${corners.map(([x, height]) => at(x, height)).join("L")}Z`;
const block = (left: number, right: number, top: number) =>
  walls([left, GROUND], [left, top], [right, top], [right, GROUND]);

// the State Capitol's dome, on its own so it can be gilded
const CAPITOL = 1078;
const DOME_FOOT = 60;
export const DOME =
  `M${at(CAPITOL - 8, DOME_FOOT)}` +
  `A${tenths(8 * SCALE)} ${tenths(14 * SCALE)} 0 0 1 ${at(CAPITOL + 8, DOME_FOOT)}Z`;

/** the lit clock face on the Daniels & Fisher tower */
export const CLOCK = {
  x: across(1289.5),
  y: down(69),
  radius: tenths(1.7 * SCALE),
};

/** Every building, as one SVG path. */
export const SKYLINE = [
  // the Capitol: wings, portico and pediment, the drum under the dome, and
  // the lantern on top of it
  block(1042, 1114, 41),
  block(1060, 1096, 47),
  walls([1062, 47], [CAPITOL, 53], [1094, 47]),
  block(CAPITOL - 8, CAPITOL + 8, DOME_FOOT),
  block(CAPITOL - 1.2, CAPITOL + 1.2, 80),
  block(1118, 1130, 58),
  block(1128, 1142, 76),
  // the Wells Fargo Center, the "cash register", its roof curling over
  `M${at(1144, GROUND)}L${at(1144, 96)}` +
    `C${at(1144, 116)} ${at(1154, 129)} ${at(1168, 129)}L${at(1168, GROUND)}Z`,
  block(1162, 1176, 92),
  // Republic Plaza, the tallest, and plain with it
  block(1174, 1200, 128),
  block(1178, 1196, 131),
  // a slim tower and its mast
  block(1202, 1213, 98),
  block(1206.8, 1208.2, 110),
  // 1801 California, stepping in twice at its crown
  block(1216, 1240, 119),
  block(1220, 1236, 126),
  block(1224, 1232, 130),
  // the Four Seasons and its spire
  block(1244, 1258, 108),
  walls([1252, 108], [1253.4, 122], [1254.8, 108]),
  // 1144 Fifteenth, its roof cut on a slant
  walls([1262, GROUND], [1262, 108], [1282, 117], [1282, GROUND]),
  // the Daniels & Fisher tower: shaft, belfry, pointed roof and flagpole
  block(1286, 1293, 74),
  block(1287, 1292, 80),
  walls([1287, 80], [1289.5, 88], [1292, 80]),
  block(1289.2, 1289.8, 93),
  walls([1296, GROUND], [1296, 84], [1312, 78], [1312, GROUND]),
  block(1310, 1328, 64),
  block(1326, 1348, 50),
].join("");

/** the windows come on in this many waves */
export const WAVES = 3;
/** a window is a dash this long, drawn with a stroke this thick */
export const WINDOW = { width: 2, height: 2.4 };
// windows sit on a grid of whole numbers, which keeps their path short
const BAY = 4;
const FLOOR = 5;

// a wall with windows in it: its sides, its lowest and highest lit floors, and
// the share of its windows that are lit
type Face = readonly [
  left: number,
  right: number,
  from: number,
  to: number,
  lit: number,
];
const FACES: readonly Face[] = [
  [1044, 1112, 34, 38.5, 0.45],
  [1119, 1129, 38, 54, 0.3],
  [1129, 1141, 38, 72, 0.3],
  [1146, 1166, 38, 96, 0.34],
  [1168.5, 1175, 38, 88, 0.2],
  [1176, 1198, 38, 124, 0.36],
  [1203, 1212, 38, 94, 0.3],
  [1218, 1238, 38, 115, 0.36],
  [1245, 1257, 38, 104, 0.3],
  [1264, 1280, 38, 104, 0.34],
  [1298, 1310, 38, 74, 0.3],
  [1312, 1326, 38, 60, 0.3],
  [1328, 1346, 34, 46, 0.3],
];

/**
 * The lit windows as SVG paths, one for each wave they come on in. Each face
 * is a grid of bays and floors, and a seeded share of its windows are lit.
 * A window is a short dash: a move to its left end, absolute for the first
 * on a floor and relative after that, then a line across.
 */
function lights(): string[] {
  const random = seeded(1858);
  const waves = Array.from({ length: WAVES }, () => ({
    d: "",
    floor: NaN,
    x: NaN,
  }));
  for (const [left, right, from, to, lit] of FACES) {
    const top = Math.round(down(to));
    const bottom = Math.round(down(from));
    for (let floor = top; floor <= bottom; floor += FLOOR) {
      for (
        let x = Math.round(across(left));
        x + WINDOW.width <= across(right);
        x += BAY
      ) {
        const isLit = random() < lit;
        const wave = waves[Math.floor(random() * WAVES)];
        if (!isLit) continue;
        wave.d +=
          wave.floor === floor
            ? `m${x - wave.x} 0h${WINDOW.width}`
            : `M${x} ${floor}h${WINDOW.width}`;
        wave.floor = floor;
        wave.x = x + WINDOW.width;
      }
    }
  }
  return waves.map(({ d }) => d);
}

export const LIGHTS: readonly string[] = lights();

/**
 * One thing to draw: SVG path data and how to paint it. `wave` marks a shape
 * that comes on with that wave of windows when the city lights up.
 */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  wave?: number;
}

const disc = ({ x, y, radius }: { x: number; y: number; radius: number }) =>
  `M${tenths(x - radius)} ${y}a${radius} ${radius} 0 1 0 ${tenths(radius * 2)} 0a${radius} ${radius} 0 1 0 ${tenths(-radius * 2)} 0Z`;

/** Everything in the city, in the order it is painted. */
export const LAYERS: readonly Shape[] = [
  { d: SKYLINE, fill: "#04050b" },
  { d: DOME, fill: "#b8923a" },
  ...LIGHTS.map((d, wave) => ({
    d,
    stroke: "#fcd9a1",
    strokeWidth: WINDOW.height,
    wave,
  })),
  { d: disc(CLOCK), fill: "#fcd9a1", wave: 0 },
];
