// 場面の「動き」：カメラ・おばけちゃんの位置と気分・反応・演出・タッチ判定。絵は描かない。
// 描き方は draw2d.js（2D）と src/gl/（WebGL）。座標は view.js（遠近法）。気ままな動きは behavior.js、生きものは ambient.js。
import { createFx, emit, updateFx } from './effects.js';
import { createAmbient, updateAmbient, nearButterfly, bugScreen, touchBug } from './ambient.js';
import { createMind, updateMind, isBlinking, goTo } from './behavior.js';
import { markerPos } from './markers.js';
import { REACT, WANT, wantEmote } from './reactions.js';
import { PROP_S } from './props.js';
import { layout, project, unproject, clampCam } from './view.js';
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
    fx: createFx(), amb: createAmbient(), m: createMind(), zzz: 0, tear: 0, want: WANT.first, seen: new WeakSet(), falls: new WeakMap(), ready: false };
}
export function showEmote(sc, name, sec = 2.2) { if (name) sc.emote = { name, from: sc.t, until: sc.t + sec }; }
// 指でずらす（4秒はカメラが追わない）
export function pan(sc, dx, W, H) { sc.cam = clampCam(layout(W, H), sc.cam - dx); sc.hold = sc.t + 4; sc.panAt = sc.t; }

// タップした草地へおばけちゃんを呼ぶ／目印をタップしたらカメラを戻す
export function callTo(sc, x, d) { goTo(sc, Math.max(0.03, Math.min(0.97, x)), d); sc.tap = { x, d, t: sc.t }; sc.hold = 0; }
export function lookAtObake(sc) { sc.hold = 0; }
// 生きものをさわる。起きていれば、おばけちゃんもそっちを見る
export function touch(sc, b, awake) { touchBug(b); if (awake && Math.abs(b.x - sc.x) > 0.004) sc.face = Math.sign(b.x - sc.x); }

// おせわの結果に合わせて反応する。spots：きれいにした場所（画面px）
export function react(sc, r, W, H, spots) {
  const R = REACT[r]; if (!R) return;
  sc.hold = 0; sc.want = Math.max(sc.want, WANT.quiet);   // おせわしたらカメラはおばけちゃんへ戻る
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
  if (!sc.anim && !sc.emote && (sc.want -= dt) <= 0) {   // してほしいことを、ときどきふきだしで
    const [a, b] = WANT.every; sc.want = a + Math.random() * (b - a); showEmote(sc, wantEmote(state), 2.4);
  }
  if (sc.anim === 'eat' && Math.random() < dt * 5) emit(sc.fx, 'crumb', p.x + sc.face * 11 * s, p.y, { vy: -20, size: 0.4 });
  if (isSad(state) && (sc.tear -= dt) <= 0) { sc.tear = 3.5; emit(sc.fx, 'drop', p.x + sc.face * 7 * s, p.y - 3 * s, { vx: sc.face * 10, vy: -10, life: 1, size: 0.45 }); }
}

export function pose(sc, state, s) {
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
// （1フレームに1回よぶ。q.feet：足もとの高さ。おばけちゃんより奥か手前かに使う）
export function leaves(sc, state, W, H) {
  const out = state.dirt.map((d) => {
    if (!sc.seen.has(d)) { sc.seen.add(d); if (sc.ready) sc.falls.set(d, sc.t); }
    const q = dirtPos(d, W, H, sc), f = sc.falls.get(d), a = f == null ? 1 : Math.min(1, (sc.t - f) / 2.2);
    return { ...q, rot: (d.x * 37 + d.y * 11) % 6.28 + (1 - a) * Math.sin(sc.t * 5) * 1.2,
      y: q.y - (1 - a) * 60 * q.s, x: q.x + (1 - a) * Math.sin(sc.t * 3) * 6 * q.s, feet: q.y };
  });
  sc.ready = true;
  return out;
}

// おばけちゃんの描き方の材料：影・体（ox, 足もとの支点 py, 回転・伸び縮み）・持ち物。2D と WebGL で共通
export function obakeLook(sc, state, p) {
  const s = p.s, q = pose(sc, state, s), ox = p.x + q.dx, py = p.y - q.lift + 13.6 * s, props = [];
  if (sc.anim === 'eat') props.push({ kind: 'onigiri', x: ox + sc.face * 14 * s, y: p.y - q.lift + 2 * s, s: s * PROP_S.onigiri * (1 - q.k * 0.85), rot: 0 });
  if (sc.anim === 'play') props.push({ kind: 'ball', x: ox + sc.face * 21 * s, y: p.feet - 4 * s - Math.abs(Math.sin(q.k * Math.PI * 3 + 1)) * 14 * s, s: s * PROP_S.ball, rot: q.k * 12 });
  return {
    shadow: { x: p.x, y: p.feet + s * 1.5, rx: 10 * s * Math.max(0.5, 1 - q.lift / (30 * s)), ry: 2 * s },
    ox, py, rot: q.rot, sx: q.sx, sy: q.sy, s, face: sc.face, expr: q.expr,
    anim: { t: sc.t, sway: 1 + 2 * Math.min(1, sc.m.vx / 1.5) }, props, top: p.y - q.lift - 13 * s,
  };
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
  const L = layout(W, H), proj = (u, d) => project(L, sc.cam, u, d);
  for (const b of sc.amb.bugs) {   // ちょうちょ・ほたる
    const q = bugScreen(b, proj, L.s, sc.t);
    if (b.life > 0.5 && Math.hypot(x - q.x, y - q.y) < Math.max(20, 5 * q.k)) return { bug: b };
  }
  return y > L.groundTop ? { ground: unproject(L, sc.cam, x, y) } : null;
}
