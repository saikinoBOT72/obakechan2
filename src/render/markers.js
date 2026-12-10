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

function offscreen(g, L, sc, p) {
  const m = markerPos(L, p); if (!m) return;
  const r = 15, bob = Math.sin(sc.t * 3) * 2, x = m.x + (m.left ? -bob : bob), dir = m.left ? -1 : 1;
  g.lineWidth = 2.5; g.strokeStyle = C.LINE; g.lineJoin = 'round'; g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(x + dir * (r + 7), m.y); g.lineTo(x + dir * (r - 3), m.y - 7); g.lineTo(x + dir * (r - 3), m.y + 7); g.closePath(); g.fill(); g.stroke();
  ell(g, x, m.y, r, r); g.fill(); g.stroke();
  g.save(); ell(g, x, m.y, r - 1.5, r - 1.5); g.clip();
  drawObake(g, x - dir, m.y + 3, 0.85, m.left ? -1 : 1, 'normal'); g.restore();
}

function posBar(g, L, sc, p) {
  const vis = Math.max(0, Math.min(1, 1 - (sc.t - sc.panAt - 1.2) / 0.6));
  if (vis <= 0) return;
  const { W, H, worldW } = L, bw = Math.min(W * 0.42, 170), bx = (W - bw) / 2, by = H - 12, half = W / 2 / 1.15;
  g.globalAlpha = vis;
  rrect(g, bx, by - 3, bw, 6, 3); g.fillStyle = 'rgba(43,34,53,0.35)'; g.fill();
  const a = (sc.cam - half) / worldW, b = (sc.cam + half) / worldW;
  rrect(g, bx + bw * a, by - 3, bw * (b - a), 6, 3); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
  ell(g, bx + bw * sc.x, by, 4, 4); g.fillStyle = C.RED; g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.LINE; g.stroke();
  g.globalAlpha = 1;
}

function tapRing(g, L, sc) {
  if (!sc.tap) return;
  const a = (sc.t - sc.tap.t) / 0.7; if (a >= 1) { sc.tap = null; return; }
  const q = project(L, sc.cam, sc.tap.x, sc.tap.d), s = L.s * q.k;
  g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - a)})`; g.lineWidth = 2;
  ell(g, q.x, q.y, (2 + a * 8) * s, (0.8 + a * 3) * s); g.stroke();
}

export function drawMarkers(g, L, sc, p) {
  tapRing(g, L, sc);
  offscreen(g, L, sc, p);
  posBar(g, L, sc, p);
}
