// こまごました絵：おにぎり・ボール・よごれ。どれも (x, y) がまん中、s 倍。
import { C, ell, solid } from './style.js';

function at(g, x, y, s, fn) { g.save(); g.translate(x, y); g.scale(s, s); fn(); g.restore(); }

// おにぎり（幅 約16）
export function drawOnigiri(g, x, y, s) {
  at(g, x, y, s, () => {
    const tri = () => {
      g.beginPath(); g.moveTo(-1.6, -6.6); g.quadraticCurveTo(0, -8.2, 1.6, -6.6);
      g.lineTo(6.6, 2.4); g.quadraticCurveTo(8.2, 6.2, 4.6, 6.2); g.lineTo(-4.6, 6.2);
      g.quadraticCurveTo(-8.2, 6.2, -6.6, 2.4); g.closePath();
    };
    solid(g, tri, C.WHITE, C.SHADE, 0.8, 0.9);
    g.save(); tri(); g.clip(); g.fillStyle = '#2f3b35'; g.fillRect(-3.2, 1.2, 6.4, 6); g.restore();
  });
}

// ボール（直径 約12）：マフラーとおそろいの赤い帯
export function drawBall(g, x, y, s, rot = 0) {
  at(g, x, y, s, () => {
    g.rotate(rot);
    solid(g, () => ell(g, 0, 0, 6, 6), C.WHITE, C.SHADE, 0.8, 0.9);
    g.save(); ell(g, 0, 0, 6, 6); g.clip();
    g.fillStyle = C.RED; g.fillRect(-7, -1.8, 14, 3.6); g.restore();
    g.strokeStyle = C.LINE; g.lineWidth = 1.8; ell(g, 0, 0, 6, 6); g.stroke();
  });
}

// よごれ（幅 約8）
export function drawDirt(g, x, y, s) {
  at(g, x, y, s, () => {
    const blob = () => {
      g.beginPath(); g.moveTo(-4, 0);
      g.bezierCurveTo(-4, -3, -1, -2.5, 0, -2.6); g.bezierCurveTo(2, -3.2, 4.5, -1.5, 4, 0.6);
      g.bezierCurveTo(3.6, 2.6, 0.5, 2.2, -0.5, 2.4); g.bezierCurveTo(-2.5, 2.8, -4, 1.6, -4, 0); g.closePath();
    };
    solid(g, blob, '#b39a7c', '#8f765c', 0.5, 0.6);
  });
}
