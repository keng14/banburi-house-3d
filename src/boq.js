import { MODELS } from './layers.js';

// Quantities measured from banburi_house.blend (volumes of the structure meshes, wall area = wall volume / thickness).
// Prices are placeholders the viewer can edit; steel is estimated from usual kg per m3 of concrete.
const area = (layer) => MODELS.house.rooms.filter((r) => r.layer === layer && !r.outside)
  .reduce((s, r) => s + (r.area ?? (r.span[1] - r.span[0]) * (r.span[3] - r.span[2])), 0);
const F = { piles: 2.54, caps: 1.11, cols: 2.84, beams: 3.83 + 3.96 + 3.71 + 2.41, slabs: 21.14 };
const kg = (v, r) => Math.round(v * r);
const GROUPS = [
  ['1. งานฐานราก', [
    ['เสาเข็ม (ยาว 5.25 ม.) คอนกรีต', 'ลบ.ม.', F.piles, 3500],
    ['ฐานรากและหัวเสาเข็ม คอนกรีต', 'ลบ.ม.', F.caps, 3200],
    ['เหล็กเสริมฐานราก-เสาเข็ม (ประมาณ)', 'กก.', kg(F.piles, 80) + kg(F.caps, 100), 28],
  ]],
  ['2. งานโครงสร้างคอนกรีตเสริมเหล็ก', [
    ['เสา คอนกรีต', 'ลบ.ม.', F.cols, 3200],
    ['คาน (คอดิน ชั้น 2 ชั้น 3 หลังคา) คอนกรีต', 'ลบ.ม.', F.beams, 3200],
    ['พื้นและบันได คอนกรีต', 'ลบ.ม.', F.slabs, 3200],
    ['เหล็กเสริมเสา (ประมาณ)', 'กก.', kg(F.cols, 150), 28],
    ['เหล็กเสริมคาน (ประมาณ)', 'กก.', kg(F.beams, 120), 28],
    ['เหล็กเสริมพื้นและบันได (ประมาณ)', 'กก.', kg(F.slabs, 90), 28],
  ]],
  ['3. งานสถาปัตยกรรม', [
    ['ผนังก่ออิฐมวลเบา', 'ตร.ม.', 259, 450],
    ['ฉาบปูนเรียบทั้งสองด้าน (ประมาณ 2 เท่าของพื้นที่ผนัง)', 'ตร.ม.', 518, 180],
    ['พื้นผิวกระเบื้อง ชั้น 1 (พื้นที่ใช้สอย)', 'ตร.ม.', +area('house_floor1').toFixed(1), 750],
    ['พื้นผิวกระเบื้อง ชั้น 2 (พื้นที่ใช้สอย)', 'ตร.ม.', +area('house_floor2').toFixed(1), 750],
    ['พื้นผิวกระเบื้อง ชั้น 3 (พื้นที่ใช้สอย)', 'ตร.ม.', +area('house_floor3').toFixed(1), 750],
    ['พื้นระเบียงและเฉลียง', 'ตร.ม.', 14.4, 750],
    ['ราวระเบียงเหล็ก', 'ม.', 10, 3500],
  ]],
  ['4. งานหลังคา', [
    ['หลังคาเมทัลชีทลอนคู่ลาด 10° พร้อมโครงเหล็ก', 'ตร.ม.', 40.9, 1800],
    ['ครอบ ขอบหลังคา และแฟลชชิ่ง', 'ม.', 21.6, 650],
    ['รางน้ำและท่อระบายน้ำ', 'ม.', 14, 450],
  ]],
  ['5. งานไม้ระแนงและอื่น ๆ', [
    ['ไม้ระแนงพร้อมโครงเหล็กและตัวยึด', 'ตร.ม.', 42, 2200],
    ['ประตู-หน้าต่างอะลูมิเนียม (จำนวนชุดนับจากรูปด้าน A-10/A-11 เท่านั้น)', 'ชุด', 16, 8500],
  ]],
];

const body = document.querySelector('#t tbody');
const money = (n) => n.toLocaleString('th-TH', { maximumFractionDigits: 0 });
const sums = [];
let seq = 0;
for (const [title, rows] of GROUPS) {
  body.insertAdjacentHTML('beforeend', `<tr class="group"><td colspan="6">${title}</td></tr>`);
  const trs = rows.map(([name, unit, qty, price]) => {
    const tr = document.createElement('tr');
    tr.className = 'item';
    tr.innerHTML = `<td>${++seq}</td><td>${name}</td><td>${unit}</td><td>${qty.toLocaleString('th-TH', { maximumFractionDigits: 2 })}</td><td><input type="number" min="0" value="${price}" aria-label="ราคาต่อหน่วย"></td><td class="amt"></td>`;
    tr.qty = qty;
    body.append(tr);
    return tr;
  });
  const sum = document.createElement('tr');
  sum.className = 'sum';
  sum.innerHTML = '<td></td><td colspan="4">รวมหมวดนี้</td><td class="amt"></td>';
  body.append(sum);
  sums.push({ trs, sum });
}
const total = document.createElement('tr');
total.className = 'total';
total.innerHTML = '<td></td><td colspan="4">รวมทั้งสิ้น (ยังไม่รวมค่าแรง ภาษี และอื่น ๆ)</td><td class="amt"></td>';
body.append(total);
function update() {
  let all = 0;
  for (const { trs, sum } of sums) {
    let s = 0;
    for (const tr of trs) {
      const v = tr.qty * (Number(tr.querySelector('input').value) || 0);
      tr.querySelector('.amt').textContent = money(v);
      s += v;
    }
    sum.querySelector('.amt').textContent = money(s);
    all += s;
  }
  total.querySelector('.amt').textContent = money(all);
}
body.addEventListener('input', update);
update();
