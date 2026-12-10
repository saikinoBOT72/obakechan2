// 空：時間で変わる色・太陽・雲（昼）／星と月（夜。暗くする前の上から描くので、くすまない）
// 位置の計算（cloudList・SUN・MOON・STARS）は WebGL 版（src/gl/）も使う。
import { solid, ell } from './style.js';
import { drawIcon } from './icons.js';

export const SKY = { morning: ['#9ccff2', '#ffe1cf'], day: ['#8fd0ff', '#e2f5ff'], evening: ['#ff9f7a', '#ffe3bd'], night: ['#141945', '#3a3f7a'] };
export const TINT = { morning: '#fff2ea', evening: '#ffe2cc', night: '#6b74b8' };   // かけ合わせ（multiply）で色味を残したまま暗くする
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

export function drawCloud(g, x, y, s) {
  blob(g, [[x - 5 * s, y, 3.6 * s], [x + s, y - 2 * s, 5 * s], [x + 6.5 * s, y + 0.5 * s, 3.4 * s], [x + 1.5 * s, y + 1.2 * s, 3.4 * s]], '#ffffff', '#e4ecf8', 2);
}
export const CLOUD_N = 5;
export const cloudScale = (i) => 1.2 + rnd(i + 5) * 0.6;
// 雲は間をあけて並べ、ゆっくり流す。{ x, y, i }（大きさは L.s × cloudScale(i)）
export function cloudList(L, cam, t) {
  const { W, s, hz } = L, span = W * 1.8, out = [];
  for (let i = 0; i < CLOUD_N; i++) {
    const x = ((i / CLOUD_N * span + rnd(i) * span * 0.08 + t * s * (1 + rnd(i + 7) * 0.6) - cam * 0.06) % span + span) % span - W * 0.4;
    out.push({ x, y: hz * (0.16 + ((i * 0.37) % 1) * 0.42), i });
  }
  return out;
}
// 太陽：朝は左（東）の低い所から、夕方は右（西）の低い所へ
export const SUN = (L, sky) => ({ x: L.W * (sky === 'morning' ? 0.2 : 0.8), y: L.hz * (sky === 'day' ? 0.3 : sky === 'morning' ? 0.74 : 0.78), size: 20 * L.s });
// 朝もや：地平線のあたりを白くかすませる（朝だけ）。mid がいちばん濃い
export const MIST = (L) => ({ y0: L.hz - 16 * L.s, mid: L.groundTop + 6 * L.s, y1: L.groundTop + (L.H - L.groundTop) * 0.45, a: 0.4, col: [255, 251, 244] });
export function drawMist(g, L) {
  const m = MIST(L), c = m.col.join(','), band = (ya, yb, a0, a1) => {
    const gr = g.createLinearGradient(0, ya, 0, yb); gr.addColorStop(0, `rgba(${c},${a0})`); gr.addColorStop(1, `rgba(${c},${a1})`);
    g.fillStyle = gr; g.fillRect(0, ya, L.W, yb - ya);
  };
  band(m.y0, m.mid, 0, m.a); band(m.mid, m.y1, m.a, 0);
}
export const MOON = (L) => ({ x: L.W * 0.8, y: L.hz * 0.35, size: 18 * L.s, glow: 22 * L.s });
export const STAR_N = 46;
// 星 i：x0（カメラで少しずれる前）・y・半径・またたきの速さ
export function star(L, i) {
  return { x0: rnd(i) * L.W * 1.4, y: rnd(i + 99) * L.hz * 0.85, r: (0.25 + rnd(i + 40) * 0.3) * L.s, sp: 0.6 + rnd(i + 3) };
}

export function drawSky(g, L, cam, sky, t) {
  const { W, s, hz } = L;
  const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, SKY[sky][0]); gr.addColorStop(1, SKY[sky][1]);
  g.fillStyle = gr; g.fillRect(0, 0, W, hz + 20 * s);
  if (sky === 'night') return;
  const sun = SUN(L, sky); drawIcon(g, 'sun', sun.x, sun.y, sun.size);
  for (const c of cloudList(L, cam, t)) drawCloud(g, c.x, c.y, s * cloudScale(c.i));
}

export function drawNightLights(g, L, cam, t) {
  const { W } = L;
  g.fillStyle = '#fff6c8';
  for (let i = 0; i < STAR_N; i++) {
    const st = star(L, i), x = ((st.x0 - cam * 0.02) % W + W) % W;
    g.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * st.sp + i));   // またたき
    ell(g, x, st.y, st.r, st.r); g.fill();
  }
  g.globalAlpha = 1;
  const m = MOON(L), gr = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.glow);   // 月のまわりの光
  gr.addColorStop(0, 'rgba(255,240,180,0.35)'); gr.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = gr; g.fillRect(m.x - m.glow, m.y - m.glow, m.glow * 2, m.glow * 2);
  drawIcon(g, 'moon', m.x, m.y, m.size);
}
