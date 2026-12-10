// アイコン（絵文字は使わない）：ボタン・ステータス・ふきだし・演出で共通。
// どれも (0,0) がまん中、大きさ 1 で幅 約16。drawIcon(g, 名前, x, y, 幅px) で描く。
import { C, ell, solid } from './style.js';
import { drawOnigiri, drawBall, drawLeaf } from './props.js';

export function heartPath(g, r) {
  g.beginPath(); g.moveTo(0, r * 0.9);
  g.bezierCurveTo(-r * 1.6, -r * 0.1, -r * 0.6, -r * 1.3, 0, -r * 0.45);
  g.bezierCurveTo(r * 0.6, -r * 1.3, r * 1.6, -r * 0.1, 0, r * 0.9); g.closePath();
}
export function starPath(g, r, n, inner) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? inner : 1;
    g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
  }
  g.closePath();
}
function line(g, w, fn) { g.strokeStyle = C.LINE; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); fn(); g.stroke(); }

const ICONS = {
  onigiri: (g) => drawOnigiri(g, 0, 0.6, 1),
  ball: (g) => drawBall(g, 0, 0, 1.2, 0.3),
  leaf: (g) => drawLeaf(g, 0, 0, 1.6, -0.5),
  heart: (g) => solid(g, () => heartPath(g, 6.4), '#ff8fab', '#e0607f', 0.9, 0.9),
  star: (g) => solid(g, () => starPath(g, 7.8, 5, 0.5), '#ffe27a', '#f0b84a', 0.9, 0.9),
  sparkle: (g) => solid(g, () => starPath(g, 7.8, 4, 0.36), '#fff3a0', '#f3cf5a', 0.7, 0.9),
  moon: (g) => solid(g, () => {
    g.beginPath(); g.moveTo(1, -7.2);
    g.bezierCurveTo(-4.5, -7.2, -8, -2.5, -6.5, 2.5); g.bezierCurveTo(-5, 7, 1, 8.5, 5.5, 5.2);
    g.bezierCurveTo(0.5, 5.5, -2.5, 2, -2.5, -1.5); g.bezierCurveTo(-2.5, -4.5, -1, -6.5, 1, -7.2); g.closePath();
  }, '#ffe9a0', '#e8c45a', 0.8, 0.9),
  sun: (g) => {
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; solid(g, () => ell(g, Math.cos(a) * 6.6, Math.sin(a) * 6.6, 1.5, 1, a), '#ffb347', '#e8902a', 0.3, 0.6); }
    solid(g, () => ell(g, 0, 0, 4.6, 4.6), '#ffd45a', '#f0b23a', 0.8, 0.9);
  },
  broom: (g) => {
    g.rotate(0.55);
    solid(g, () => { g.beginPath(); g.rect(-0.9, -9, 1.8, 10); }, '#d6a873', '#b5854f', 0.4, 0.7);
    const brush = () => { g.beginPath(); g.moveTo(-2.6, 0.8); g.lineTo(2.6, 0.8); g.lineTo(4.6, 8.2); g.quadraticCurveTo(0, 9.6, -4.6, 8.2); g.closePath(); };
    solid(g, brush, '#f6d679', '#ddb04a', 0.6, 0.8);
    solid(g, () => { g.beginPath(); g.rect(-2.8, 0.3, 5.6, 2); }, C.RED, C.RED_SHADE, 0.4, 0.7);
  },
  note: (g) => {
    line(g, 1.6, () => { g.moveTo(1.8, 3.5); g.lineTo(1.8, -7); g.quadraticCurveTo(5.5, -5, 4.8, -1.5); });
    solid(g, () => ell(g, -0.6, 4.2, 3, 2.3, -0.4), '#a99bff', '#7f6ee6', 0.6, 0.9);
  },
  gear: (g) => {
    solid(g, () => {
      g.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 16, r = i % 2 ? 5.4 : 7.4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + Math.PI / 8) * r, Math.sin(a + Math.PI / 8) * r); }
      g.closePath(); g.moveTo(2.4, 0); g.arc(0, 0, 2.4, 0, Math.PI * 2, true);
    }, '#c9d3e6', '#9fabc4', 0.6, 0.9);
  },
  dots: (g) => { g.fillStyle = C.LINE; [-4.5, 0, 4.5].forEach((x) => { ell(g, x, 1, 1.3, 1.3); g.fill(); }); },
  exclaim: (g) => {
    solid(g, () => { g.beginPath(); g.moveTo(-1.8, -7); g.lineTo(1.8, -7); g.lineTo(1, 2.5); g.lineTo(-1, 2.5); g.closePath(); }, '#ff8a7a', '#e5463f', 0.5, 0.8);
    solid(g, () => ell(g, 0, 5.8, 1.6, 1.6), '#ff8a7a', '#e5463f', 0.4, 0.8);
  },
};

export function drawIcon(g, name, x, y, size) {
  const f = ICONS[name]; if (!f) return;
  g.save(); g.translate(x, y); g.scale(size / 16, size / 16); f(g); g.restore();
}
