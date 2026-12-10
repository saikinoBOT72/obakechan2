// 空：時間で変わる色・太陽・雲（昼）／星と月（夜。暗くする前の上から描くので、くすまない）
import { solid, ell } from './style.js';
import { drawIcon } from './icons.js';

const SKY = { day: ['#8fd0ff', '#e2f5ff'], evening: ['#ff9f7a', '#ffe3bd'], night: ['#141945', '#3a3f7a'] };
const TINT = { evening: '#ffe2cc', night: '#6b74b8' };   // かけ合わせ（multiply）で色味を残したまま暗くする
export function tint(g, W, H, sky) {
  if (!TINT[sky]) return;
  g.globalCompositeOperation = 'multiply'; g.fillStyle = TINT[sky]; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
}
// おばけちゃんのまわりの光（夜。自分で光っているように見せる）
export function glow(g, x, y, r, a = 0.38) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,255,235,${a})`); gr.addColorStop(1, 'rgba(255,255,235,0)');
  g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
}
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // いつも同じ乱数

// 丸をいくつか重ねた形（外側だけ縁取りが残る）
export function blob(g, circles, base, shade, off, lw = 1) {
  solid(g, () => { g.beginPath(); circles.forEach(([x, y, r]) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }); }, base, shade, off, lw);
}

function cloud(g, x, y, s) {
  blob(g, [[x - 5 * s, y, 3.6 * s], [x + s, y - 2 * s, 5 * s], [x + 6.5 * s, y + 0.5 * s, 3.4 * s], [x + 1.5 * s, y + 1.2 * s, 3.4 * s]], '#ffffff', '#e4ecf8', 2);
}

export function drawSky(g, L, cam, sky, t) {
  const { W, s, hz } = L;
  const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, SKY[sky][0]); gr.addColorStop(1, SKY[sky][1]);
  g.fillStyle = gr; g.fillRect(0, 0, W, hz + 20 * s);
  if (sky === 'night') return;
  drawIcon(g, 'sun', W * 0.8, sky === 'day' ? hz * 0.3 : hz * 0.78, 20 * s);
  const N = 5, span = W * 1.8;   // 雲は間をあけて並べ、ゆっくり流す
  for (let i = 0; i < N; i++) {
    const x = ((i / N * span + rnd(i) * span * 0.08 + t * s * (1 + rnd(i + 7) * 0.6) - cam * 0.06) % span + span) % span - W * 0.4;
    cloud(g, x, hz * (0.16 + ((i * 0.37) % 1) * 0.42), s * (1.2 + rnd(i + 5) * 0.6));
  }
}

export function drawNightLights(g, L, cam, t) {
  const { W, s, hz } = L;
  g.fillStyle = '#fff6c8';
  for (let i = 0; i < 46; i++) {
    const x = ((rnd(i) * W * 1.4 - cam * 0.02) % W + W) % W, y = rnd(i + 99) * hz * 0.85;
    g.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.6 + rnd(i + 3)) + i));   // またたき
    const r = (0.25 + rnd(i + 40) * 0.3) * s; ell(g, x, y, r, r); g.fill();
  }
  g.globalAlpha = 1;
  const mx = W * 0.8, my = hz * 0.35, gr = g.createRadialGradient(mx, my, 0, mx, my, 22 * s);   // 月のまわりの光
  gr.addColorStop(0, 'rgba(255,240,180,0.35)'); gr.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = gr; g.fillRect(mx - 22 * s, my - 22 * s, 44 * s, 44 * s);
  drawIcon(g, 'moon', mx, my, 18 * s);
}
