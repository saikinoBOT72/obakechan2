// ちいさな演出：ハート・Zzz・音符・キラキラ・食べかす・なみだ（絵はアイコンと共通）
import { C, FONT, ell } from './style.js';
import { drawIcon } from './icons.js';

const GRAVITY = { crumb: 260, drop: 160 };

export function createFx() { return []; }

export function emit(fx, type, x, y, o = {}) {
  fx.push({
    type, x, y, age: 0,
    vx: o.vx ?? (Math.random() - 0.5) * 30, vy: o.vy ?? -40,
    life: o.life ?? 1.4, size: o.size ?? 1, rot: Math.random() * 6,
  });
}

export function updateFx(fx, dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const p = fx[i];
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (GRAVITY[p.type] || 0) * dt;
    if (p.age >= p.life) fx.splice(i, 1);
  }
}

function text(g, ch, size, fill) {
  g.font = `bold ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = size * 0.16; g.strokeStyle = C.LINE; g.strokeText(ch, 0, 0); g.fillStyle = fill; g.fillText(ch, 0, 0);
}

// 1つの形を (0,0) に描く。r：大きさ
export function fxShape(g, type, r) {
  g.lineWidth = Math.max(1.5, r * 0.45); g.strokeStyle = C.LINE; g.lineJoin = 'round';
  if (type === 'heart' || type === 'note' || type === 'sparkle') drawIcon(g, type, 0, 0, r * 5);
  else if (type === 'zzz') text(g, 'Z', r * 5, '#ffffff');
  else if (type === 'crumb') { ell(g, 0, 0, r * 0.9, r * 0.9); g.fillStyle = '#ffffff'; g.lineWidth = r * 0.3; g.fill(); g.stroke(); }
  else if (type === 'drop') {
    g.beginPath(); g.moveTo(0, -r * 1.6); g.quadraticCurveTo(r * 1.1, 0, 0, r * 0.9); g.quadraticCurveTo(-r * 1.1, 0, 0, -r * 1.6);
    g.fillStyle = '#9ad6ff'; g.lineWidth = r * 0.35; g.fill(); g.stroke();
  }
}
// 1つ分の見え方：透明度と回転（キラキラだけ回る）
export const fxLook = (p) => { const k = p.age / p.life; return { a: Math.max(0, 1 - k * k), rot: p.type === 'sparkle' ? p.rot + k * 2 : 0 }; };

// s：おばけちゃんの大きさ（演出の大きさをそろえる）
export function drawFx(g, fx, s) {
  for (const p of fx) {
    const v = fxLook(p);
    g.save(); g.translate(p.x, p.y); g.globalAlpha = v.a; g.rotate(v.rot);
    fxShape(g, p.type, s * p.size);
    g.restore();
  }
}
