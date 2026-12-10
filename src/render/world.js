// 原っぱ：空（時間で変わる）・遠くの丘・近くの丘・草地・木と花。
// cam：画面の左はしがワールドのどこか（px）。遠いものほどゆっくり動く（パララックス）。
import { C, ell, solid } from './style.js';
import { drawIcon } from './icons.js';

const SKY = { day: ['#8fd0ff', '#e2f5ff'], evening: ['#ff9f7a', '#ffe3bd'], night: ['#141945', '#3a3f7a'] };
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // いつも同じ乱数

function hills(g, W, H, cam, k, y0, amp, wl, fill, shade, seed) {
  const off = cam * k;
  solid(g, () => {
    g.beginPath(); g.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 16; x += 8) {
      const w = x + off;
      g.lineTo(x, y0 - amp * (0.6 * Math.sin(w / wl + seed) + 0.4 * Math.sin(w / (wl * 0.43) + seed * 3)));
    }
    g.lineTo(W + 16, H + 10); g.closePath();
  }, fill, shade, 3, 1.2);
}

// 丸をいくつか重ねた形（外側だけ縁取りが残る）
function blob(g, circles, base, shade, off) {
  solid(g, () => { g.beginPath(); circles.forEach(([x, y, r]) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }); }, base, shade, off, 1);
}

function cloud(g, x, y, s) {
  blob(g, [[x - 5 * s, y, 3.6 * s], [x + s, y - 2 * s, 5 * s], [x + 6.5 * s, y + 0.5 * s, 3.4 * s]], '#ffffff', '#e4ecf8', 2);
}

function tree(g, x, y, s) {
  solid(g, () => { g.beginPath(); g.moveTo(x - 2 * s, y); g.lineTo(x - 1.4 * s, y - 14 * s); g.lineTo(x + 1.4 * s, y - 14 * s); g.lineTo(x + 2 * s, y); g.closePath(); }, '#c99a66', '#a87a4c', 1.5, 0.9);
  blob(g, [[x, y - 20 * s, 9 * s], [x + 7 * s, y - 15 * s, 6 * s], [x - 7 * s, y - 15 * s, 6 * s]], '#8fd17e', '#6fb661', 3);
}

function flower(g, x, y, s, i) {
  const col = ['#ffb3c7', '#ffffff', '#ffe27a', '#c9b8ff'][i % 4];
  g.lineWidth = 1.2; g.strokeStyle = C.LINE; g.fillStyle = col;
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4; ell(g, x + Math.cos(a) * 1.1 * s, y + Math.sin(a) * 1.1 * s, 0.9 * s, 0.9 * s); g.fill(); g.stroke(); }
  g.fillStyle = '#ffcf5a'; ell(g, x, y, 0.7 * s, 0.7 * s); g.fill();
}

export function drawWorld(g, W, H, L, cam, sky, t) {
  const { s, hz, groundTop, worldW } = L;
  const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, SKY[sky][0]); gr.addColorStop(1, SKY[sky][1]);
  g.fillStyle = gr; g.fillRect(0, 0, W, hz + 20 * s);
  if (sky === 'night') {
    g.fillStyle = '#fff6c8';
    for (let i = 0; i < 40; i++) { const x = (rnd(i) * W * 1.3 - cam * 0.03) % W, y = rnd(i + 99) * hz * 0.8; ell(g, (x + W) % W, y, 0.35 * s, 0.35 * s); g.fill(); }
    drawIcon(g, 'moon', W * 0.8, hz * 0.35, 18 * s);
  } else drawIcon(g, 'sun', W * 0.8, sky === 'day' ? hz * 0.35 : hz * 0.8, 20 * s);
  if (sky !== 'night') {
    for (let i = 0; i < 5; i++) {
      const span = W + 40 * s, x = ((rnd(i) * span + t * s * (0.8 + rnd(i + 7)) - cam * 0.12) % span + span) % span - 20 * s;
      cloud(g, x, hz * (0.15 + rnd(i + 3) * 0.5), s * (1.4 + rnd(i + 5) * 0.6));
    }
  }
  hills(g, W, H, cam, 0.15, groundTop - H * 0.06, H * 0.035, W * 0.2, '#c9eab8', '#b5dea3', 1);
  hills(g, W, H, cam, 0.4, groundTop - H * 0.02, H * 0.02, W * 0.13, '#acdf98', '#97d184', 4);
  // 草地
  solid(g, () => { g.beginPath(); g.rect(-10, groundTop, W + 20, H - groundTop + 10); }, '#b6e59c', '#a4d98a', 0, 1.2);
  g.strokeStyle = '#86c46f'; g.lineWidth = 1.6; g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x = rnd(i + 200) * worldW - cam, y = groundTop + 3 * s + rnd(i + 300) * (H - groundTop - 4 * s);
    if (x < -10 || x > W + 10) continue;
    g.beginPath(); g.moveTo(x - 1.2 * s, y - 1.5 * s); g.lineTo(x, y); g.lineTo(x + 1.2 * s, y - 1.8 * s); g.stroke();
  }
  [0.04, 0.17, 0.36, 0.55, 0.7, 0.86, 0.97].forEach((p, i) => {   // 奥にならぶ木
    const x = p * worldW - cam, k = s * (0.7 + rnd(i + 900) * 0.5);
    if (x > -30 * k && x < W + 30 * k) tree(g, x, groundTop + 2 * s, k);
  });
  for (let i = 0; i < 120; i++) {
    const x = rnd(i + 500) * worldW - cam, y = groundTop + 4 * s + rnd(i + 600) * (H - groundTop - 7 * s);
    if (x > -10 && x < W + 10) flower(g, x, y, s, i);
  }
}
