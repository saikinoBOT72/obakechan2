// 画面の部品（ボタンなど）に置くアイコン。絵文字のかわりに canvas でおばけちゃんの絵柄で描く。
import { drawIcon } from '../render/icons.js';

export function iconEl(name, size = 28) {
  const c = document.createElement('canvas'), d = window.devicePixelRatio || 1;
  c.width = c.height = Math.round(size * d); c.style.width = c.style.height = `${size}px`;
  c.className = 'ic'; c.dataset.size = size;
  paintIcon(c, name);
  return c;
}

export function paintIcon(c, name) {
  if (c.dataset.name === name) return;
  const g = c.getContext('2d'), d = c.width / c.dataset.size, n = +c.dataset.size;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, n, n);
  drawIcon(g, name, n / 2, n / 2, n * 0.8);
  c.dataset.name = name;
}
