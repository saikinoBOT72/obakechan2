// へや：かべ・窓（時間で空が変わる）・ゆか・じゅうたん
import { C, ell, rrect } from './style.js';

const SKY = { day: '#9fd8ff', evening: '#ffb38a', night: '#232a5c' };

function windowView(g, x, y, w, h, sky, s) {
  g.fillStyle = SKY[sky]; g.fillRect(x, y, w, h);
  if (sky === 'night') {
    g.fillStyle = '#fff6c8';
    [[0.2, 0.25], [0.7, 0.15], [0.45, 0.6], [0.85, 0.7], [0.15, 0.8]].forEach(([a, b]) => { ell(g, x + w * a, y + h * b, s * 0.5, s * 0.5); g.fill(); });
    ell(g, x + w * 0.68, y + h * 0.38, s * 3.2, s * 3.2); g.fill();
    g.fillStyle = SKY.night; ell(g, x + w * 0.68 + s * 1.6, y + h * 0.38 - s * 0.8, s * 2.8, s * 2.8); g.fill();   // 三日月
  } else {
    g.fillStyle = sky === 'day' ? '#fff3a0' : '#ff7f5c'; ell(g, x + w * 0.7, y + h * (sky === 'day' ? 0.32 : 0.7), s * 3, s * 3); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';   // 雲
    ell(g, x + w * 0.3, y + h * 0.5, s * 3.4, s * 1.6); g.fill(); ell(g, x + w * 0.38, y + h * 0.43, s * 2.2, s * 1.6); g.fill();
  }
}

export function drawRoom(g, W, H, floorY, sky, s) {
  // かべ（夜でも電気がついているので明るめ）
  g.fillStyle = sky === 'night' ? '#efe2d2' : '#f8f0e4'; g.fillRect(0, 0, W, floorY);
  g.fillStyle = 'rgba(229,70,63,0.06)';
  for (let x = s * 3; x < W; x += s * 12) g.fillRect(x, 0, s * 4, floorY);
  // 窓
  const ww = Math.min(W * 0.36, 32 * s), wh = ww * 0.8, wx = W * 0.1, wy = Math.max(s * 4, floorY * 0.14), f = s * 1.6;
  rrect(g, wx - f, wy - f, ww + f * 2, wh + f * 2, s * 1.5); g.fillStyle = '#d9b58c'; g.fill();
  g.lineWidth = 2.5; g.strokeStyle = C.LINE; g.stroke();
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); windowView(g, wx, wy, ww, wh, sky, s); g.restore();
  g.lineWidth = 2; g.strokeRect(wx, wy, ww, wh);
  g.fillStyle = '#d9b58c'; g.fillRect(wx + ww / 2 - s * 0.6, wy, s * 1.2, wh); g.fillRect(wx, wy + wh / 2 - s * 0.6, ww, s * 1.2);
  // ゆか
  g.fillStyle = '#e6c9a0'; g.fillRect(0, floorY, W, H - floorY);
  g.strokeStyle = 'rgba(43,34,53,0.12)'; g.lineWidth = 1.5;
  for (let y = floorY + s * 5; y < H; y += s * 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = '#fffaf2'; g.fillRect(0, floorY - s * 1.6, W, s * 1.6);   // はばき
  g.strokeStyle = C.LINE; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(0, floorY - s * 1.6); g.lineTo(W, floorY - s * 1.6); g.moveTo(0, floorY); g.lineTo(W, floorY); g.stroke();
  // じゅうたん
  const fh = H - floorY;
  ell(g, W / 2, floorY + fh * 0.45, Math.min(W * 0.4, 40 * s), fh * 0.28); g.fillStyle = '#f4bcc6'; g.fill(); g.stroke();
  g.setLineDash([s * 1.2, s * 1.2]); g.strokeStyle = '#fff'; g.lineWidth = 2;
  ell(g, W / 2, floorY + fh * 0.45, Math.min(W * 0.4, 40 * s) * 0.82, fh * 0.2); g.stroke(); g.setLineDash([]);
}
