// 場面：空・原っぱ・おちば・生きもの・おばけちゃん・演出・ふきだし・目印。カメラと反応の状態もここで持つ。
// 座標は view.js（遠近法）。気ままな動きは behavior.js、生きものは ambient.js。
import { drawObake } from './obake_body.js';
import { drawSky, drawNightLights, tint, glow } from './sky.js';
import { drawLand } from './world.js';
import { drawEmote } from './bubble.js';
import { drawOnigiri, drawBall, drawLeaf } from './props.js';
import { createFx, emit, updateFx, drawFx } from './effects.js';
import { createAmbient, updateAmbient, nearButterfly, drawBugs, drawShootingStar } from './ambient.js';
import { createMind, updateMind, isBlinking, goTo } from './behavior.js';
import { drawMarkers, markerPos } from './markers.js';
import { REACT } from './reactions.js';
import { layout, project, unproject, clampCam } from './view.js';
import { ell } from './style.js';
import { isSad } from '../core/state.js';
import { skyOf } from '../core/time.js';

export { layout } from './view.js';

export function obakePos(sc, W, H) {
  const L = layout(W, H), p = project(L, sc.cam, sc.x, sc.y), s = L.s * p.k;
  return { x: p.x, y: p.y - 14 * s, feet: p.y, s };
}
export function dirtPos(d, W, H, sc) { const L = layout(W, H), p = project(L, sc.cam, d.x, d.y); return { x: p.x, y: p.y, s: L.s * p.k }; }

export function createScene() {
  return { t: 0, x: 0.5, y: 0.5, face: 1, cam: null, hold: 0, panAt: -9, anim: null, at: 0, dur: 0, ex: null, emote: null,
    fx: createFx(), amb: createAmbient(), m: createMind(), zzz: 0, tear: 0, seen: new WeakSet(), falls: new WeakMap(), ready: false };
}
export function showEmote(sc, name, sec = 2.2) { if (name) sc.emote = { name, from: sc.t, until: sc.t + sec }; }
// 指でずらす（4秒はカメラが追わない）
export function pan(sc, dx, W, H) { sc.cam = clampCam(layout(W, H), sc.cam - dx); sc.hold = sc.t + 4; sc.panAt = sc.t; }

// タップした草地へおばけちゃんを呼ぶ／目印をタップしたらカメラを戻す
export function callTo(sc, x, d) { goTo(sc, Math.max(0.03, Math.min(0.97, x)), d); sc.tap = { x, d, t: sc.t }; sc.hold = 0; }
export function lookAtObake(sc) { sc.hold = 0; }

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

export function updateScene(sc, dt, state, W, H, now) {
  const L = layout(W, H), sky = skyOf(now);
  sc.t += dt; updateFx(sc.fx, dt); updateAmbient(sc.amb, dt, sky, sc.t);
  if (sc.cam == null) sc.cam = clampCam(L, sc.x * L.worldW);
  if (sc.anim && (sc.at += dt) >= sc.dur) sc.anim = null;
  if (sc.emote && sc.t > sc.emote.until) sc.emote = null;
  if (sc.t > sc.hold) sc.cam += (clampCam(L, sc.x * L.worldW) - sc.cam) * Math.min(1, dt * 2);   // おばけちゃんを追う
  updateMind(sc, dt, state, sky === 'night' ? null : nearButterfly(sc.amb, sc.x));
  const p = obakePos(sc, W, H), s = p.s;
  if (state.sleeping) {
    if ((sc.zzz -= dt) <= 0) { sc.zzz = 1.8; emit(sc.fx, 'zzz', p.x + 6 * s * sc.face, p.y - 8 * s, { vx: 6 * sc.face, vy: -12, life: 2.4, size: 0.5 + Math.random() * 0.3 }); }
    return;
  }
  if (sc.anim === 'eat' && Math.random() < dt * 5) emit(sc.fx, 'crumb', p.x + sc.face * 11 * s, p.y, { vy: -20, size: 0.4 });
  if (isSad(state) && (sc.tear -= dt) <= 0) { sc.tear = 3.5; emit(sc.fx, 'drop', p.x + sc.face * 7 * s, p.y - 3 * s, { vx: sc.face * 10, vy: -10, life: 1, size: 0.45 }); }
}

function pose(sc, state, s) {
  const k = sc.anim ? sc.at / sc.dur : 0, m = sc.m;
  let lift = Math.sin(sc.t * 2.2) * 1.2 * s + 1.5 * s, sx = 1, sy = 1, dx = 0, rot = 0, expr = 'normal';
  if (state.sleeping) return { lift: Math.sin(sc.t * 1.2) * 0.4 * s - 1.5 * s, sx: 1.05, sy: 0.95, dx, rot, expr: 'sleep', k };
  if (isSad(state)) { expr = 'squeeze'; lift *= 0.4; }
  if (!sc.anim) {
    rot = 0.07 * Math.min(1, m.vx / 1.5) * sc.face;   // 進む向きに少し傾く
    if (m.mode === 'hop') { lift += Math.abs(Math.sin(m.k * Math.PI * 2)) * 6 * s; expr = 'happy'; }
    if (m.mode === 'rest') {   // ひと休み：低く、ゆっくり。つかれていればうとうと
      lift = Math.sin(sc.t * 1.1) * 0.5 * s - 0.5 * s; sx = 1.03; sy = 0.97;
      if (state.stats.energy < 40 && Math.sin(sc.t * 0.8) > 0) expr = 'sleep';
    }
    if ((m.mode === 'go' || m.mode === 'chase') && expr !== 'squeeze') expr = 'happy';
  }
  if (sc.anim === 'eat') { expr = Math.floor(sc.at * 6) % 2 ? 'happy' : 'normal'; const q = Math.sin(sc.at * 18) * 0.04; sx = 1 + q; sy = 1 - q; }
  if (sc.anim === 'play') { lift += Math.abs(Math.sin(k * Math.PI * 3)) * 10 * s; expr = 'happy'; }
  if (sc.anim === 'pet' || sc.anim === 'happy') { expr = 'happy'; const q = Math.sin(sc.at * 20) * 0.05 * (1 - k); sx = 1 + q; sy = 1 - q; }
  if (sc.anim === 'shake') dx = Math.sin(sc.at * 38) * 1.4 * s * (1 - k);
  if (sc.ex && sc.t < sc.ex.until) expr = sc.ex.e;
  if (expr === 'normal' && isBlinking(sc)) expr = 'sleep';
  return { lift, sx, sy, dx, rot, expr, k };
}

// おちば：新しく出たものは上からひらひら落ちてくる
function leaves(sc, state, W, H) {
  return state.dirt.map((d) => {
    if (!sc.seen.has(d)) { sc.seen.add(d); if (sc.ready) sc.falls.set(d, sc.t); }
    const q = dirtPos(d, W, H, sc), f = sc.falls.get(d), a = f == null ? 1 : Math.min(1, (sc.t - f) / 2.2);
    return { ...q, rot: (d.x * 37 + d.y * 11) % 6.28 + (1 - a) * Math.sin(sc.t * 5) * 1.2,
      y: q.y - (1 - a) * 60 * q.s, x: q.x + (1 - a) * Math.sin(sc.t * 3) * 6 * q.s };
  });
}

function drawObakeAt(g, sc, state, p) {
  const s = p.s, { lift, sx, sy, dx, rot, expr, k } = pose(sc, state, s), ox = p.x + dx;
  g.fillStyle = 'rgba(43,34,53,0.15)'; ell(g, p.x, p.feet + s * 1.5, 10 * s * Math.max(0.5, 1 - lift / (30 * s)), 2 * s); g.fill();
  g.save(); g.translate(ox, p.y - lift + 13.6 * s); g.rotate(rot); g.scale(sx, sy);
  drawObake(g, 0, -13.6 * s, s, sc.face, expr, { t: sc.t, sway: 1 + 2 * Math.min(1, sc.m.vx / 1.5) }); g.restore();
  if (sc.anim === 'eat') drawOnigiri(g, ox + sc.face * 13 * s, p.y - lift + 2 * s, s * 0.55 * (1 - k * 0.85));
  if (sc.anim === 'play') drawBall(g, ox + sc.face * 21 * s, p.feet - 4 * s - Math.abs(Math.sin(k * Math.PI * 3 + 1)) * 14 * s, s * 0.6, k * 12);
  return { ox, top: p.y - lift - 13 * s };
}

export function drawScene(g, W, H, state, sc, now) {
  const L = layout(W, H), p = obakePos(sc, W, H), sky = skyOf(now);
  const proj = (x, d) => project(L, sc.cam, x, d);
  drawSky(g, L, sc.cam, sky, sc.t);
  drawLand(g, L, sc.cam, sc.t);
  const lv = leaves(sc, state, W, H), night = sky === 'night'; sc.ready = true;
  lv.filter((q) => night || q.y < p.feet).forEach((q) => drawLeaf(g, q.x, q.y, q.s, q.rot));
  drawBugs(g, sc.amb, proj, L.s, sc.t, sc.y, false, W);
  let o;
  if (night) {   // 夜：まわりを暗くしてから、おばけちゃんは自分で光っているように明るく描く
    tint(g, W, H, sky); drawNightLights(g, L, sc.cam, sc.t); drawShootingStar(g, sc.amb, W, L.hz);
    glow(g, p.x, p.y - 2 * p.s, 26 * p.s);
    o = drawObakeAt(g, sc, state, p);
  } else {
    o = drawObakeAt(g, sc, state, p);
    lv.filter((q) => q.y >= p.feet).forEach((q) => drawLeaf(g, q.x, q.y, q.s, q.rot));
    tint(g, W, H, sky);
  }
  drawBugs(g, sc.amb, proj, L.s, sc.t, sc.y, true, W);
  drawFx(g, sc.fx, L.ui);
  if (sc.emote && o.ox > 0 && o.ox < W) drawEmote(g, sc.emote.name, o.ox, o.top, L.ui, sc.t - sc.emote.from, W);
  drawMarkers(g, L, sc, p);
}

// タッチした所：'marker'（画面外の目印）/ {dirt: 番号} / 'obake' / {ground: {x, d}} / null（空）
export function hitScene(sc, state, x, y, W, H) {
  const mk = markerPos(layout(W, H), obakePos(sc, W, H));
  if (mk && Math.hypot(x - mk.x, y - mk.y) < 30) return 'marker';
  for (let i = state.dirt.length - 1; i >= 0; i--) {
    const q = dirtPos(state.dirt[i], W, H, sc);
    if (Math.hypot(x - q.x, y - q.y) < Math.max(22, 6 * q.s)) return { dirt: i };
  }
  const p = obakePos(sc, W, H);   // 小さいので、指で当てやすいよう広めに
  if (Math.abs(x - p.x) < Math.max(26, 12 * p.s) && Math.abs(y - p.y) < Math.max(30, 15 * p.s)) return 'obake';
  const L = layout(W, H);
  return y > L.groundTop ? { ground: unproject(L, sc.cam, x, y) } : null;
}
