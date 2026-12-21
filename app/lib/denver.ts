/**
 * Downtown Denver at night, to stand in front of the mountains: the skyline
 * as City Park sees it, looking west with the south on the left. It is built
 * in three rows, each a shade paler with haze than the one in front, so a
 * tower keeps its outline where it stands behind another. The order and the
 * heights are the real ones; the gaps between towers are squeezed to fit.
 * Everything is placed in the mountains' panorama, and like the mountains it
 * has to come out the same in the prerendered HTML and in the browser, so
 * there is only + - * / and rounding here.
 */

import { PANORAMA } from "./mountains";
import { seeded, type Random } from "./random";

// Every building stands on ground that the rise in front of the city hides:
// nothing lower than about 44 is ever seen
const GROUND = 24;

const tenths = (value: number) => Math.round(value * 10) / 10;
/** a point in the panorama: how far across, and how high above its foot */
const at = (x: number, height: number) =>
  `${tenths(x)} ${tenths(PANORAMA.height - height)}`;

type Corner = readonly [x: number, height: number];
/** A building with straight walls, as the corners of its outline. */
const walls = (...corners: Corner[]) =>
  `M${corners.map(([x, height]) => at(x, height)).join("L")}Z`;
const block = (left: number, right: number, top: number) =>
  walls([left, GROUND], [left, top], [right, top], [right, GROUND]);
/** Low buildings shoulder to shoulder: where the first starts, then where each ends and how tall it is. */
const terrace = (left: number, ...roofs: Corner[]) => {
  const corners: Corner[] = [[left, GROUND]];
  let x = left;
  for (const [right, top] of roofs) {
    corners.push([x, top], [right, top]);
    x = right;
  }
  return walls(...corners, [x, GROUND]);
};

/** the windows come on in this many waves */
export const WAVES = 3;
/** a window in the nearest row is a dash this long, drawn with a stroke this thick */
export const WINDOW = { width: 2, height: 2 };

/** How a row is glazed: the size of a window, and how far it is to the next one across and up. */
interface Glazing {
  width: number;
  height: number;
  bay: number;
  floor: number;
}
// windows sit on a grid of whole numbers, which keeps their path short; the
// towers are further off than the streets in front, so theirs are finer
const STREET: Glazing = { ...WINDOW, bay: 4, floor: 4 };
const TOWER: Glazing = { ...WINDOW, height: 1.4, bay: 3, floor: 3 };

// a wall with windows in it: its sides, its lowest and highest lit floors, and
// the share of its windows that are lit
type Face = readonly [
  left: number,
  right: number,
  from: number,
  to: number,
  lit: number,
];

/** One row of the city, all at about the same distance. */
interface Row {
  /** the colour of its walls: the further back, the paler */
  wall: string;
  /** how bright its windows are through the haze */
  glow: number;
  glazing: Glazing;
  buildings: readonly string[];
  faces: readonly Face[];
}

const CAPITOL = 1006;
const FARGO = 1106;
const CLOCK = { x: 1306, height: 72 };

const ROWS: readonly Row[] = [
  {
    // furthest back: Republic Plaza, 1801 California and the towers of the
    // financial district beyond 17th Street
    wall: "#0e1226",
    glow: 0.6,
    glazing: TOWER,
    buildings: [
      // 1670 Broadway, with the plant and aerials on its roof
      block(1088, 1106, 104),
      block(1091, 1098, 107),
      block(1093.6, 1094.4, 112),
      // Republic Plaza, the tallest: a plain slab, dead flat on top
      block(1129, 1160, 150),
      // a wide glass tower with a plant room on its roof
      block(1186, 1207, 112),
      block(1193, 1200, 114),
      // the Four Seasons, the one needle on the skyline
      block(1221, 1230, 102),
      block(1223.6, 1227.4, 105),
      walls([1224.8, 105], [1225.5, 118], [1226.2, 105]),
      // a dark glass tower and its penthouse
      block(1234, 1254, 112),
      block(1238, 1250, 114),
      // 1801 California: blunt, one shoulder lower on the south side, and a mast
      walls(
        [1257, GROUND],
        [1257, 140],
        [1260.5, 140],
        [1260.5, 147],
        [1280, 147],
        [1280, GROUND],
      ),
      block(1269.6, 1270.4, 154),
      // the Daniels & Fisher tower: shaft, clock stage, steep roof and cupola
      block(CLOCK.x - 3.4, CLOCK.x + 3.4, 67),
      block(CLOCK.x - 4.1, CLOCK.x + 4.1, 77),
      walls(
        [CLOCK.x - 3, 77],
        [CLOCK.x - 0.8, 85.5],
        [CLOCK.x + 0.8, 85.5],
        [CLOCK.x + 3, 77],
      ),
      block(CLOCK.x - 0.8, CLOCK.x + 0.8, 91),
      // the middle one of three towers that trail off to the north
      block(1325, 1337, 96),
    ],
    faces: [
      [1100, 1106, 66, 100, 0.3],
      [1139, 1160, 84, 146, 0.4],
      [1187, 1207, 70, 108, 0.3],
      [1235, 1254, 68, 108, 0.3],
      [1261, 1280, 124, 138, 0.3],
      [1326, 1337, 66, 92, 0.3],
    ],
  },
  {
    // the middle row: the Wells Fargo Center and the towers along Broadway
    wall: "#090c1b",
    glow: 0.85,
    glazing: TOWER,
    buildings: [
      // a dark striped tower and its penthouse
      block(1072, 1089, 87),
      block(1075, 1085, 91),
      // the Wells Fargo Center, the "cash register", end on: a round shoulder
      // on the south side, a flat cap, a step down and a lower shoulder that
      // hides all but the corner of Republic Plaza's roof
      `M${at(FARGO, GROUND)}L${at(FARGO, 146)}` +
        `A8.5 13 0 0 1 ${at(FARGO + 8.5, 159)}L${at(FARGO + 18, 159)}` +
        `L${at(FARGO + 18, 150)}A10 14 0 0 1 ${at(FARGO + 28, 136)}` +
        `L${at(FARGO + 28, GROUND)}Z`,
      // a banded tower, a step down on its north side
      walls(
        [1164, GROUND],
        [1164, 105],
        [1179, 105],
        [1179, 100],
        [1183, 100],
        [1183, GROUND],
      ),
      // the dark stripe down the middle of the wide glass tower behind
      block(1195, 1198, 112),
      // a ribbed slab in front of the Four Seasons
      block(1219, 1233, 96),
      // 1999 Broadway, a wide slab under 1801 California
      block(1257, 1292, 120),
      // the first and last of the three towers that trail off to the north,
      // and a banded block beyond them
      block(1314, 1326, 93),
      block(1337, 1348, 90),
      block(1354, 1368, 76),
    ],
    faces: [
      [1073, 1089, 62, 84, 0.3],
      [1107, 1133, 72, 140, 0.28],
      [1165, 1183, 74, 97, 0.3],
      [1220, 1233, 68, 92, 0.3],
      [1258, 1292, 100, 116, 0.32],
      [1315, 1325, 66, 89, 0.3],
      [1338, 1348, 66, 86, 0.3],
      [1355, 1368, 60, 72, 0.3],
    ],
  },
  {
    // nearest: Capitol Hill and Uptown, low in front of the towers
    wall: "#04050b",
    glow: 1,
    glazing: STREET,
    buildings: [
      terrace(972, [978, 49], [984, 55]),
      // the State Capitol: wings, the two tiers of the drum under its dome,
      // and the lantern on top of it
      block(CAPITOL - 24, CAPITOL + 25, 47),
      block(CAPITOL - 12, CAPITOL + 12, 48.5),
      block(CAPITOL - 8.5, CAPITOL + 8.5, 58.5),
      block(CAPITOL - 6.2, CAPITOL + 6.2, 66.5),
      block(CAPITOL - 1.4, CAPITOL + 1.4, 80.5),
      walls([CAPITOL - 0.7, 80.5], [CAPITOL, 83.5], [CAPITOL + 0.7, 80.5]),
      // the twin spires of the Cathedral Basilica
      walls([1031, 50], [1031, 57], [1032.6, 68], [1034.2, 57], [1034.2, 50]),
      walls([1035.8, 50], [1035.8, 57], [1037.4, 68], [1039, 57], [1039, 50]),
      // Capitol Hill, stepping up towards downtown, and a dark tower that
      // stands in front of 1670 Broadway
      terrace(
        1030,
        [1044, 50],
        [1050, 64],
        [1056, 58],
        [1063, 54],
        [1072, 72],
        [1090, 58],
        [1099, 94],
        [1106, 60],
      ),
      // the blocks of Uptown along the foot of the towers
      terrace(
        1106,
        [1124, 62],
        [1142, 68],
        [1163, 76],
        [1182, 70],
        [1196, 64],
        [1208, 66],
        [1218, 82],
        [1232, 60],
        [1245, 70],
        [1257, 58],
        [1266, 66],
      ),
      // One Lincoln Park and its curved roof, and a round tower beside it
      `M${at(1266, GROUND)}L${at(1266, 90)}Q${at(1266.5, 96)} ${at(1273, 96)}` +
        `L${at(1286, 96)}L${at(1286, GROUND)}Z`,
      terrace(
        1286,
        [1298, 84],
        [1314, 60],
        [1326, 57],
        [1340, 64],
        [1353, 55],
        [1367, 58],
        [1378, 50],
        [1388, 56],
        [1396, 49],
      ),
    ],
    faces: [
      [979, 984, 46, 51, 0.3],
      [1045, 1056, 46, 54, 0.3],
      [1057, 1062, 46, 50, 0.3],
      [1064, 1071, 46, 68, 0.3],
      [1073, 1089, 46, 54, 0.3],
      [1091, 1098, 46, 90, 0.3],
      [1107, 1123, 46, 58, 0.3],
      [1125, 1141, 46, 64, 0.3],
      [1143, 1162, 46, 72, 0.3],
      [1164, 1181, 46, 66, 0.3],
      [1183, 1207, 46, 60, 0.3],
      [1209, 1217, 46, 78, 0.3],
      [1219, 1231, 46, 56, 0.3],
      [1233, 1244, 46, 66, 0.3],
      [1246, 1265, 46, 54, 0.3],
      [1267, 1285, 46, 88, 0.3],
      [1288, 1297, 46, 80, 0.3],
      [1299, 1313, 46, 56, 0.3],
      [1315, 1325, 46, 53, 0.3],
      [1327, 1339, 46, 60, 0.3],
      [1354, 1366, 46, 54, 0.3],
      [1379, 1387, 46, 52, 0.3],
    ],
  },
];

// A window beside a lit one is this likely to be lit too, which is what gives
// a floor its runs of light. The odds for a window beside a dark one are set
// so that the share lit on the whole face is still what the face asks for.
const RUN = 0.55;

/**
 * A row's lit windows as SVG paths, one for each wave they come on in. Each
 * face is a grid of bays and floors. A window is a short dash: a move to its
 * left end, absolute for the first on a floor and relative after that, then a
 * line across. A run of lit windows comes on together.
 */
function lights({ glazing, faces }: Row, random: Random): string[] {
  const waves = Array.from({ length: WAVES }, () => ({
    d: "",
    floor: NaN,
    x: NaN,
  }));
  for (const [left, right, from, to, lit] of faces) {
    const top = Math.round(PANORAMA.height - to);
    const bottom = Math.round(PANORAMA.height - from);
    for (let floor = top; floor <= bottom; floor += glazing.floor) {
      let isLit = false;
      let wave = waves[0];
      for (
        let x = Math.round(left);
        x + glazing.width <= right;
        x += glazing.bay
      ) {
        const wasLit: boolean = isLit;
        isLit = random() < (wasLit ? RUN : (lit * (1 - RUN)) / (1 - lit));
        if (!isLit) continue;
        if (!wasLit) wave = waves[Math.floor(random() * WAVES)];
        wave.d +=
          wave.floor === floor
            ? `m${x - wave.x} 0h${glazing.width}`
            : `M${x} ${floor}h${glazing.width}`;
        wave.floor = floor;
        wave.x = x + glazing.width;
      }
    }
  }
  return waves.map(({ d }) => d);
}

const LIT = "#fcd9a1";
const GOLD = "#b8923a";
// the two other colours of the night: the red lamps that warn aircraft off
// the tallest roofs, and the cold light of the sign on 1801 California
const BEACON = "#f87171";
const SIGN = "#a5b4fc";

/** a round light: where it is, and how big */
const disc = (x: number, height: number, radius: number) =>
  `M${at(x - radius, height)}a${radius} ${radius} 0 1 0 ${tenths(radius * 2)} 0` +
  `a${radius} ${radius} 0 1 0 ${tenths(-radius * 2)} 0Z`;
/** a strip of light along a wall: its left end, its height and its length */
const strip = (x: number, height: number, length: number) =>
  `M${at(x, height)}h${length}`;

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

/** The glow of the streets, behind the city: an ellipse in the panorama. */
export const GLOW = { cx: 1184, cy: 262, rx: 270, ry: 130 };

const random = seeded(1858);

/** Everything in the city, in the order it is painted: the furthest row first. */
export const LAYERS: readonly Shape[] = [
  ...ROWS.flatMap((row): Shape[] => [
    { d: row.buildings.join(""), fill: row.wall },
    ...lights(row, random).map((d, wave) => ({
      d,
      stroke: LIT,
      strokeWidth: row.glazing.height,
      opacity: row.glow,
      wave,
    })),
  ]),
  // the Capitol's dome, gilded, and the lit windows round its drum
  {
    d: `M${at(CAPITOL - 6, 66.5)}A6 8.5 0 0 1 ${at(CAPITOL + 6, 66.5)}Z`,
    fill: GOLD,
  },
  {
    d: [-4, -1.3, 1.3, 4].map((x) => `M${at(CAPITOL + x, 60)}v-4`).join(""),
    stroke: LIT,
    strokeWidth: 1.2,
    wave: 0,
  },
  // the clock face on the Daniels & Fisher tower
  { d: disc(CLOCK.x, CLOCK.height, 2.2), fill: LIT, wave: 0 },
  // the band of lit slots under Republic Plaza's roof
  {
    d: strip(1139, 148, 20),
    stroke: LIT,
    strokeWidth: 1.2,
    opacity: 0.6,
    wave: 1,
  },
  // the sign on the crown of 1801 California
  {
    d: strip(1264, 143.5, 13),
    stroke: SIGN,
    strokeWidth: 1.8,
    opacity: 0.85,
    wave: 2,
  },
  // aircraft lamps on the Wells Fargo Center, Republic Plaza and the mast
  {
    d:
      strip(FARGO + 12.5, 160, 1.4) +
      strip(1141, 151, 1.4) +
      strip(1157.6, 151, 1.4) +
      strip(1269.3, 154.5, 1.4),
    stroke: BEACON,
    strokeWidth: 1.4,
    wave: 2,
  },
];
