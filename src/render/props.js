// こまごました絵：おにぎり・ボール・おちば。どれも (x, y) がまん中、s 倍。
import { C, ell, solid } from './style.js';

function at(g, x, y, s, fn) { g.save(); g.translate(x, y); g.scale(s, s); fn(); g.restore(); }

// おにぎり（幅 約16）
// 持ち物の大きさ（おばけちゃんの大きさに対して）。2D と WebGL で共通
export const PROP_S = { onigiri: 0.75, ball: 0.6 };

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

// ボール（直径 約12）：赤と黄色のビーチボール
export function drawBall(g, x, y, s, rot = 0) {
  at(g, x, y, s, () => {
    g.rotate(rot);
    solid(g, () => ell(g, 0, 0, 6, 6), C.WHITE, C.SHADE, 0.8, 0.9);
    g.save(); ell(g, 0, 0, 6, 6); g.clip();
    g.fillStyle = C.RED; ell(g, -4.2, 0, 2.6, 7); g.fill();
    g.fillStyle = '#ffd45a'; ell(g, 4.2, 0, 2.6, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; ell(g, -1.6, -3.2, 1.4, 0.8, -0.5); g.fill(); g.restore();
    g.strokeStyle = C.LINE; g.lineWidth = 1.8; ell(g, 0, 0, 6, 6); g.stroke();
  });
}

// おちば（幅 約9）：原っぱのよごれ。rot で向きを変える
export function drawLeaf(g, x, y, s, rot = 0) {
  at(g, x, y, s, () => {
    g.rotate(rot);
    const leaf = () => { g.beginPath(); g.moveTo(-4.5, 0); g.quadraticCurveTo(-1, -3.6, 4.5, 0); g.quadraticCurveTo(-1, 3.6, -4.5, 0); g.closePath(); };
    solid(g, leaf, '#f2a65a', '#d4813c', 0.5, 0.6);
    g.strokeStyle = '#b8652a'; g.lineWidth = 0.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-4.5, 0); g.lineTo(3, 0); g.moveTo(-0.5, 0); g.lineTo(1, -1.2); g.moveTo(-0.5, 0); g.lineTo(1, 1.2); g.stroke();
  });
}
