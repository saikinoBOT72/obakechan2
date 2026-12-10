// 場面：原っぱ・おちば・おばけちゃん・演出・ふきだし。動きとカメラの状態もここで持つ。
// 座標：ワールドは画面の3倍の幅。sc.x はワールドの割合（0〜1）、sc.cam は画面左はしのワールド位置（px）。
import { drawObake } from './obake_body.js';
import { drawWorld } from './world.js';
import { drawEmote } from './bubble.js';
import { drawOnigiri, drawBall, drawLeaf } from './props.js';
import { createFx, emit, updateFx, drawFx } from './effects.js';
import { REACT } from './reactions.js';
import { ell } from './style.js';
import { isSad } from '../core/state.js';
import { skyOf } from '../core/time.js';

const TINT = { evening: 'rgba(255,140,80,0.08)', night: 'rgba(18,20,60,0.38)' };

export function layout(W, H) {
  const s = Math.max(2.2, Math.min(W / 92, H / 72)), hz = Math.round(H * 0.46);
  return { s, hz, groundTop: hz + 6 * s, baseY: Math.round(H * 0.74), worldW: Math.max(W * 3, 900) };
}
export function obakePos(sc, W, H) {
  const L = layout(W, H);
  return { x: sc.x * L.worldW - sc.cam, y: L.baseY - 14 * L.s, s: L.s };
}
export function dirtPos(d, W, H, sc) {
  const L = layout(W, H);
  return { x: d.x * L.worldW - sc.cam, y: L.groundTop + 6 * L.s + d.y * (H - L.groundTop - 10 * L.s) };
}

export function createScene() {
  return { t: 0, x: 0.5, tx: 0.5, face: 1, wander: 2, cam: null, hold: 0, anim: null, at: 0, dur: 0, ex: null, emote: null, fx: createFx(), zzz: 0, tear: 0 };
}
export function showEmote(sc, name, sec = 2.2) { if (name) sc.emote = { name, from: sc.t, until: sc.t + sec }; }
export function pan(sc, dx, W, H) { sc.cam = clampCam(sc.cam - dx, W, H); sc.hold = sc.t + 4; }   // 指でずらす（4秒はカメラが追わない）
function clampCam(c, W, H) { return Math.max(0, Math.min(layout(W, H).worldW - W, c)); }

// おせわの結果に合わせて反応する。spots：きれいにした場所（画面px）
export function react(sc, r, W, H, spots) {
  const R = REACT[r]; if (!R) return;
  sc.hold = 0;   // おせわしたらカメラはおばけちゃんへ戻る
  const p = obakePos(sc, W, H), s = p.s, head = p.y - 12 * s;
  const burst = (type, n, x, y) => { for (let i = 0; i < n; i++) emit(sc.fx, type, x + (Math.random() - 0.5) * 8 * s, y, { vy: -30 - Math.random() * 30 }); };
  if (R.anim) { sc.anim = R.anim; sc.at = 0; sc.dur = R.dur; }
  sc.ex = R.expr ? { e: R.expr, until: sc.t + (R.dur || 1) } : null;
  showEmote(sc, R.emote);
  if (R.fx === 'heart') burst('heart', 2, p.x, head);
  if (R.fx === 'zzz') burst('zzz', 2, p.x, head);
  if (R.fx === 'spots') (spots || []).forEach((q) => burst('sparkle', 4, q.x, q.y));
  if (r === 'play') burst('note', 2, p.x, head);
}

export function updateScene(sc, dt, state, W, H) {
  const L = layout(W, H);
  sc.t += dt; updateFx(sc.fx, dt);
  if (sc.cam == null) sc.cam = clampCam(sc.x * L.worldW - W / 2, W, H);
  if (sc.anim && (sc.at += dt) >= sc.dur) sc.anim = null;
  if (sc.emote && sc.t > sc.emote.until) sc.emote = null;
  if (sc.t > sc.hold) sc.cam += (clampCam(sc.x * L.worldW - W / 2, W, H) - sc.cam) * Math.min(1, dt * 2);   // おばけちゃんを追う
  const p = obakePos(sc, W, H), s = p.s;
  if (state.sleeping) {
    if ((sc.zzz -= dt) <= 0) { sc.zzz = 1.6; emit(sc.fx, 'zzz', p.x + 8 * s * sc.face, p.y - 10 * s, { vx: 8 * sc.face, vy: -16, life: 2.4, size: 0.7 + Math.random() * 0.4 }); }
    return;
  }
  if (sc.anim === 'eat' && Math.random() < dt * 5) emit(sc.fx, 'crumb', p.x + sc.face * 11 * s, p.y, { vy: -20, size: 0.5 });
  if (!sc.anim) {
    if ((sc.wander -= dt) <= 0) { sc.wander = 4 + Math.random() * 6; sc.tx = Math.max(0.08, Math.min(0.92, sc.x + (Math.random() - 0.5) * 0.5)); }
    const d = sc.tx - sc.x;
    if (Math.abs(d) > 0.002) { sc.x += Math.sign(d) * Math.min(Math.abs(d), 0.022 * dt); sc.face = Math.sign(d); }
  }
  if (isSad(state) && (sc.tear -= dt) <= 0) { sc.tear = 3.5; emit(sc.fx, 'drop', p.x + sc.face * 7 * s, p.y - 3 * s, { vx: sc.face * 10, vy: -10, life: 1, size: 0.6 }); }
}

function pose(sc, state, s) {
  const k = sc.anim ? sc.at / sc.dur : 0;
  let lift = Math.sin(sc.t * 2.2) * 1.2 * s + 1.5 * s, sx = 1, sy = 1, dx = 0, expr = 'normal';
  if (state.sleeping) return { lift: Math.sin(sc.t * 1.2) * 0.4 * s - 1.5 * s, sx: 1.05, sy: 0.95, dx, expr: 'sleep', k };
  if (isSad(state)) { expr = 'squeeze'; lift *= 0.4; }
  if (sc.anim === 'eat') { expr = Math.floor(sc.at * 6) % 2 ? 'happy' : 'normal'; const q = Math.sin(sc.at * 18) * 0.04; sx = 1 + q; sy = 1 - q; }
  if (sc.anim === 'play') { lift += Math.abs(Math.sin(k * Math.PI * 3)) * 10 * s; expr = 'happy'; }
  if (sc.anim === 'pet' || sc.anim === 'happy') { expr = 'happy'; const q = Math.sin(sc.at * 20) * 0.05 * (1 - k); sx = 1 + q; sy = 1 - q; }
  if (sc.anim === 'shake') dx = Math.sin(sc.at * 38) * 1.4 * s * (1 - k);
  if (sc.ex && sc.t < sc.ex.until) expr = sc.ex.e;
  return { lift, sx, sy, dx, expr, k };
}

export function drawScene(g, W, H, state, sc, now) {
  const L = layout(W, H), { s } = L, p = obakePos(sc, W, H), sky = skyOf(now);
  drawWorld(g, W, H, L, sc.cam, sky, sc.t);
  const leaves = state.dirt.map((d, i) => ({ ...dirtPos(d, W, H, sc), rot: (d.x * 37 + d.y * 11) % 6.28, i }));
  const back = leaves.filter((q) => q.y < L.baseY), front = leaves.filter((q) => q.y >= L.baseY);
  back.forEach((q) => drawLeaf(g, q.x, q.y, s * 0.9, q.rot));
  const { lift, sx, sy, dx, expr, k } = pose(sc, state, s), ox = p.x + dx;
  g.fillStyle = 'rgba(43,34,53,0.15)'; ell(g, p.x, L.baseY + s * 1.5, 10 * s * Math.max(0.5, 1 - lift / (30 * s)), 2 * s); g.fill();
  g.save(); g.translate(ox, p.y - lift + 13.6 * s); g.scale(sx, sy);
  drawObake(g, 0, -13.6 * s, s, sc.face, expr); g.restore();
  if (sc.anim === 'eat') drawOnigiri(g, ox + sc.face * 13 * s, p.y - lift + 2 * s, s * 0.55 * (1 - k * 0.85));
  if (sc.anim === 'play') drawBall(g, ox + sc.face * 21 * s, L.baseY - 4 * s - Math.abs(Math.sin(k * Math.PI * 3 + 1)) * 14 * s, s * 0.6, k * 12);
  front.forEach((q) => drawLeaf(g, q.x, q.y, s * 0.9, q.rot));
  if (TINT[sky]) { g.fillStyle = TINT[sky]; g.fillRect(0, 0, W, H); }
  drawFx(g, sc.fx, s);
  if (sc.emote && ox > 0 && ox < W) drawEmote(g, sc.emote.name, ox, p.y - lift - 13 * s, s, sc.t - sc.emote.from, W);
}

// タッチした所：{dirt: 番号} / 'obake' / null
export function hitScene(sc, state, x, y, W, H) {
  const { s } = layout(W, H);
  for (let i = state.dirt.length - 1; i >= 0; i--) {
    const q = dirtPos(state.dirt[i], W, H, sc);
    if (Math.hypot(x - q.x, y - q.y) < Math.max(22, 6 * s)) return { dirt: i };
  }
  const p = obakePos(sc, W, H);
  return Math.abs(x - p.x) < 12 * s && Math.abs(y - p.y) < 15 * s ? 'obake' : null;
}
