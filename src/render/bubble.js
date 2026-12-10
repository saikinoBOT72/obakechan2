// ふきだし：(x, y) はしっぽの先（おばけちゃんの頭の上）
import { C, FONT, rrect } from './style.js';

export function drawBubble(g, text, x, y, W, s) {
  const fs = Math.round(Math.max(14, Math.min(20, s * 3.4)));
  g.font = `bold ${fs}px ${FONT}`;
  const pw = g.measureText(text).width + fs * 1.4, ph = fs * 2, tail = fs * 0.7;
  const bx = Math.min(W - pw - 8, Math.max(8, x - pw / 2)), by = Math.max(8, y - ph - tail);
  const tx = Math.min(bx + pw - fs, Math.max(bx + fs, x)), bottom = by + ph;
  const tri = () => { g.beginPath(); g.moveTo(tx - fs * 0.45, bottom - 2); g.lineTo(tx, bottom + tail); g.lineTo(tx + fs * 0.45, bottom - 2); };
  g.lineWidth = 2.5; g.strokeStyle = C.LINE; g.lineJoin = 'round'; g.fillStyle = '#fff';
  tri(); g.stroke();                       // しっぽの線
  rrect(g, bx, by, pw, ph, fs * 0.8); g.fill(); g.stroke();
  tri(); g.closePath(); g.fill();          // つなぎ目をふさぐ
  g.fillStyle = C.LINE; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, bx + pw / 2, by + ph / 2 + 1);
}
