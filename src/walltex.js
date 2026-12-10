import * as THREE from 'three';

// Wall finishes drawn in code, so there are no image files to ship. Each tile repeats seamlessly;
// `size` is how many metres one tile covers on the wall.
const rng = (seed) => () => { // mulberry32: same picture on every load
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const N = 512;
const pick = (r, list) => list[Math.floor(r() * list.length)];
const speckle = (g, r, count, alpha) => {
  for (let i = 0; i < count; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
    g.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2);
  }
};

function brick() { // 4 bricks across, 12 courses, running bond
  const r = rng(1), g = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d');
  g.fillStyle = '#cfc6b4'; // mortar
  g.fillRect(0, 0, N, N);
  const h = N / 12, w = N / 4, gap = 4;
  for (let row = 0; row < 12; row++) {
    for (let col = -1; col < 4; col++) {
      const x = col * w + (row % 2) * (w / 2), y = row * h;
      g.fillStyle = pick(r, ['#a8503a', '#9a4632', '#b25b40', '#8f4130', '#b86a4c']);
      for (const dx of [0, N]) g.fillRect(x - dx + gap / 2, y + gap / 2, w - gap, h - gap); // second copy wraps the seam
    }
  }
  speckle(g, r, 2500, 0.12);
  return { canvas: g.canvas, size: 0.8 };
}

function wood() { // fibre-cement "conwood" boards, 0.2 m wide, with grain
  const r = rng(2), g = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d');
  const h = N / 4;
  for (let p = 0; p < 4; p++) {
    g.fillStyle = pick(r, ['#b07a4a', '#a56f40', '#b98556', '#9c673a']);
    g.fillRect(0, p * h, N, h);
    for (let i = 0; i < 26; i++) { // grain lines: whole sine periods across the tile, so the edges meet
      const y0 = p * h + 4 + r() * (h - 8), amp = 1 + r() * 3, k = 1 + Math.floor(r() * 3), ph = r() * 6.28;
      g.strokeStyle = r() > 0.5 ? 'rgba(60,35,15,0.28)' : 'rgba(255,230,190,0.18)';
      g.lineWidth = 0.6 + r() * 1.2;
      g.beginPath();
      for (let x = 0; x <= N; x += 8) g[x ? 'lineTo' : 'moveTo'](x, y0 + amp * Math.sin((2 * Math.PI * k * x) / N + ph));
      g.stroke();
    }
    g.fillStyle = 'rgba(30,16,6,0.75)'; // board joint
    g.fillRect(0, p * h + h - 3, N, 3);
    g.fillStyle = 'rgba(255,235,200,0.25)';
    g.fillRect(0, p * h, N, 1.5);
  }
  speckle(g, r, 1500, 0.08);
  return { canvas: g.canvas, size: 0.8 };
}

function stone() { // stacked natural stone in rows of uneven height
  const r = rng(3), g = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d');
  g.fillStyle = '#5d5a53'; // joints
  g.fillRect(0, 0, N, N);
  const split = (total, lo, hi) => { // random pieces that add up to exactly `total`
    const out = [];
    let left = total;
    while (left > hi + lo) { const v = lo + r() * (hi - lo); out.push(v); left -= v; }
    out.push(left);
    return out;
  };
  let y = 0;
  for (const h of split(N, 70, 130)) {
    let x = r() * 60;
    for (const w of split(N, 90, 200)) {
      g.fillStyle = pick(r, ['#8c8a82', '#a39f93', '#7d7b74', '#b2ab9a', '#968f80']);
      for (const dx of [0, N]) { g.beginPath(); g.roundRect(x - dx + 2, y + 2, w - 4, h - 4, 7); g.fill(); }
      x += w;
    }
    y += h;
  }
  speckle(g, r, 5000, 0.14);
  return { canvas: g.canvas, size: 1 };
}

export const WALL_FINISHES = [['ก่ออิฐ', 'brick', brick], ['ไม้คอนวูด', 'wood', wood], ['ผนังหิน', 'stone', stone]];

const cache = {};
export function finish(key) { // { texture, size, url }, drawn on first use
  if (cache[key]) return cache[key];
  const [, , draw] = WALL_FINISHES.find((f) => f[1] === key);
  const { canvas, size } = draw();
  const texture = new THREE.CanvasTexture(canvas);
  Object.assign(texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
  return (cache[key] = { texture, size, url: canvas.toDataURL('image/jpeg', 0.7) });
}
