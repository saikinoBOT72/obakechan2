// まわりの生きもの・できごと：ちょうちょ（昼）・ほたる（夜）・流れ星（夜）。
// 生きものの位置は x（ワールドの割合）・y（奥行き 0〜1）・h（地面からの高さ。s 単位）。
// 描くときは proj(x, y) → { x, y, k }（画面の位置と遠近の大きさ）を使う。
import { C, ell } from './style.js';

export const WING = ['#ffd1dc', '#fff3a0', '#cfe8ff', '#e2d4ff'];
export const flap = (b, t) => 0.5 + 0.5 * Math.abs(Math.sin(t * 11 + b.ph));          // はばたき（0.5〜1）
export const fireGlow = (b, t) => Math.max(b.flash || 0, 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 + b.ph)));  // ほたるの光り方（0.35〜1。さわると 2 まで光って、もどる）
// 画面での位置と大きさ。proj(x, d) → { x, y, k }
export function bugScreen(b, proj, s, t) {
  const p = proj(b.x, b.y), k = p.k * s;
  return { x: p.x, y: p.y - (b.h + Math.sin(t * 2.3 + b.ph) * 1.5) * k, k, gy: p.y };
}

export function createAmbient() { return { bugs: [], shoot: null, shootWait: 15 + Math.random() * 30 }; }

function spawn(kind, i) {
  const h = 6 + Math.random() * 8;
  return { kind, x: Math.random(), y: Math.random(), h, h0: h, flee: 0, flash: 0, ang: Math.random() * 6.28,
    ph: Math.random() * 6.28, ci: i % WING.length, col: WING[i % WING.length], life: 0 };
}

export function updateAmbient(a, dt, sky, t) {
  const kind = sky === 'night' ? 'fly' : 'bf', want = kind === 'fly' ? 12 : 6;
  a.bugs = a.bugs.filter((b) => b.kind === kind || (b.life -= dt * 2) > 0);   // 時間帯がかわったら消えていく
  let n = a.bugs.filter((b) => b.kind === kind).length;
  while (n < want) { const b = spawn(kind, a.bugs.length); b.life = 0; a.bugs.push(b); n++; }
  for (const b of a.bugs) {
    if (b.kind === kind) b.life = Math.min(1, b.life + dt);
    const sp = (b.kind === 'bf' ? 1 : 0.35) * (b.flee > 0 ? 3.5 : 1);
    if (b.flee > 0) { b.flee -= dt; b.h += 24 * dt; } else if (b.h > b.h0) b.h = Math.max(b.h0, b.h - 3 * dt);   // 逃げたら、ゆっくり下りてくる
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 1.1);
    b.ang += (Math.sin(t * 0.7 + b.ph) * 1.6 + Math.sin(t * 1.9 + b.ph * 2)) * dt;
    b.x += Math.cos(b.ang) * 0.012 * sp * dt; b.y += Math.sin(b.ang) * 0.06 * sp * dt;
    if (b.x < 0.02 || b.x > 0.98) { b.ang = Math.PI - b.ang; b.x = Math.max(0.02, Math.min(0.98, b.x)); }
    if (b.y < 0 || b.y > 1) { b.ang = -b.ang; b.y = Math.max(0, Math.min(1, b.y)); }
  }
  if (sky === 'night' && !a.shoot && (a.shootWait -= dt) <= 0) {
    a.shoot = { x: 0.2 + Math.random() * 0.7, y: 0.05 + Math.random() * 0.35, age: 0 };
    a.shootWait = 25 + Math.random() * 50;
  }
  if (a.shoot && (a.shoot.age += dt) > 1) a.shoot = null;
}

// さわると：ちょうちょは高く逃げる、ほたるはぱっと光る
export function touchBug(b) { if (b.kind === 'bf') b.flee = 1.2; else b.flash = 2; }

// ちょうちょを追いかけたいときの、近くの1匹
export function nearButterfly(a, x) {
  let best = null, d = 0.12;
  for (const b of a.bugs) if (b.kind === 'bf' && b.life > 0.9 && Math.abs(b.x - x) < d) { d = Math.abs(b.x - x); best = b; }
  return best;
}

export function drawButterfly(g, b, x, y, s, f) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.lineWidth = 0.35; g.strokeStyle = C.LINE; g.fillStyle = b.col;
  ell(g, -1.3 * f, -0.6, 1.4 * f, 1.2); g.fill(); g.stroke();
  ell(g, 1.3 * f, -0.6, 1.4 * f, 1.2); g.fill(); g.stroke();
  ell(g, -0.9 * f, 0.7, 0.9 * f, 0.8); g.fill(); g.stroke();
  ell(g, 0.9 * f, 0.7, 0.9 * f, 0.8); g.fill(); g.stroke();
  g.fillStyle = C.LINE; ell(g, 0, 0, 0.25, 1.1); g.fill();
  g.restore();
}

function firefly(g, b, x, y, s, t) {
  const glow = fireGlow(b, t);
  const r = 7 * s * Math.max(1, glow * 0.75), gr = g.createRadialGradient(x, y, 0, x, y, r);   // 光ったときは輪も大きく
  gr.addColorStop(0, `rgba(240,255,150,${Math.min(1, 0.7 * glow)})`); gr.addColorStop(1, 'rgba(240,255,150,0)');
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.fillStyle = `rgba(255,255,210,${Math.min(1, 0.4 + 0.6 * glow)})`; ell(g, x, y, 0.8 * s, 0.8 * s); g.fill();
}

// depth より奥（front=false）か手前（front=true）の生きものだけ描く
export function drawBugs(g, a, proj, s, t, depth, front, W) {
  const prev = g.globalCompositeOperation;
  for (const b of a.bugs) {
    if ((b.y >= depth) !== front) continue;
    const q = bugScreen(b, proj, s, t);
    if (q.x < -20 || q.x > W + 20) continue;
    g.globalAlpha = Math.min(1, b.life);
    if (b.kind === 'bf') drawButterfly(g, b, q.x, q.y, q.k * 1.7, flap(b, t));
    else { g.globalCompositeOperation = 'lighter'; firefly(g, b, q.x, q.y, q.k, t); g.globalCompositeOperation = prev; }
  }
  g.globalAlpha = 1;
}

// 流れ星（空の上。画面に固定）
export function drawShootingStar(g, a, W, hz) {
  const sh = a.shoot; if (!sh) return;
  const k = sh.age, x = W * sh.x - k * W * 0.25, y = hz * sh.y + k * hz * 0.25, alpha = Math.sin(k * Math.PI);
  const gr = g.createLinearGradient(x, y, x + W * 0.12, y - hz * 0.12);
  gr.addColorStop(0, `rgba(255,250,210,${alpha})`); gr.addColorStop(1, 'rgba(255,250,210,0)');
  g.strokeStyle = gr; g.lineWidth = 2.2; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + W * 0.12, y - hz * 0.12); g.stroke();
}
