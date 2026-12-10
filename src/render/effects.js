// ちいさな演出：ハート・Zzz・音符・キラキラ・食べかす・なみだ
import { C, FONT, ell } from './style.js';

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

function heart(g, r) {
  g.beginPath(); g.moveTo(0, r * 0.9);
  g.bezierCurveTo(-r * 1.6, -r * 0.1, -r * 0.6, -r * 1.3, 0, -r * 0.45);
  g.bezierCurveTo(r * 0.6, -r * 1.3, r * 1.6, -r * 0.1, 0, r * 0.9); g.closePath();
}
function star(g, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? 0.35 : 1; g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); }
  g.closePath();
}
function text(g, ch, size, fill) {
  g.font = `bold ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = size * 0.16; g.strokeStyle = C.LINE; g.strokeText(ch, 0, 0); g.fillStyle = fill; g.fillText(ch, 0, 0);
}

// s：おばけちゃんの大きさ（演出の大きさをそろえる）
export function drawFx(g, fx, s) {
  for (const p of fx) {
    const k = p.age / p.life, r = s * p.size;
    g.save(); g.translate(p.x, p.y); g.globalAlpha = Math.max(0, 1 - k * k);
    g.lineWidth = Math.max(1.5, r * 0.45); g.strokeStyle = C.LINE; g.lineJoin = 'round';
    if (p.type === 'heart') { heart(g, r * 2.6); g.fillStyle = '#ff7a9a'; g.fill(); g.stroke(); }
    else if (p.type === 'sparkle') { g.rotate(p.rot + k * 2); star(g, r * 2.6); g.fillStyle = '#fff3a0'; g.fill(); g.stroke(); }
    else if (p.type === 'zzz') text(g, 'Z', r * 5, '#ffffff');
    else if (p.type === 'note') text(g, '♪', r * 5, '#8f7bff');
    else if (p.type === 'crumb') { ell(g, 0, 0, r * 0.9, r * 0.9); g.fillStyle = '#ffffff'; g.lineWidth = r * 0.3; g.fill(); g.stroke(); }
    else if (p.type === 'drop') {
      g.beginPath(); g.moveTo(0, -r * 1.6); g.quadraticCurveTo(r * 1.1, 0, 0, r * 0.9); g.quadraticCurveTo(-r * 1.1, 0, 0, -r * 1.6);
      g.fillStyle = '#9ad6ff'; g.lineWidth = r * 0.35; g.fill(); g.stroke();
    }
    g.restore();
  }
}
