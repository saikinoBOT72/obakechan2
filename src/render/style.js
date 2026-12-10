// 絵の道具と色。おばけちゃんの塗り方（縁取り → 影の色 → 左上にずらしてベース色）にそろえる。
export const C = {
  LINE: '#2b2235', WHITE: '#ffffff', SHADE: '#e3ddef', CHEEK: '#ffc4d0',
  RED: '#e5463f', RED_SHADE: '#b3302b', STRIPE: '#ffe3df',
};
export const FONT = '"Hiragino Maru Gothic ProN", "Rounded Mplus 1c", "M PLUS Rounded 1c", sans-serif';

export function ell(g, cx, cy, rx, ry, rot) { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); }

export function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// path：形を作る関数。lw：縁取りの太さ（実際はこの2倍でなぞり、半分が外に出る）
export function solid(g, path, base, shade, off = 0.6, lw = 1) {
  g.save();
  path(); g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = C.LINE; g.lineWidth = lw * 2; g.stroke();
  path(); g.clip(); g.fillStyle = shade; g.fillRect(-5000, -5000, 10000, 10000);
  g.translate(-off, -off); path(); g.fillStyle = base; g.fill();
  g.restore();
}
