// 原っぱの地面：遠くの丘（小さな木つき）・近くの丘・草地・奥の木・草と花。空は sky.js。
// 草地の上のものは view.js の遠近法で置く（奥ほど小さく、間がつまる）。
// 置き場所の一覧（landItems）と1つずつの描き方（drawItem）は、2D でも WebGL の帯（gl/tiles.js）でも使う。
import { C, ell, solid } from './style.js';
import { blob, rnd } from './sky.js';
import { projectY } from './view.js';

function hillY(w, h) { return h.y0 - h.amp * (0.6 * Math.sin(w / h.wl + h.seed) + 0.4 * Math.sin(w / (h.wl * 0.43) + h.seed * 3)); }

// 丘の2枚。par：カメラに対して動く割合（遠いほど小さい）。w = 画面の x + cam × par
export function hillLayers(L) {
  const { W, H, groundTop } = L;
  return [
    { par: 0.15, y0: groundTop - H * 0.06, amp: H * 0.035, wl: W * 0.2, fill: '#c9eab8', shade: '#b5dea3', seed: 1, trees: true },
    { par: 0.4, y0: groundTop - H * 0.02, amp: H * 0.02, wl: W * 0.13, fill: '#acdf98', shade: '#97d184', seed: 4 },
  ];
}
// いちばん高い所（帯の上のはし）
export function hillTop(L, h) { return h.y0 - h.amp - (h.trees ? 5 * L.s : 2); }

// w0〜w1 の丘を、x = w の位置に描く（呼ぶ側でずらす）。bottom：下のはし
export function drawHillSpan(g, L, h, w0, w1, bottom) {
  solid(g, () => {
    g.beginPath(); g.moveTo(w0 - 20, bottom + 20);
    for (let w = Math.floor((w0 - 20) / 8) * 8; w <= w1 + 28; w += 8) g.lineTo(w, hillY(w, h));
    g.lineTo(w1 + 28, bottom + 20); g.closePath();
  }, h.fill, h.shade, 3, 1.2);
  if (!h.trees) return;
  const s = L.s, gap = L.W * 0.09;   // 遠くの丘の上の小さな木
  for (let i = Math.floor((w0 - 20) / gap) - 1; i * gap < w1 + 20; i++) {
    if (rnd(i + 700) < 0.45) continue;
    const w = i * gap + rnd(i + 800) * gap * 0.6, y = hillY(w, h) + s;
    blob(g, [[w, y - 2.2 * s, 2.2 * s], [w + 1.6 * s, y - 1.2 * s, 1.5 * s]], '#a3d391', '#8cc47c', 0.8, 0.6);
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

// 草地の上の物の一覧（描く順）。u：ワールドの横位置（px）、y：画面の高さ、r：はみ出す大きさ（s 単位）、z：大きさの倍率
let cache = null;
export function landItems(L) {
  if (cache && cache.W === L.W && cache.H === L.H) return cache.items;
  const items = [], at = (kind, f, y, i, r, z = 1) => items.push({ kind, u: f * L.worldW, y, i, r, z });
  for (let i = 0; i < 26; i++) at('patch', rnd(i + 100) * 1.3 - 0.15, decorY(L, i + 150), i, 27);
  [0.04, 0.17, 0.36, 0.55, 0.7, 0.86, 0.97].forEach((f, i) => at('tree', f, L.groundTop + 2 * L.s, i, 30, 0.9 + rnd(i + 900) * 0.5));
  for (let i = 0; i < 320; i++) at('tuft', rnd(i + 200) * 1.3 - 0.15, decorY(L, i + 300), i, 3);
  for (let i = 0; i < 150; i++) at('flower', rnd(i + 500) * 1.3 - 0.15, decorY(L, i + 600), i, 3);
  cache = { W: L.W, H: L.H, items };
  return items;
}

// 1つ描く。(x, y)：置く所、k：遠近の大きさ
export function drawItem(g, L, it, x, y, k) {
  const s = L.s * k;
  if (it.kind === 'patch') { g.fillStyle = 'rgba(110,180,90,0.10)'; ell(g, x, y, 26 * s, 5 * s); g.fill(); }
  else if (it.kind === 'tree') tree(g, x, y, s * it.z);
  else if (it.kind === 'tuft') {
    g.strokeStyle = '#86c46f'; g.lineCap = 'round'; g.lineWidth = Math.max(1, 1.1 * s);
    g.beginPath(); g.moveTo(x - 1.2 * s, y - 1.5 * s); g.lineTo(x, y); g.lineTo(x + 1.2 * s, y - 1.8 * s); g.stroke();
  } else flower(g, x, y, s * 0.9, it.i);
}

export const GROUND = ['#c8ecb1', '#a6db8b'];   // 草地のグラデーション（奥 → 手前）
export const HORIZON_W = 2.4;                    // 地平線の太さ

export function drawLand(g, L, cam) {
  const { W, H, s, groundTop } = L;
  for (const h of hillLayers(L)) {
    const off = cam * h.par;
    g.save(); g.translate(-off, 0); drawHillSpan(g, L, h, off - 10, off + W + 16, H + 10); g.restore();
  }
  const gr = g.createLinearGradient(0, groundTop, 0, H); gr.addColorStop(0, GROUND[0]); gr.addColorStop(1, GROUND[1]);
  g.fillStyle = gr; g.fillRect(0, groundTop, W, H - groundTop);
  g.strokeStyle = C.LINE; g.lineWidth = HORIZON_W; g.beginPath(); g.moveTo(0, groundTop); g.lineTo(W, groundTop); g.stroke();
  for (const it of landItems(L)) {
    const p = projectY(L, cam, it.u / L.worldW, it.y), m = it.r * s * p.k * it.z;
    if (p.x > -m && p.x < W + m) drawItem(g, L, it, p.x, p.y, p.k);
  }
}
