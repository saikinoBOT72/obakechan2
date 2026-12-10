// 画面の目印：画面の外にいるおばけちゃんの方向・原っぱの中の位置バー・タップした所の波紋
import { drawObake } from './obake_body.js';
import { C, ell, rrect } from './style.js';
import { project } from './view.js';

// 画面の外にいるときの目印の位置（いなければ null）
export function markerPos(L, p) {
  if (p.x > -4 * p.s && p.x < L.W + 4 * p.s) return null;
  const left = p.x < 0;
  return { x: left ? 22 : L.W - 22, y: Math.max(L.groundTop + 24, Math.min(L.H - 34, p.y)), left };
}

export const markerBob = (t) => Math.sin(t * 3) * 2;
function offscreen(g, L, sc, p) {
  const m = markerPos(L, p); if (!m) return;
  const bob = markerBob(sc.t);
  drawBadge(g, m.x + (m.left ? -bob : bob), m.y, m.left);
}
// 目印の丸（矢印つき・中に小さなおばけちゃん）
export function drawBadge(g, x, y, left) {
  const r = 15, dir = left ? -1 : 1, m = { y, left };
  g.lineWidth = 2.5; g.strokeStyle = C.LINE; g.lineJoin = 'round'; g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(x + dir * (r + 7), m.y); g.lineTo(x + dir * (r - 3), m.y - 7); g.lineTo(x + dir * (r - 3), m.y + 7); g.closePath(); g.fill(); g.stroke();
  ell(g, x, m.y, r, r); g.fill(); g.stroke();
  g.save(); ell(g, x, m.y, r - 1.5, r - 1.5); g.clip();
  drawObake(g, x - dir, m.y + 3, 0.85, m.left ? -1 : 1, 'normal'); g.restore();
}

// 位置バー：指でずらしたあと少しだけ出る。見えないときは null
export function posBarLook(L, sc) {
  const vis = Math.max(0, Math.min(1, 1 - (sc.t - sc.panAt - 1.2) / 0.6));
  if (vis <= 0) return null;
  const { W, H, worldW } = L, bw = Math.min(W * 0.42, 170), bx = (W - bw) / 2, by = H - 12, half = W / 2 / 1.15;
  return { vis, bx, by, bw, a: (sc.cam - half) / worldW, b: (sc.cam + half) / worldW, dot: bx + bw * sc.x };
}
function posBar(g, L, sc) {
  const v = posBarLook(L, sc); if (!v) return;
  g.globalAlpha = v.vis;
  rrect(g, v.bx, v.by - 3, v.bw, 6, 3); g.fillStyle = 'rgba(43,34,53,0.35)'; g.fill();
  rrect(g, v.bx + v.bw * v.a, v.by - 3, v.bw * (v.b - v.a), 6, 3); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
  ell(g, v.dot, v.by, 4, 4); g.fillStyle = C.RED; g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.LINE; g.stroke();
  g.globalAlpha = 1;
}

// タップした所の波紋。終わったら null
export function tapRingLook(L, sc) {
  if (!sc.tap) return null;
  const a = (sc.t - sc.tap.t) / 0.7; if (a >= 1) { sc.tap = null; return null; }
  const q = project(L, sc.cam, sc.tap.x, sc.tap.d), s = L.s * q.k;
  return { x: q.x, y: q.y, rx: (2 + a * 8) * s, ry: (0.8 + a * 3) * s, a: 0.9 * (1 - a) };
}
function tapRing(g, L, sc) {
  const v = tapRingLook(L, sc); if (!v) return;
  g.strokeStyle = `rgba(255,255,255,${v.a})`; g.lineWidth = 2;
  ell(g, v.x, v.y, v.rx, v.ry); g.stroke();
}

export function drawMarkers(g, L, sc, p) {
  tapRing(g, L, sc);
  offscreen(g, L, sc, p);
  posBar(g, L, sc);
}
