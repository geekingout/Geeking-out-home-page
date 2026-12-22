// The street plan: two blocks around the store, in meters. No three.js here — walking
// (navigation.js, and its tests under Node) and the geometry both read these numbers, so
// what a visitor bumps into is what they see. The store's front door is the origin; +x is
// east along the street, +z is toward the traffic.

export const STREET = {
  northWall: 0, northCurb: 6.6, southCurb: 18.2, southWall: 23.8,
  roadY: -.16, eastbound: 14.35, westbound: 10.45, parkNorth: 7.85, parkSouth: 16.95,
};
// Avenues cross the street: x0..x1 is building line to building line, `walk` its sidewalks.
export const AVENUES = [
  { id: 'west', x0: -48, x1: -30, walk: 4 },
  { id: 'mid', x0: 30, x1: 48, walk: 4 },
  { id: 'east', x0: 100, x1: 118, walk: 4 },
];
// How far along an avenue the sidewalk stays open before the road-work barriers.
export const OPEN = { minX: -48, maxX: 118, minZ: -27, maxZ: 51 };
export const FAR = { minZ: -64, maxZ: 88 };

/** The Schoolz shop, next door: x, back wall and doorway. */
export const SCHOOLZ = { x0: 7.55, x1: 17.05, back: -15.4, doorX0: 11.35, doorX1: 13.25 };
/** The Staffy shop, on the other side, laid out as its mirror image. */
export const STAFFY = { x0: -17.3, x1: -7.55, back: -15.4, doorX0: -13.375, doorX1: -11.475 };
/** What stands against the Staffy walls: a pair of speakers and a wall of tapes. */
export const STAFFY_EXTRAS = { speakers: [{ x: -16.55, z: -14.75 }, { x: -8.3, z: -14.75 }], shelves: [{ x: -7.84, z: -11.9, w: 2.7, d: .34 }] };
/** What stands against the Schoolz walls: two giant pencils and a run of lockers. */
export const SCHOOLZ_EXTRAS = { pencils: [{ x: 8.05, z: -11.3 }, { x: 16.55, z: -14.6 }], lockers: [{ x: 16.8, z: -11.6, w: 2.6, d: .42 }] };

// Buildings on the street. `face` is the way the front looks; `sides` are street corners.
// w: width along the street · floors above the shop · brick: a material in city/materials.js
export const NORTH = [
  { x0: -30, x1: -17.6, floors: 4, brick: 'brickTan', shop: 'coffee', sides: ['-x'], trim: 'stone', escape: false },
  { x0: 17.25, x1: 30, floors: 5, brick: 'brickPale', shop: 'market', sides: ['+x'], trim: 'stone' },
  { x0: 48, x1: 61, floors: 5, brick: 'brickRed', shop: 'pharmacy', sides: ['-x'], trim: 'stone' },
  { x0: 61, x1: 70, floors: 3, brick: 'brickBrown', shop: 'barber', trim: 'iron', escape: true },
  { x0: 70, x1: 79, floors: 4, brick: 'brickTan', shop: 'ramen', trim: 'stone' },
  { x0: 79, x1: 88, floors: 3, brick: 'brickRed', shop: 'laundry', trim: 'iron', escape: true },
  { x0: 88, x1: 100, floors: 6, brick: 'brickPale', shop: 'wine', sides: ['+x'], trim: 'stone' },
];
export const SOUTH = [
  { x0: -30, x1: -17, floors: 4, brick: 'limestone', shop: 'bank', sides: ['-x'], trim: 'stone' },
  { x0: -17, x1: -10.4, floors: 3, brick: 'brownstone', stoop: true, trim: 'stone' },
  { x0: -10.4, x1: -3.8, floors: 3, brick: 'brickRed', stoop: true, trim: 'stone' },
  { x0: -3.8, x1: 5.2, floors: 3, brick: 'brickDark', shop: 'pizza', trim: 'iron', escape: true },
  { x0: 5.2, x1: 14.6, floors: 3, brick: 'brickTan', shop: 'flowers', trim: 'stone' },
  { x0: 14.6, x1: 30, floors: 5, brick: 'brickBrown', shop: 'bagels', sides: ['+x'], trim: 'stone' },
  { x0: 48, x1: 62, floors: 5, brick: 'brickTan', shop: 'hardware', sides: ['-x'], trim: 'stone' },
  { x0: 62, x1: 68.6, floors: 3, brick: 'brownstone', stoop: true, trim: 'stone' },
  { x0: 68.6, x1: 75.2, floors: 3, brick: 'brickPale', stoop: true, trim: 'stone' },
  { x0: 75.2, x1: 81.8, floors: 3, brick: 'brownstone', stoop: true, trim: 'stone' },
  { x0: 81.8, x1: 100, floors: 5, brick: 'limestone', shop: 'cinema', sides: ['+x'], trim: 'stone' },
];
export const DEPTH = 15;

// ── Street furniture (x, z) ─────────────────────────────────────────────────
export const TREES = [
  [-25.4, 5.3], [-17.2, 5.3], [-8.2, 5.3], [20.6, 5.3], [27, 5.3],
  [-24, 19.5], [-14, 19.5], [-5.5, 19.5], [9, 19.5], [19, 19.5],
  [54, 5.3], [64, 5.3], [74, 5.3], [84, 5.3], [94, 5.3],
  [57, 19.5], [66.5, 19.5], [77, 19.5], [88, 19.5],
  [-46.6, -12], [-46.6, 32], [-31.4, -14], [-31.4, 34], [31.4, -14], [31.4, 34], [46.6, -12], [46.6, 32], [101.4, -14], [101.4, 34], [116.6, -8], [116.6, 8], [116.6, 28],
];
export const LAMPS = [
  [-20.4, 5.9], [17.9, 5.9], [-9.8, 18.9], [14, 18.9], [59, 5.9], [79, 5.9], [71, 18.9], [92, 18.9],
  [-44.6, 12], [114.6, 12], [-33.4, -20], [33.4, -20], [33.4, 44], [44.6, 44],
];
export const HYDRANTS = [[-9.9, 5.7], [24, 5.7], [51.4, 19], [90, 5.7]];
export const CANS = [[-28.6, 5.6], [28.6, 5.6], [-28.6, 19.2], [28.6, 19.2], [49.4, 5.6], [98.6, 19.2]];
export const BENCHES = [[-22.8, 5.45, 0], [87, 5.45, 0], [-22, 22.6, Math.PI], [96.4, 22.6, Math.PI]];
export const CAFE = [[-27.6, 2.1], [-24.6, 2.3], [-21.4, 2.1]];
export const PLANTERS = [[18.3, .55], [29, .55], [49.2, .55], [69.6, .55]];
export const BIKES = [[-15.2, 5.75, .1], [23, 5.75, .12], [66.4, 5.7, -.1]];
export const UTILITY = [[-29.1, -6, Math.PI / 2], [30.9, -7, -Math.PI / 2], [60.4, 19, 0]];
// A corner newsstand-size kiosk and the subway stairs.
export const SUBWAY = { x0: 22.4, x1: 27.9, z0: 20.3, z1: 21.9 };
export const FOOD_CART = { x0: 49.6, x1: 52.6, z0: 21, z1: 22.7 };
export const SHELTER = { x0: 81.2, x1: 85.2, z0: 18.9, z1: 20.4 };

// Parked cars: [x, lane, model, paint]. Nothing parks in front of the three shops' doors.
export const PARKED = [
  [-26, 'n', 'sedan', '#7e8790'], [-20.2, 'n', 'suv', '#23272d'],
  [22.4, 'n', 'suv', '#dfe2e4'], [-25.4, 's', 'suv', '#33475f'], [-19.6, 's', 'sedan', '#c9ccce'], [-13.6, 's', 'tarp', ''],
  [-7.6, 's', 'sedan', '#20242a'], [-1.4, 's', 'coupe', '#0d5a3c'], [10.8, 's', 'suv', '#6d2a22'], [17, 's', 'sedan', '#4c6a86'],
  [56, 'n', 'sedan', '#b9bcbf'], [62, 'n', 'suv', '#1f2f45'], [68.2, 'n', 'sedan', '#2b2e33'], [80.6, 'n', 'coupe', '#8d1414'], [92.4, 'n', 'sedan', '#8b8f8a'],
  [56.4, 's', 'suv', '#8d9296'], [68, 's', 'sedan', '#5e1c22'], [74.2, 's', 'suv', '#26292e'],
];
const CAR = { sedan: [4.7, 1.86], suv: [4.75, 1.96], coupe: [4.6, 2.25], tarp: [4.4, 1.8] };
export const parkedRect = ([x, lane, model]) => {
  const [length, width] = CAR[model], z = lane === 'n' ? STREET.parkNorth : STREET.parkSouth;
  return { x0: x - length / 2, x1: x + length / 2, z0: z - width / 2, z1: z + width / 2 };
};

// ── Walking obstacles outside the three shops ─────────────────────────────────
// `top` is how high the camera must be to see over; 0 for things too thin to hide a robot.
const rect = (x0, x1, z0, z1, top) => ({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, ...(top === undefined ? {} : { top }) });
const post = ([x, z], r = .22) => rect(x - r, x + r, z - r, z + r, 0);
const stoops = SOUTH.filter(lot => lot.stoop).map(lot => rect(lot.x1 - 3, lot.x1 - .7, STREET.southWall - 2, STREET.southWall, 1.6));
// Sandwich boards outside the shops that would have one: [x, z, turn].
export const BOARDS = [...NORTH.filter(lot => ['coffee', 'ramen', 'wine'].includes(lot.shop)).map(lot => [lot.x1 - 1.4, 1.5, .35]), ...SOUTH.filter(lot => ['pizza', 'flowers', 'bagels'].includes(lot.shop)).map(lot => [lot.x0 + 1.4, STREET.southWall - 1.3, Math.PI + .3])];
export const cityObstacles = [
  ...SCHOOLZ_EXTRAS.pencils.map(({ x, z }) => post([x, z], .2)), ...SCHOOLZ_EXTRAS.lockers.map(({ x, z, w, d }) => rect(x - d / 2, x + d / 2, z - w / 2, z + w / 2)),
  ...STAFFY_EXTRAS.speakers.map(({ x, z }) => rect(x - .43, x + .43, z - .31, z + .31)), ...STAFFY_EXTRAS.shelves.map(({ x, z, w, d }) => rect(x - d / 2, x + d / 2, z - w / 2, z + w / 2)),
  ...BOARDS.map(([x, z]) => rect(x - .32, x + .32, z - .28, z + .28, 1.1)),
  // The two street walls, block by block. The shops' own walls are in navigation.js.
  rect(-30, STAFFY.x0, FAR.minZ, 0), rect(STAFFY.x0, -7.35, FAR.minZ, STAFFY.back), rect(17.05, 30, FAR.minZ, 0), rect(48, 100, FAR.minZ, 0),
  rect(-7.35, 17.6, FAR.minZ, -20.4), rect(7.35, 17.6, -20.4, SCHOOLZ.back),
  rect(-30, 30, STREET.southWall, FAR.maxZ), rect(48, 100, STREET.southWall, FAR.maxZ),
  ...stoops,
  ...TREES.map(p => post(p, .7)), ...LAMPS.map(p => post(p, .16)), ...HYDRANTS.map(p => post(p, .2)), ...CANS.map(p => post(p, .33)),
  ...BENCHES.map(([x, z]) => rect(x - 1, x + 1, z - .36, z + .36, .9)), ...CAFE.map(([x, z]) => rect(x - .5, x + .5, z - .95, z + .95, .9)),
  ...PLANTERS.map(([x, z]) => rect(x - .48, x + .48, z - .25, z + .25, .9)), ...BIKES.map(([x, z]) => rect(x - .95, x + .95, z - .25, z + .25, 1.1)),
  ...UTILITY.map(([x, z]) => post([x, z], .42)), ...PARKED.map(p => { const r = parkedRect(p); return rect(r.x0, r.x1, r.z0, r.z1, 1.7); }),
  rect(SUBWAY.x0, SUBWAY.x1, SUBWAY.z0, SUBWAY.z1), rect(FOOD_CART.x0, FOOD_CART.x1, FOOD_CART.z0, FOOD_CART.z1), rect(SHELTER.x0, SHELTER.x1, SHELTER.z0, SHELTER.z0 + .3),
];
