// ふきだし：ことばではなくアイコンを1つ出す（おばけちゃんはほとんどしゃべらない）。
// (x, y) はしっぽの先（頭の上）。age：出てからの秒数（ぽんと出る）
import { C, ell } from './style.js';
import { drawIcon } from './icons.js';

export function drawEmote(g, name, x, y, s, age, W) {
  const r = 6.5 * s, pop = age < 0.15 ? age / 0.15 * 1.12 : age < 0.3 ? 1.12 - (age - 0.15) * 0.8 : 1;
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
