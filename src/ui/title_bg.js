// タイトルの背景：いまの時間の原っぱ・題字・ふわふわ浮くおばけちゃん。ゲームと同じ絵で描く。
import { layout } from '../render/view.js';
import { drawSky, drawNightLights, drawMist, tint, glow } from '../render/sky.js';
import { drawLand } from '../render/world.js';
import { drawObake } from '../render/obake_body.js';
import { C, FONT, ell } from '../render/style.js';
import { skyOf } from '../core/time.js';

// 題字：太い縁取り → 影の色 → 左上にずらして白（おばけちゃんと同じ塗り方）
function logo(g, x, y, size) {
  const txt = 'おばけちゃん', o = size * 0.06;
  g.font = `bold ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * 0.24; g.strokeStyle = C.LINE; g.strokeText(txt, x, y);
  g.fillStyle = C.SHADE; g.fillText(txt, x, y);
  g.fillStyle = '#fff'; g.fillText(txt, x - o, y - o);
}

function frame(g, W, H, t) {
  const L = layout(W, H), sky = skyOf(Date.now()), cam = L.worldW / 2, night = sky === 'night';
  drawSky(g, L, cam, sky, t * 3); drawLand(g, L, cam, t); if (sky === 'morning') drawMist(g, L);
  const s = Math.min(W / 90, H / 150), x = W / 2, feet = H * 0.58, lift = (Math.sin(t * 1.8) + 1) * 3 * s + 3 * s;
  const blink = t % 4.2 > 4.05, body = () => {
    g.fillStyle = 'rgba(43,34,53,0.15)'; ell(g, x, feet + s * 1.5, 10 * s * (1 - lift / (40 * s)), 2 * s); g.fill();
    drawObake(g, x, feet - lift - 13.6 * s, s, 1, blink ? 'sleep' : 'normal', { t, sway: 1 });
  };
  if (night) { tint(g, W, H, sky); drawNightLights(g, L, cam, t); glow(g, x, feet - 16 * s, 30 * s); body(); }
  else { body(); tint(g, W, H, sky); }
  logo(g, W / 2, L.hz * 0.46, Math.min(W * 0.11, 72));
}

// 動かしはじめる。返す関数で止める
export function startTitleBg(cv) {
  const g = cv.getContext('2d'), t0 = performance.now();
  let run = true;
  function loop(now) {
    if (!run) return;
    const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.setTransform(d, 0, 0, d, 0, 0);
    frame(g, r.width, r.height, (now - t0) / 1000);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return () => { run = false; };
}
