// Layer ids are the mesh names written by tools/export_web.py.
const FRONT = [0.75, 0.45, 1]; // camera direction in glTF axes: +x right, +y up, +z front
const ABOVE = [0.3, 1.1, 0.75];

// Plan coordinates (metres, as in the Blender file): x 0..4.5 from grid A to B, y -1.4..8 from the front (grid 1)
// to the rear (grid 3). Slabs are at +0.20, +3.20, +6.20 and the rear roof strip at +9.35.
export const LEVELS = [[1, 'house_floor1'], [2, 'house_floor2'], [3, 'house_floor3'], [4, 'house_roof']]; // level 4 = roof
const LEVELS_ = LEVELS;
/** Layer ids of the end-unit side items (side) and the party walls (party) of a level; no kind = both. */
export const auxIds = (level, kind) => ['side', 'party'].filter((k) => !kind || k === kind).flatMap((k) => ['L', 'R'].map((s) => `house_${k}${s}${level}`));
export const PITCH = 4.85; // units in a row stand this far apart (x, metres): party walls touch
// sides: which side walls show their windows and screens; party: where a plain party wall closes the side
const END = (exposed) => ({ sides: { L: exposed === 'L', R: exposed === 'R' }, party: { L: exposed === 'R', R: exposed === 'L' } });
const MID = { sides: { L: false, R: false }, party: { L: true, R: true } };
export const LAYOUTS = {
  corner: { label: 'หลังมุม', units: [{ sides: { L: true, R: true }, party: { L: false, R: false } }] },
  mid: { label: 'หลังกลาง', units: [MID] },
  row: { label: 'แถว 4 หลัง', units: [END('L'), { ...MID, mirror: true }, MID, { ...END('L'), mirror: true }] }, // the last corner is mirrored: exposed side on the right
};
const H = ['house_roof', 'house_floor3', 'house_floor2', 'house_floor1', 'house_site'];
export const MODELS = {
  house: {
    label: 'บ้าน',
    file: 'house.glb',
    layers: [
      { id: 'house_roof', label: 'หลังคา' },
      { id: 'house_floor3', label: 'ชั้น 3' },
      { id: 'house_floor2', label: 'ชั้น 2' },
      { id: 'house_floor1', label: 'ชั้น 1' },
      { id: 'house_site', label: 'พื้นดินและสวน', noFit: true },
    ],
    presets: [
      { label: 'ทั้งหลัง', show: H, view: FRONT },
      { label: 'ชั้น 1', show: ['house_floor1', 'house_site'], view: ABOVE },
      { label: 'ชั้น 2', show: ['house_floor2', 'house_floor1', 'house_site'], view: ABOVE },
      { label: 'ชั้น 3', show: ['house_floor3', 'house_floor2', 'house_floor1', 'house_site'], view: ABOVE },
      { label: 'หลังคา', show: ['house_roof'], view: ABOVE },
    ],
    aux: LEVELS_.flatMap(([n]) => auxIds(n)), // side items and party walls, shown per unit (see applyUnits in main.js)
    // from the ceiling plans A-07..A-09; x from grid 1, y from the front wall (grid C); areas are net, read off the plan
    rooms: [
      { name: 'เฉลียง', at: [2.25, -0.6, 0.2], span: [0, 4.5, -1.2, 0], layer: 'house_floor1', outside: true },
      { name: 'ห้องรับแขก', at: [1.8, 3.2, 0.2], span: [0.05, 4.4, 0.1, 6.4], layer: 'house_floor1', area: 22.5 },
      { name: 'ซักล้าง', at: [1.2, 7.2, 0.2], span: [0.05, 2.35, 6.45, 8], layer: 'house_floor1' },
      { name: 'ห้องน้ำ 1', at: [3.4, 7.2, 0.2], span: [2.4, 4.45, 6.45, 8], layer: 'house_floor1' },
      { name: 'ระเบียง 1', at: [1.3, -0.6, 3.2], span: [0, 2.6, -1.2, 0], layer: 'house_floor2', outside: true },
      { name: 'ห้องนั่งเล่น', at: [1.3, 2.0, 3.2], span: [0.05, 2.55, 0.1, 3.9], layer: 'house_floor2' },
      { name: 'โถง', at: [3.5, 4.7, 3.2], span: [2.5, 4.4, 3.95, 5.45], layer: 'house_floor2' },
      { name: 'ห้องน้ำ 2', at: [1.3, 4.7, 3.2], span: [0.1, 2.45, 3.95, 5.45], layer: 'house_floor2' },
      { name: 'ห้องนอน 3', at: [2.25, 6.7, 3.2], span: [0.05, 4.4, 5.5, 7.9], layer: 'house_floor2' },
      { name: 'ระเบียง 2', at: [1.3, -0.6, 6.2], span: [0, 2.6, -1.2, 0], layer: 'house_floor3', outside: true },
      { name: 'ห้องนอน 1', at: [1.7, 2.0, 6.2], span: [0.05, 3.4, 0.1, 3.9], layer: 'house_floor3' },
      { name: 'โถง', at: [3.4, 4.7, 6.2], span: [2.45, 4.4, 3.95, 5.45], layer: 'house_floor3' },
      { name: 'ห้องน้ำ 3', at: [1.3, 4.7, 6.2], span: [0.05, 2.4, 3.95, 5.4], layer: 'house_floor3' },
      { name: 'ห้องนอน 2', at: [2.25, 6.7, 6.2], span: [0.05, 4.4, 5.5, 7.9], layer: 'house_floor3' },
    ],
  },
  structure: {
    label: 'โครงสร้าง',
    file: 'structure.glb',
    layers: [
      { id: 's_roof', group: 'หลังคา', label: 'โครงเหล็กหลังคา' },
      { id: 's_beams4', group: 'หลังคา', label: 'คานหลังคา', rebar: 'r_beams4' },
      { id: 's_slabs4', group: 'หลังคา', label: 'พื้นแถบหลังคา', rebar: 'r_slabs4' },
      { id: 's_columns3', group: 'ชั้น 3', label: 'เสาชั้น 3', rebar: 'r_columns3' },
      { id: 's_slabs3', group: 'ชั้น 3', label: 'พื้นชั้น 3 และบันได', rebar: 'r_slabs3' },
      { id: 's_beams3', group: 'ชั้น 3', label: 'คานชั้น 3', rebar: 'r_beams3' },
      { id: 's_columns2', group: 'ชั้น 2', label: 'เสาชั้น 2', rebar: 'r_columns2' },
      { id: 's_slabs2', group: 'ชั้น 2', label: 'พื้นชั้น 2 และบันได', rebar: 'r_slabs2' },
      { id: 's_beams2', group: 'ชั้น 2', label: 'คานชั้น 2', rebar: 'r_beams2' },
      { id: 's_columns1', group: 'ชั้น 1', label: 'เสาชั้น 1', rebar: 'r_columns1' },
      { id: 's_slabs1', group: 'ชั้น 1', label: 'พื้นชั้น 1 และบันได', rebar: 'r_slabs1' },
      { id: 's_beams1', group: 'ชั้น 1', label: 'คานคอดิน', rebar: 'r_beams1' },
      { id: 's_footings', group: 'ฐานราก', label: 'ฐานราก', rebar: 'r_footings' },
      { id: 's_piles', group: 'ฐานราก', label: 'เสาเข็ม (ย่อเหลือ 5.25 ม.)' },
    ],
    presets: [
      { label: 'ทั้งหมด', show: null, view: FRONT }, // filled in below
      { label: 'ฐานราก', show: ['s_footings', 's_piles'], view: FRONT },
      { label: 'ชั้น 1', show: ['s_footings', 's_columns1', 's_slabs1', 's_beams1'], view: ABOVE },
      { label: 'ชั้น 2', show: ['s_columns2', 's_slabs2', 's_beams2'], view: ABOVE },
      { label: 'ชั้น 3', show: ['s_columns3', 's_slabs3', 's_beams3'], view: ABOVE },
      { label: 'โครงหลังคา', show: ['s_roof', 's_beams4', 's_slabs4'], view: ABOVE },
    ],
  },
};
MODELS.structure.presets[0].show = MODELS.structure.layers.map((l) => l.id);

// elevations; dir = from the building towards the viewer (glTF axes: +z is the front)
export const ELEVATIONS = [
  { label: '1 หน้า', dir: [0, 0, 1] },
  { label: '2 ซ้าย', dir: [-1, 0, 0] },
  { label: '3 หลัง', dir: [0, 0, -1] },
  { label: '4 ขวา', dir: [1, 0, 0] },
];

// plans: cut = height of the horizontal cut (1.2 m above each floor)
export const PLANS = [
  { label: 'แปลนชั้น 1', floor: 'house_floor1', show: ['house_floor1', 'house_site'], cut: 1.4 },
  { label: 'แปลนชั้น 2', floor: 'house_floor2', show: ['house_floor2', 'house_floor1', 'house_site'], cut: 4.4 },
  { label: 'แปลนชั้น 3', floor: 'house_floor3', show: ['house_floor3', 'house_floor2', 'house_floor1', 'house_site'], cut: 7.4 },
];

// section A-A cuts across the stair run (x), B-B along the house through the stair (y)
export const SECTIONS = {
  A: { label: 'A-A', axis: 'x', at: 3.9, min: 0.1, max: 4.4, keep: -1, dir: [1, 0, 0], dir3d: [1, 0.5, 0.55] },
  B: { label: 'B-B', axis: 'y', at: 2.6, min: -1.4, max: 8, keep: 1, dir: [0, 0, 1], dir3d: [0.55, 0.5, 1] },
};

/** Does the cut at `at` pass through a room's plan rectangle [x0, x1, y0, y1]? */
export function crosses([x0, x1, y0, y1], section, at) {
  const [a, b] = section.axis === 'x' ? [x0, x1] : [y0, y1];
  return a < at && at < b;
}

// warm lamps at night (dark theme): [x, y, floor level]
export const NIGHT_LAMPS = [[2.2, 4, 0.2], [2.2, 4, 3.2], [2.2, 4, 6.2]];
export const REBAR_FILE = 'rebar.glb';

// materials faded when rebar is on (roof steel stays solid); names from banburi_house.blend
export const CONCRETE = /^(S_Column|S_Beam|S_PileCap|S_Pile|Concrete|StairConcrete)$/;




