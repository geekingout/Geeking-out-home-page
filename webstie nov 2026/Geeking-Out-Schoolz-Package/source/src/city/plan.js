// The street plan: four blocks around the store, in meters. No three.js here — walking
// (navigation.js, and its tests under Node) and the geometry both read these numbers, so
// what a visitor bumps into is what they see. The store's front door is the origin; +x is
// east along the street, +z is toward the traffic.

export const STREET = {
  northWall: 0, northCurb: 6.6, southCurb: 18.2, southWall: 23.8,
  roadY: -.16, eastbound: 14.35, westbound: 10.45, parkNorth: 7.85, parkSouth: 16.95,
};
/** 85th Street runs beside ours, laid out the same way, one block further south. */
const FURTHER = 60, further = ({ roadY, ...lines }) => ({ ...Object.fromEntries(Object.entries(lines).map(([name, z]) => [name, z + FURTHER])), roadY });
export const STREETS = [{ id: 'e86', ...STREET }, { id: 'e85', ...further(STREET) }];
export const E85 = STREETS[1];
// Avenues cross the street: x0..x1 is building line to building line, `walk` its sidewalks.
export const AVENUES = [
  { id: 'west', x0: -48, x1: -30, walk: 4 },
  { id: 'mid', x0: 30, x1: 48, walk: 4 },
  { id: 'east', x0: 100, x1: 118, walk: 4 },
];
// How far along an avenue the sidewalk stays open before the road-work barriers.
export const OPEN = { minX: -48, maxX: 118, minZ: -27, maxZ: 110 };
export const FAR = { minZ: -64, maxZ: 146 };

/** The Schoolz shop, next door: x, back wall and doorway. */
export const SCHOOLZ = { x0: 7.55, x1: 17.05, back: -15.4, doorX0: 11.35, doorX1: 13.25 };
/** The Staffy shop, on the other side, laid out as its mirror image. */
export const STAFFY = { x0: -17.3, x1: -7.55, back: -15.4, doorX0: -13.375, doorX1: -11.475 };
/** What stands against the Staffy walls: a pair of speakers and a wall of tapes. */
export const STAFFY_EXTRAS = { speakers: [{ x: -16.55, z: -14.75 }, { x: -8.3, z: -14.75 }], shelves: [{ x: -7.84, z: -11.9, w: 2.7, d: .34 }] };
/** What stands against the Schoolz walls: two giant pencils and a run of lockers. */
export const SCHOOLZ_EXTRAS = { pencils: [{ x: 8.05, z: -11.3 }, { x: 16.55, z: -14.6 }], lockers: [{ x: 16.8, z: -11.6, w: 2.6, d: .42 }] };

/** The Geeking Out cafe, on the corner of our block. */
export const GO_CAFE = { x0: -29.62, x1: -17.9, back: -10.2, doorX0: -22.05, doorX1: -20.15 };

// Buildings on the street. `face` is the way the front looks; `sides` are street corners.
// w: width along the street · floors above the shop · brick: a material in city/materials.js
export const NORTH = [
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
// 85th Street: a row facing the park with an alley in it, and past the avenue shops on both sides.
export const ALLEY = { x0: 12, x1: 16.2 };
export const NORTH_85 = [
  { x0: -30, x1: -17.4, floors: 4, brick: 'brickRed', shop: 'diner', sides: ['-x'], trim: 'stone' },
  { x0: -17.4, x1: -10.8, floors: 3, brick: 'brownstone', stoop: true, trim: 'stone' },
  { x0: -10.8, x1: -4.2, floors: 3, brick: 'brickTan', stoop: true, trim: 'stone' },
  { x0: -4.2, x1: 4.2, floors: 3, brick: 'brickDark', shop: 'records', trim: 'iron', escape: true },
  { x0: 4.2, x1: ALLEY.x0, floors: 3, brick: 'brickBrown', shop: 'cycles', sides: ['+x'], trim: 'iron' },
  { x0: ALLEY.x1, x1: 30, floors: 5, brick: 'brickPale', shop: 'bakery', sides: ['+x', '-x'], trim: 'stone' },
  { x0: 48, x1: 60.4, floors: 5, brick: 'limestone', shop: 'books', sides: ['-x'], trim: 'stone' },
  { x0: 60.4, x1: 69, floors: 3, brick: 'brickRed', shop: 'toys', trim: 'iron', escape: true },
  { x0: 69, x1: 75.6, floors: 3, brick: 'brownstone', stoop: true, trim: 'stone' },
  { x0: 75.6, x1: 86, floors: 4, brick: 'brickTan', shop: 'deli', trim: 'stone' },
  { x0: 86, x1: 100, floors: 5, brick: 'brickBrown', shop: 'icecream', sides: ['+x'], trim: 'stone' },
];
export const SOUTH_85 = [
  { x0: 48, x1: 64, floors: 4, brick: 'limestone', shop: 'library', sides: ['-x'], trim: 'stone' },
  { x0: 64, x1: 70.6, floors: 3, brick: 'brickPale', stoop: true, trim: 'stone' },
  { x0: 70.6, x1: 77.2, floors: 3, brick: 'brownstone', stoop: true, trim: 'stone' },
  { x0: 77.2, x1: 86.6, floors: 3, brick: 'brickDark', shop: 'plants', trim: 'iron', escape: true },
  { x0: 86.6, x1: 100, floors: 5, brick: 'brickTan', shop: 'music', sides: ['+x'], trim: 'stone' },
];
export const DEPTH = 15;
/** Every row of buildings: which way it faces, and the ground it covers. */
export const ROWS = [
  { lots: NORTH, face: '+z', z0: STREET.northWall - DEPTH, z1: STREET.northWall },
  { lots: SOUTH, face: '-z', z0: STREET.southWall, z1: STREET.southWall + DEPTH },
  { lots: NORTH_85, face: '+z', z0: E85.northWall - DEPTH, z1: E85.northWall },
  { lots: SOUTH_85, face: '-z', z0: E85.southWall, z1: E85.southWall + DEPTH },
];
// Between the backs of the two streets: low workshops, and one yard at the end of the alley.
const BACKS = { z0: STREET.southWall + DEPTH, z1: E85.northWall - DEPTH };
export const YARD = { x0: 1.6, x1: 26.4, ...BACKS };
export const SHEDS = [{ x0: -30, x1: YARD.x0, ...BACKS, height: 4.3 }, { x0: YARD.x1, x1: 30, ...BACKS, height: 4.3 }, { x0: 48, x1: 100, ...BACKS, height: 4.3 }];
/** What stands in the yard and the alley: [kind, x, z, width, depth, height]. */
export const YARD_THINGS = [
  ['skip', 7.2, 44.05, 2.3, 1.3, 1.35], ['crates', 9.5, 44.2, 1.1, 1.05, 1.2], ['tires', 3.1, 44.25, .8, .8, .95], ['bench', 5, 39.25, 2.1, .7, .95], ['drums', 25.4, 39.6, 1.2, .9, .95], ['pallets', 22.8, 44.35, 1.5, 1, .8],
  ['bin', 15.66, 50.4, .62, .7, 1.1], ['bin', 15.66, 51.3, .62, .7, 1.1], ['crates', 12.65, 56.1, .8, .8, .7],
];
/** The park across 85th Street: paths cross at a fountain, and a railing runs round it with a way in on three sides. */
export const PARK = { x0: -30, x1: 30, z0: E85.southWall, z1: 109, cx: 0, cz: 96.6, plaza: 7.2, basin: 2.75, path: 1.9, gate: 2.4 };

// ── Street furniture (x, z) ─────────────────────────────────────────────────
/** Shrubs round the park's plaza: [x, z, turn, y, scale]. */
export const SHRUBS = Array.from({ length: 20 }, (_, i) => i / 20 * Math.PI * 2 + .16).filter(a => Math.abs(Math.sin(a)) > .34 && !(Math.sin(a) < 0 && Math.abs(Math.cos(a)) < .34)).map((a, i) => [Math.cos(a) * 7.95, 96.6 + Math.sin(a) * 7.95, i * 1.7, 0, .74 + (i % 3) * .1]);
export const TREES = [
  [-17.2, 5.3], [-8.2, 5.3], [20.6, 5.3], [27, 5.3],
  [-24, 19.5], [-14, 19.5], [-5.5, 19.5], [9, 19.5], [19, 19.5],
  [54, 5.3], [64, 5.3], [74, 5.3], [84, 5.3], [94, 5.3],
  [57, 19.5], [66.5, 19.5], [77, 19.5], [88, 19.5],
  [-46.6, -12], [-46.6, 32], [-31.4, -14], [-31.4, 34], [31.4, -14], [31.4, 34], [46.6, -12], [46.6, 32], [101.4, -14], [101.4, 34], [116.6, -8], [116.6, 8], [116.6, 28],
  // 85th Street and the avenues beside it
  [-25, 65.3], [-13.6, 65.3], [-1, 65.3], [9.4, 65.3], [24.5, 65.3], [54, 65.3], [65, 65.3], [73.4, 65.3], [83, 65.3], [94, 65.3], [57, 79.5], [68, 79.5], [80, 79.5], [91, 79.5],
  [-46.6, 56], [-46.6, 76], [-46.6, 98], [-31.4, 52], [31.4, 52], [46.6, 54], [46.6, 98], [101.4, 52], [101.4, 98], [116.6, 52], [116.6, 72], [116.6, 98],
  // the park
  [-26, 87.4], [-17, 88.6], [-8.6, 86.8], [8.8, 87], [17.4, 88.4], [26.2, 87.2], [-27, 101.8], [-20.4, 105.8], [-11.8, 104.6], [-14.6, 99.8], [12, 105.4], [20.8, 104.4], [27, 101], [15.8, 100.2],
];
export const LAMPS = [
  [-18.7, 5.9], [17.9, 5.9], [-9.8, 18.9], [14, 18.9], [59, 5.9], [79, 5.9], [71, 18.9], [92, 18.9],
  [-44.6, 12], [114.6, 12], [-33.4, -20], [33.4, -20], [33.4, 44], [44.6, 44],
  [-19.4, 65.9], [6, 65.9], [20.6, 65.9], [-21, 78.9], [-6.4, 78.9], [12, 78.9], [59.4, 65.9], [79, 65.9], [63, 78.9], [86, 78.9], [-44.6, 72], [114.6, 72], [-33.4, 100], [33.4, 100], [44.6, 104],
  [-6.9, 103.5, 2.36], [6.9, 103.5, -2.36], [-6.9, 89.7, .78], [6.9, 89.7, -.78], // the park's four look in at the fountain: [x, z, turn]
];
export const HYDRANTS = [[-9.9, 5.7], [24, 5.7], [51.4, 19], [90, 5.7], [-7, 65.7], [70.8, 65.7], [27.4, 79]];
export const CANS = [[-28.6, 5.6], [28.6, 5.6], [-28.6, 19.2], [28.6, 19.2], [49.4, 5.6], [98.6, 19.2], [-28.6, 65.6], [28.6, 65.6], [49.4, 65.6], [98.6, 79.2], [-4.2, 85.6], [9.2, 97.9]];
/** Round the fountain, looking in, and one under the trees. */
export const PARK_BENCHES = [[-5.3, 91.3, .78], [5.3, 91.3, -.78], [-5.3, 101.9, 2.36], [5.3, 101.9, -2.36], [-18, 98.95, Math.PI], [18, 94.25, 0]];
export const BENCHES = [[-23.6, 5.45, 0], [87, 5.45, 0], [-22, 22.6, Math.PI], [96.4, 22.6, Math.PI], [-20.6, 65.45, 0], [89, 65.45, 0], ...PARK_BENCHES];
export const CAFE = [[-27.9, 2.2], [-24.6, 2.4], [-18.7, 2.3]];
/** The chairs at those tables, measured off the model: where one sits, and the open floor one gets up to. */
export const BLOCK_SEATS = Object.fromEntries([['a1', -28.09, 2.84, 0, -28.95, 3.1], ['a2', -27.72, 1.62, 0, -27, 1.9], ['b1', -24.46, 3.05, 1, -23.7, 3.3], ['b2', -24.71, 1.81, 1, -25.5, 2.2], ['c1', -18.26, 2.8, 2, -17.8, 3.2], ['c2', -19.08, 1.83, 2, -19.6, 1.7]].map(([id, x, z, table, bx, bz]) => [id, { x, z, table: { x: CAFE[table][0], z: CAFE[table][1] }, beside: { x: bx, z: bz } }]));
export const PLANTERS = [[18.3, .55], [29, .55], [49.2, .55], [69.6, .55], [-16.9, 60.55], [16.9, 60.55], [29.2, 60.55], [61, 60.55], [85.2, 60.55]];
export const BIKES = [[-15.2, 5.75, .1], [23, 5.75, .12], [66.4, 5.7, -.1], [2.4, 65.7, .08], [7.6, 65.7, -.06], [77.4, 65.7, .1]];
export const UTILITY = [[-30.9, -13.8, Math.PI / 2], [30.9, -7, -Math.PI / 2], [60.4, 19, 0], [-30.9, 53, Math.PI / 2], [74.6, 79, 0]];
// A corner newsstand-size kiosk and the subway stairs.
export const SUBWAY = { x0: 22.4, x1: 27.9, z0: 20.3, z1: 21.9 };
export const FOOD_CART = { x0: 49.6, x1: 52.6, z0: 21, z1: 22.7 };
export const SHELTER = { x0: 81.2, x1: 85.2, z0: 18.9, z1: 20.4 };

// Parked cars: [x, lane, model, paint, street]. Nothing parks in front of our shops' doors, or across the alley.
export const PARKED = [
  [-26, 'n', 'sedan', '#7e8790'],
  [22.4, 'n', 'suv', '#dfe2e4'], [-25.4, 's', 'suv', '#33475f'], [-19.6, 's', 'sedan', '#c9ccce'], [-13.6, 's', 'tarp', ''],
  [-7.6, 's', 'sedan', '#20242a'], [-1.4, 's', 'coupe', '#0d5a3c'], [10.8, 's', 'suv', '#6d2a22'], [17, 's', 'sedan', '#4c6a86'],
  [56, 'n', 'sedan', '#b9bcbf'], [62, 'n', 'suv', '#1f2f45'], [68.2, 'n', 'sedan', '#2b2e33'], [80.6, 'n', 'coupe', '#8d1414'], [92.4, 'n', 'sedan', '#8b8f8a'],
  [56.4, 's', 'suv', '#8d9296'], [68, 's', 'sedan', '#5e1c22'], [74.2, 's', 'suv', '#26292e'],
  [-25.6, 'n', 'sedan', '#26323e', 1], [-19.4, 'n', 'suv', '#8a8f91', 1], [-8.2, 'n', 'sedan', '#7a1f1c', 1], [-1.6, 'n', 'suv', '#1f2226', 1], [22.6, 'n', 'sedan', '#c9ccce', 1],
  [-24, 's', 'suv', '#dfe2e4', 1], [-17.6, 's', 'coupe', '#23406b', 1], [9.4, 's', 'sedan', '#41474c', 1], [21.8, 's', 'suv', '#54301f', 1],
  [55, 'n', 'suv', '#33475f', 1], [67, 'n', 'sedan', '#dadcda', 1], [79.8, 'n', 'sedan', '#2b2e33', 1], [92, 'n', 'suv', '#6d7478', 1], [59, 's', 'sedan', '#8b8f8a', 1], [71.4, 's', 'suv', '#1f2f45', 1], [90, 's', 'sedan', '#4c6a86', 1],
];
const CAR = { sedan: [4.7, 1.86], suv: [4.75, 1.96], coupe: [4.6, 2.25], tarp: [4.4, 1.8] };
/** The middle of a parking lane: north or south side, on 86th (0) or 85th (1). */
export const laneZ = (lane, street = 0) => STREETS[street][lane === 'n' ? 'parkNorth' : 'parkSouth'];
export const parkedRect = ([x, lane, model, , street]) => {
  const [length, width] = CAR[model], z = laneZ(lane, street);
  return { x0: x - length / 2, x1: x + length / 2, z0: z - width / 2, z1: z + width / 2 };
};

// ── Walking obstacles outside the shops ───────────────────────────────────────
// `top` is how high the camera must be to see over; 0 for things too thin to hide a robot.
const rect = (x0, x1, z0, z1, top) => ({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, ...(top === undefined ? {} : { top }) });
const post = ([x, z], r = .22) => rect(x - r, x + r, z - r, z + r, 0);
// A stoop comes down on the right as one leaves the house, whichever way it faces.
const stoops = ROWS.flatMap(({ lots, face, z0, z1 }) => lots.filter(lot => lot.stoop).map(lot => face === '-z' ? rect(lot.x1 - 3, lot.x1 - .7, z0 - 2, z0, 1.6) : rect(lot.x0 + .7, lot.x0 + 3, z1, z1 + 2, 1.6)));
// Sandwich boards outside the shops that would have one: [x, z, turn].
const BOARDED = ['ramen', 'wine', 'pizza', 'flowers', 'bagels', 'diner', 'records', 'bakery', 'deli', 'icecream', 'plants'];
export const BOARDS = ROWS.flatMap(({ lots, face, z0, z1 }) => lots.filter(lot => BOARDED.includes(lot.shop)).map(lot => face === '+z' ? [lot.x1 - 1.4, z1 + 1.5, .35] : [lot.x0 + 1.4, z0 - 1.3, Math.PI + .3]));
// The park's railing, in runs between its gates, and the fountain with the mark standing in it.
export const RAILINGS = (({ x0, x1, z0, z1, cx, cz, gate }) => [[x0, cx - gate, z0, z0], [cx + gate, x1, z0, z0], [x0, x0, z0, cz - gate], [x0, x0, cz + gate, z1], [x1, x1, z0, cz - gate], [x1, x1, cz + gate, z1], [x0, x1, z1, z1]])(PARK);
const FOUNTAIN = (({ cx, cz, basin: r }) => [rect(cx - r, cx + r, cz - r * .42, cz + r * .42, .7), rect(cx - r * .42, cx + r * .42, cz - r, cz + r, .7), rect(cx - r * .76, cx + r * .76, cz - r * .76, cz + r * .76, .7), rect(cx - 1.6, cx + 1.6, cz - .4, cz + .4, 2.6)])(PARK);
export const cityObstacles = [
  ...SCHOOLZ_EXTRAS.pencils.map(({ x, z }) => post([x, z], .2)), ...SCHOOLZ_EXTRAS.lockers.map(({ x, z, w, d }) => rect(x - d / 2, x + d / 2, z - w / 2, z + w / 2)),
  ...STAFFY_EXTRAS.speakers.map(({ x, z }) => rect(x - .43, x + .43, z - .31, z + .31)), ...STAFFY_EXTRAS.shelves.map(({ x, z, w, d }) => rect(x - d / 2, x + d / 2, z - w / 2, z + w / 2)),
  ...BOARDS.map(([x, z]) => rect(x - .32, x + .32, z - .28, z + .28, 1.1)),
  // The street walls, block by block. The shops' own walls are in navigation.js.
  rect(-30, STAFFY.x0, FAR.minZ, GO_CAFE.back), rect(STAFFY.x0, -7.35, FAR.minZ, STAFFY.back), rect(17.05, 30, FAR.minZ, 0), rect(48, 100, FAR.minZ, 0),
  rect(-7.35, 17.6, FAR.minZ, -20.4), rect(7.35, 17.6, -20.4, SCHOOLZ.back),
  rect(-30, 30, STREET.southWall, YARD.z0), ...SHEDS.map(shed => rect(shed.x0, shed.x1, shed.z0, shed.z1)), rect(48, 100, STREET.southWall, YARD.z0),
  rect(-30, ALLEY.x0, YARD.z1, E85.northWall), rect(ALLEY.x1, 30, YARD.z1, E85.northWall), rect(48, 100, YARD.z1, E85.northWall),
  rect(48, 100, E85.southWall, FAR.maxZ), rect(-30, 30, PARK.z1 + .15, FAR.maxZ),
  ...RAILINGS.map(([x0, x1, z0, z1]) => rect(x0 - .14, x1 + .14, z0 - .14, z1 + .14, 1.05)), ...FOUNTAIN, ...YARD_THINGS.map(([, x, z, w, d, h]) => rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h)),
  ...stoops,
  ...TREES.map(p => post(p, .7)), ...LAMPS.map(p => post(p, .16)), ...HYDRANTS.map(p => post(p, .2)), ...CANS.map(p => post(p, .33)),
  ...BENCHES.map(([x, z, turn]) => { const c = Math.abs(Math.cos(turn)), s = Math.abs(Math.sin(turn)), w = c + .36 * s, d = s + .36 * c; return rect(x - w * (c * s > .1 ? .8 : 1), x + w * (c * s > .1 ? .8 : 1), z - d * (c * s > .1 ? .8 : 1), z + d * (c * s > .1 ? .8 : 1), .9); }), ...CAFE.map(([x, z]) => rect(x - .5, x + .5, z - .95, z + .95, .9)),
  ...PLANTERS.map(([x, z]) => rect(x - .48, x + .48, z - .25, z + .25, .9)), ...BIKES.map(([x, z]) => rect(x - .95, x + .95, z - .25, z + .25, 1.1)),
  ...UTILITY.map(([x, z]) => post([x, z], .42)), ...PARKED.map(p => { const r = parkedRect(p); return rect(r.x0, r.x1, r.z0, r.z1, 1.7); }),
  rect(SUBWAY.x0, SUBWAY.x1, SUBWAY.z0, SUBWAY.z1), rect(FOOD_CART.x0, FOOD_CART.x1, FOOD_CART.z0, FOOD_CART.z1), rect(SHELTER.x0, SHELTER.x1, SHELTER.z0, SHELTER.z0 + .3),
];
