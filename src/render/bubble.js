// ふきだし：ことばではなくアイコンを1つ出す（おばけちゃんはほとんどしゃべらない）。
// (x, y) はしっぽの先（頭の上）。age：出てからの秒数（ぽんと出る）
import { C, ell } from './style.js';
import { drawIcon } from './icons.js';

export const emotePop = (age) => (age < 0.15 ? age / 0.15 * 1.12 : age < 0.3 ? 1.12 - (age - 0.15) * 0.8 : 1);
export const EMOTE_R = 6.5;   // 丸の半径（s 単位）。中心はしっぽの先から (EMOTE_R + 3) × s 上

// しっぽをまっすぐ下にのばした形を、しっぽの先 (0,0) で描く（WebGL のアトラス用）
export function drawBubbleShape(g, s) {
  const r = EMOTE_R * s, cy = -r - 3 * s;
  g.lineWidth = 2.5; g.strokeStyle = C.LINE; g.lineJoin = 'round'; g.fillStyle = '#fff';
  const tri = () => { g.beginPath(); g.moveTo(-r * 0.35, cy + r * 0.8); g.lineTo(0, 0); g.lineTo(r * 0.35, cy + r * 0.8); };
  tri(); g.stroke(); ell(g, 0, cy, r, r); g.fill(); g.stroke(); tri(); g.closePath(); g.fill();
}

export function drawEmote(g, name, x, y, s, age, W) {
  const r = EMOTE_R * s, pop = emotePop(age);
  const cx = Math.min(W - r - 6, Math.max(r + 6, x)), cy = y - r - 3 * s;
  g.save(); g.translate(x, y); g.scale(pop, pop); g.translate(-x, -y);
  g.lineWidth = 2.5; g.strokeStyle = C.LINE; g.lineJoin = 'round'; g.fillStyle = '#fff';
  const tri = () => { g.beginPath(); g.moveTo(cx - r * 0.35, cy + r * 0.8); g.lineTo(x, y); g.lineTo(cx + r * 0.35, cy + r * 0.8); };
  tri(); g.stroke();
  ell(g, cx, cy, r, r); g.fill(); g.stroke();
  tri(); g.closePath(); g.fill();
  drawIcon(g, name, cx, cy, r * 1.25);
  g.restore();
}
