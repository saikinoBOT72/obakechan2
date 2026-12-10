// 画面いっぱいの場面：へや・よごれ・おばけちゃん・演出・ふきだし。動きの状態もここで持つ。
import { drawObake } from './obake_body.js';
import { drawRoom } from './room.js';
import { drawBubble } from './bubble.js';
import { drawOnigiri, drawBall, drawDirt } from './props.js';
import { createFx, emit, updateFx, drawFx } from './effects.js';
import { ell } from './style.js';
import { isSad } from '../core/state.js';
import { skyOf } from '../core/time.js';

export function layout(W, H) {
  return { s: Math.max(2.5, Math.min(W / 78, H / 62)), floorY: Math.round(H * 0.78) };
}
export function obakePos(sc, W, H) {
  const { s, floorY } = layout(W, H);
  return { x: W * sc.x, y: floorY - 14 * s - 4, s };
}
export function dirtPos(d, W, H) {
  const { floorY } = layout(W, H);
  return { x: W * d.x, y: floorY + 12 + d.y * (H - floorY - 26) };
}

export function createScene() {
  return { t: 0, x: 0.5, tx: 0.5, face: 1, wander: 2, anim: null, at: 0, dur: 0, bubble: null, fx: createFx(), zzz: 0, tear: 0 };
}
export function say(sc, text, sec = 2.6) { if (text) sc.bubble = { text, until: sc.t + sec }; }
function play(sc, name, dur) { sc.anim = name; sc.at = 0; sc.dur = dur; }

// おせわの結果に合わせて動く。spots：きれいにした場所（ピクセル）
export function react(sc, r, W, H, spots) {
  const p = obakePos(sc, W, H), s = p.s, head = p.y - 12 * s;
  const burst = (type, n, x, y) => { for (let i = 0; i < n; i++) emit(sc.fx, type, x + (Math.random() - 0.5) * 8 * s, y, { vy: -30 - Math.random() * 30 }); };
  if (r === 'feed') play(sc, 'eat', 1.6);
  else if (r === 'play') { play(sc, 'play', 1.8); burst('note', 3, p.x, head); }
  else if (r === 'pet') { play(sc, 'pet', 0.8); burst('heart', 2, p.x, head); }
  else if (r === 'petMuch') play(sc, 'pet', 0.4);
  else if (r === 'clean') { (spots || []).forEach((q) => burst('sparkle', 4, q.x, q.y)); play(sc, 'happy', 1); }
  else if (r === 'wake' || r === 'wakeNight') burst('sparkle', 2, p.x, head);
}

export function updateScene(sc, dt, state, W, H) {
  sc.t += dt; updateFx(sc.fx, dt);
  if (sc.anim && (sc.at += dt) >= sc.dur) sc.anim = null;
  if (sc.bubble && sc.t > sc.bubble.until) sc.bubble = null;
  const p = obakePos(sc, W, H), s = p.s;
  if (state.sleeping) {
    if ((sc.zzz -= dt) <= 0) { sc.zzz = 1.6; emit(sc.fx, 'zzz', p.x + 8 * s * sc.face, p.y - 10 * s, { vx: 8 * sc.face, vy: -16, life: 2.4, size: 0.7 + Math.random() * 0.4 }); }
    return;
  }
  if (sc.anim === 'eat' && Math.random() < dt * 5) emit(sc.fx, 'crumb', p.x + sc.face * 11 * s, p.y, { vy: -20, size: 0.5 });
  if (!sc.anim) {
    if ((sc.wander -= dt) <= 0) { sc.wander = 3 + Math.random() * 5; sc.tx = 0.28 + Math.random() * 0.44; }
    const d = sc.tx - sc.x;
    if (Math.abs(d) > 0.005) { sc.x += Math.sign(d) * Math.min(Math.abs(d), 0.06 * dt); sc.face = Math.sign(d); }
  }
  if (isSad(state) && (sc.tear -= dt) <= 0) { sc.tear = 2.8; emit(sc.fx, 'drop', p.x + sc.face * 6.8 * s, p.y - 2 * s, { vx: 0, vy: 5, life: 1, size: 0.6 }); }
}

export function drawScene(g, W, H, state, sc, now) {
  const { s, floorY } = layout(W, H), p = obakePos(sc, W, H), k = sc.anim ? sc.at / sc.dur : 0;
  drawRoom(g, W, H, floorY, skyOf(now), s);
  state.dirt.forEach((d) => { const q = dirtPos(d, W, H); drawDirt(g, q.x, q.y, s * 0.9); });
  let lift, sx = 1, sy = 1, expr = 'normal';
  if (state.sleeping) { lift = Math.sin(sc.t * 1.2) * 0.4 * s - 1.5 * s; expr = 'sleep'; sx = 1.05; sy = 0.95; }
  else {
    lift = Math.sin(sc.t * 2.2) * 1.2 * s + 1.5 * s;
    if (isSad(state)) { expr = 'sad'; lift *= 0.4; }
    if (sc.anim === 'eat') { expr = Math.floor(sc.at * 6) % 2 ? 'happy' : 'normal'; const q = Math.sin(sc.at * 18) * 0.04; sx = 1 + q; sy = 1 - q; }
    if (sc.anim === 'play') { lift += Math.abs(Math.sin(k * Math.PI * 3)) * 10 * s; expr = 'happy'; }
    if (sc.anim === 'pet' || sc.anim === 'happy') { expr = 'happy'; const q = Math.sin(sc.at * 20) * 0.05 * (1 - k); sx = 1 + q; sy = 1 - q; }
  }
  // かげ（高いほど小さく）
  g.fillStyle = 'rgba(43,34,53,0.15)'; ell(g, p.x, floorY + s * 1.5, 10 * s * Math.max(0.5, 1 - lift / (30 * s)), 2 * s); g.fill();
  g.save(); g.translate(p.x, p.y - lift + 13.6 * s); g.scale(sx, sy);
  drawObake(g, 0, -13.6 * s, s, sc.face, expr); g.restore();
  if (sc.anim === 'eat') drawOnigiri(g, p.x + sc.face * 13 * s, p.y - lift + 2 * s, s * 0.55 * (1 - k * 0.85));
  if (sc.anim === 'play') drawBall(g, p.x + sc.face * 21 * s, floorY - 4 * s - Math.abs(Math.sin(k * Math.PI * 3 + 1)) * 14 * s, s * 0.6, k * 12);
  if (state.sleeping) { g.fillStyle = 'rgba(16,14,40,0.55)'; g.fillRect(0, 0, W, H); }
  drawFx(g, sc.fx, s);
  if (sc.bubble) drawBubble(g, sc.bubble.text, p.x, p.y - lift - 14 * s, W, s);
}

// タッチした所：{dirt: 番号} / 'obake' / null
export function hitScene(sc, state, x, y, W, H) {
  const { s } = layout(W, H);
  for (let i = state.dirt.length - 1; i >= 0; i--) {
    const q = dirtPos(state.dirt[i], W, H);
    if (Math.hypot(x - q.x, y - q.y) < Math.max(22, 6 * s)) return { dirt: i };
  }
  const p = obakePos(sc, W, H);
  return Math.abs(x - p.x) < 12 * s && Math.abs(y - p.y) < 15 * s ? 'obake' : null;
}
