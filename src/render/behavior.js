// おばけちゃんの気ままな動き：歩く・立ち止まる・きょろきょろ・ぴょん・ひと休み・ちょうちょを追う・呼ばれた所へ行く。
// まばたきもここ。sc（場面）の x・y・face と sc.m（気分）を動かすだけで、絵は描かない。
import { isSad } from '../core/state.js';

const SPEED_X = 0.018, SPEED_Y = 0.07;   // ふつうに歩く速さ（ワールドの割合／秒）

export function createMind() {
  return { mode: 'idle', left: 2, tx: 0.5, ty: 0.5, speed: 1, k: 0, dur: 1, flipAt: 0, target: null, blinkAt: 2, blinkTill: 0, vx: 0 };
}

function setMode(m, mode, dur, extra) { Object.assign(m, { mode, left: dur, dur, k: 0, target: null }, extra); }

// 近くの新しい行き先
function nearTarget(sc) {
  return { tx: Math.max(0.05, Math.min(0.95, sc.x + (Math.random() - 0.5) * 0.35)), ty: Math.random() };
}

// 次に何をするか。気分（ステータス）で選び方が変わる
function pick(sc, state, butterfly) {
  const st = state.stats, sad = isSad(state), w = [
    ['walk', sad ? 3 : 4], ['idle', 2], ['look', 1.5],
    ['hop', sad ? 0 : st.mood / 50], ['rest', st.energy < 40 ? 4 : 0.6],
    ['chase', butterfly && !sad && st.energy > 30 ? 1.5 : 0],
  ];
  let r = Math.random() * w.reduce((a, b) => a + b[1], 0), mode = 'idle';
  for (const [k, v] of w) { if ((r -= v) < 0) { mode = k; break; } }
  const m = sc.m;
  if (mode === 'walk') setMode(m, 'walk', 12, { ...nearTarget(sc), speed: 0.6 + 0.4 * st.energy / 100 });
  else if (mode === 'idle') setMode(m, 'idle', 1.5 + Math.random() * 3);
  else if (mode === 'look') setMode(m, 'look', 1.8 + Math.random() * 1.2, { flipAt: 0.5 });
  else if (mode === 'hop') setMode(m, 'hop', 0.9);
  else if (mode === 'rest') setMode(m, 'rest', 5 + Math.random() * 6);
  else setMode(m, 'chase', 6, { target: butterfly, speed: 1.6 });
}

// (tx, ty) へ近づく。着いたら true
function moveTo(sc, tx, ty, speed, dt) {
  const dx = tx - sc.x, dy = ty - sc.y, sx = SPEED_X * speed * dt, sy = SPEED_Y * speed * dt;
  if (Math.abs(dx) > 0.002) { sc.x += Math.sign(dx) * Math.min(Math.abs(dx), sx); sc.face = Math.sign(dx); }
  if (Math.abs(dy) > 0.005) sc.y += Math.sign(dy) * Math.min(Math.abs(dy), sy);
  sc.m.vx = Math.abs(dx) > 0.002 || Math.abs(dy) > 0.005 ? speed : 0;
  return Math.abs(dx) <= 0.002 && Math.abs(dy) <= 0.005;
}

// 呼ばれた所（タップした草地）へ行く
export function goTo(sc, tx, ty) { setMode(sc.m, 'go', 20, { tx, ty, speed: 2.2 }); }

// butterfly：近くのちょうちょ（{x, y} ワールドの割合）か null
export function updateMind(sc, dt, state, butterfly) {
  const m = sc.m;
  if ((m.blinkAt -= dt) <= 0) {   // まばたき（ときどき2回つづけて）
    m.blinkTill = sc.t + 0.12;
    m.blinkAt = Math.random() < 0.2 ? 0.28 : 2 + Math.random() * 4;
  }
  m.vx = 0;
  if (state.sleeping || sc.anim) return;
  m.left -= dt; m.k = 1 - m.left / m.dur;
  if (m.mode === 'walk' || m.mode === 'go') {
    const arrived = moveTo(sc, m.tx, m.ty, m.speed, dt);
    if (arrived && m.mode === 'go') { setMode(m, 'hop', 0.9); return; }
    if (arrived) m.left = Math.min(m.left, 0);
  } else if (m.mode === 'chase' && m.target) {
    moveTo(sc, m.target.x, m.target.y, m.speed, dt);
  } else if (m.mode === 'look' && m.dur - m.left > m.flipAt) {
    sc.face = -sc.face; m.flipAt += 0.6 + Math.random() * 0.4;
  }
  if (m.left <= 0) pick(sc, state, butterfly);
}

export function isBlinking(sc) { return sc.t < sc.m.blinkTill; }
