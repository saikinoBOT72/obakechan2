// 原っぱの地面：遠くの丘（小さな木つき）・近くの丘・草地・奥の木・草と花。空は sky.js。
// 草地の上のものは view.js の遠近法で置く（奥ほど小さく、間がつまる）。
import { C, ell, solid } from './style.js';
import { blob, rnd } from './sky.js';
import { projectY } from './view.js';

function hillY(w, y0, amp, wl, seed) { return y0 - amp * (0.6 * Math.sin(w / wl + seed) + 0.4 * Math.sin(w / (wl * 0.43) + seed * 3)); }

function hills(g, L, cam, k, y0, amp, wl, fill, shade, seed) {
  const { W, H } = L, off = cam * k;
  solid(g, () => {
    g.beginPath(); g.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 16; x += 8) g.lineTo(x, hillY(x + off, y0, amp, wl, seed));
    g.lineTo(W + 16, H + 10); g.closePath();
  }, fill, shade, 3, 1.2);
}

// 遠くの丘の上の小さな木
function farTrees(g, L, cam, y0, amp, wl, seed) {
  const { W, s } = L, off = cam * 0.15, gap = W * 0.09;
  for (let i = Math.floor((off - 20) / gap); i * gap - off < W + 20; i++) {
    if (rnd(i + 700) < 0.45) continue;
    const w = i * gap + rnd(i + 800) * gap * 0.6, x = w - off, y = hillY(w, y0, amp, wl, seed) + s;
    blob(g, [[x, y - 2.2 * s, 2.2 * s], [x + 1.6 * s, y - 1.2 * s, 1.5 * s]], '#a3d391', '#8cc47c', 0.8, 0.6);
  }
}

function tree(g, x, y, s) {
  solid(g, () => { g.beginPath(); g.moveTo(x - 2 * s, y); g.lineTo(x - 1.4 * s, y - 14 * s); g.lineTo(x + 1.4 * s, y - 14 * s); g.lineTo(x + 2 * s, y); g.closePath(); }, '#c99a66', '#a87a4c', 1.5, 0.9);
  blob(g, [[x, y - 20 * s, 9 * s], [x + 7 * s, y - 15 * s, 6 * s], [x - 7 * s, y - 15 * s, 6 * s]], '#8fd17e', '#6fb661', 3);
}

function flower(g, x, y, s, i) {
  const col = ['#ffb3c7', '#ffffff', '#ffe27a', '#c9b8ff'][i % 4];
  g.lineWidth = Math.max(0.8, s * 0.6); g.strokeStyle = C.LINE; g.fillStyle = col;
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4; ell(g, x + Math.cos(a) * 1.1 * s, y + Math.sin(a) * 1.1 * s, 0.9 * s, 0.9 * s); g.fill(); g.stroke(); }
  g.fillStyle = '#ffcf5a'; ell(g, x, y, 0.7 * s, 0.7 * s); g.fill();
}

// 草地の上の飾り：y は地平線からの割合（奥ほど密に）
function decorY(L, i) { return L.groundTop + 3 * L.s + Math.pow(rnd(i), 1.35) * (L.H - L.groundTop); }

export function drawLand(g, L, cam, t) {
  const { W, H, s, groundTop } = L;
  hills(g, L, cam, 0.15, groundTop - H * 0.06, H * 0.035, W * 0.2, '#c9eab8', '#b5dea3', 1);
  farTrees(g, L, cam, groundTop - H * 0.06, H * 0.035, W * 0.2, 1);
  hills(g, L, cam, 0.4, groundTop - H * 0.02, H * 0.02, W * 0.13, '#acdf98', '#97d184', 4);
  // 草地（奥はかすんで明るく）
  const gr = g.createLinearGradient(0, groundTop, 0, H); gr.addColorStop(0, '#c8ecb1'); gr.addColorStop(1, '#a6db8b');
  g.fillStyle = gr; g.fillRect(0, groundTop, W, H - groundTop);
  g.strokeStyle = C.LINE; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, groundTop); g.lineTo(W, groundTop); g.stroke();
  g.fillStyle = 'rgba(110,180,90,0.10)';   // 草のこいところ
  for (let i = 0; i < 26; i++) {
    const p = projectY(L, cam, rnd(i + 100) * 1.3 - 0.15, decorY(L, i + 150));
    if (p.x > -60 * s && p.x < W + 60 * s) { ell(g, p.x, p.y, 26 * s * p.k, 5 * s * p.k); g.fill(); }
  }
  [0.04, 0.17, 0.36, 0.55, 0.7, 0.86, 0.97].forEach((x, i) => {   // 奥にならぶ木
    const p = projectY(L, cam, x, groundTop + 2 * s), k = s * p.k * (0.9 + rnd(i + 900) * 0.5);
    if (p.x > -30 * k && p.x < W + 30 * k) tree(g, p.x, p.y, k);
  });
  g.strokeStyle = '#86c46f'; g.lineCap = 'round';
  for (let i = 0; i < 320; i++) {
    const p = projectY(L, cam, rnd(i + 200) * 1.3 - 0.15, decorY(L, i + 300)), k = s * p.k;
    if (p.x < -10 || p.x > W + 10) continue;
    g.lineWidth = Math.max(1, 1.1 * k);
    g.beginPath(); g.moveTo(p.x - 1.2 * k, p.y - 1.5 * k); g.lineTo(p.x, p.y); g.lineTo(p.x + 1.2 * k, p.y - 1.8 * k); g.stroke();
  }
  for (let i = 0; i < 150; i++) {
    const p = projectY(L, cam, rnd(i + 500) * 1.3 - 0.15, decorY(L, i + 600));
    if (p.x > -10 && p.x < W + 10) flower(g, p.x, p.y, s * p.k * 0.9, i);
  }
}
