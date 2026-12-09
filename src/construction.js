// Construction sequence. Time t runs from 0 to BUILD_STEPS.length; step i happens while t goes from i to i + 1.
// What is on screen depends only on t, so the slider can jump anywhere.
// a column is built in two steps: the bars are tied first (tie), then the concrete is poured round them (the bars stay in view until it is done)
const tie = (n) => ({ label: `ผูกเหล็กเสาชั้น ${n}`, tie: [`r_columns${n}`] });
const column = (n) => ({ label: `เสาชั้น ${n}`, add: [`s_columns${n}`] });
const concrete = (label, ...ids) => ({ label, add: ids.map((i) => `s_${i}`), rebar: ids.map((i) => `r_${i}`) });

export const BUILD_STEPS = [
  concrete('ฐานราก', 'footings'),
  { label: 'เสาเข็ม', add: ['s_piles'] }, // driven down from the footing
  concrete('คานคอดิน', 'beams1'),
  tie(1),
  column(1),
  concrete('พื้นชั้น 1 และบันได', 'slabs1'),
  concrete('คานชั้น 2', 'beams2'),
  tie(2),
  column(2),
  concrete('พื้นชั้น 2 และบันได', 'slabs2'),
  concrete('คานชั้น 3', 'beams3'),
  tie(3),
  column(3),
  concrete('พื้นชั้น 3 และบันได', 'slabs3'),
  concrete('คานและพื้นหลังคา', 'beams4', 'slabs4'),
  { label: 'โครงเหล็กหลังคา', add: ['s_roof'] },
  { label: 'ผนังและงานสถาปัตย์ ชั้น 1', add: ['house_floor1'], remove: ['s_beams1', 's_columns1', 's_slabs1'] },
  { label: 'ผนังและงานสถาปัตย์ ชั้น 2', add: ['house_floor2'], remove: ['s_beams2', 's_columns2', 's_slabs2'] },
  { label: 'ผนังและงานสถาปัตย์ ชั้น 3', add: ['house_floor3'], remove: ['s_beams3', 's_columns3', 's_slabs3'] },
  { label: 'หลังคาและกันสาด', add: ['house_roof'], remove: ['s_roof', 's_beams4', 's_slabs4'] },
  { label: 'บ้านเสร็จสมบูรณ์', add: ['house_site'], remove: ['s_piles', 's_footings'] },
];
/** { layer id: share built, 0..1 from the bottom up } for every layer on screen at time t. */
export function frameAt(t) {
  const shown = {};
  BUILD_STEPS.forEach((step, i) => {
    const p = Math.min(1, Math.max(0, t - i));
    if (p === 0) return;
    if (step.tie) { if (t < i + 2) for (const id of step.tie) shown[id] = p; return; } // bars stay until the pour that follows is done
    // concrete work: the bars go up in the first half of the step, the concrete is poured in the second
    const pour = step.rebar ? Math.max(0, p * 2 - 1) : p;
    if (step.rebar && p < 1) for (const id of step.rebar) shown[id] = Math.min(1, p * 2);
    if (pour > 0) for (const id of step.add) shown[id] = pour;
    if (p === 1) for (const id of step.remove ?? []) delete shown[id]; // now covered by the finished work
  });
  return shown;
}

export const stepAt = (t) => Math.min(BUILD_STEPS.length - 1, Math.max(0, Math.ceil(t) - 1));



