// 2D の描き方（「かるい」設定と、WebGL が使えないときの予備）。canvas 2D に毎フレームぜんぶ描く。
import { drawObake } from './obake_body.js';
import { drawSky, drawNightLights, drawMist, tint, glow } from './sky.js';
import { drawLand } from './world.js';
import { drawEmote } from './bubble.js';
import { drawOnigiri, drawBall, drawLeaf } from './props.js';
import { drawFx } from './effects.js';
import { drawBugs, drawShootingStar } from './ambient.js';
import { drawMarkers } from './markers.js';
import { layout, project } from './view.js';
import { ell } from './style.js';
import { obakePos, obakeLook, leaves } from './scene.js';
import { skyOf } from '../core/time.js';

function drawObakeAt(g, o) {
  const s = o.s, sh = o.shadow;
  g.fillStyle = 'rgba(43,34,53,0.15)'; ell(g, sh.x, sh.y, sh.rx, sh.ry); g.fill();
  g.save(); g.translate(o.ox, o.py); g.rotate(o.rot); g.scale(o.sx, o.sy);
  drawObake(g, 0, -13.6 * s, s, o.face, o.expr, o.anim); g.restore();
  for (const q of o.props) (q.kind === 'onigiri' ? drawOnigiri : drawBall)(g, q.x, q.y, q.s, q.rot);
}

export function drawScene(g, W, H, state, sc, now) {
  const L = layout(W, H), p = obakePos(sc, W, H), sky = skyOf(now), o = obakeLook(sc, state, p);
  const proj = (x, d) => project(L, sc.cam, x, d);
  drawSky(g, L, sc.cam, sky, sc.t);
  drawLand(g, L, sc.cam);
  if (sky === 'morning') drawMist(g, L);
  const lv = leaves(sc, state, W, H), night = sky === 'night';
  lv.filter((q) => night || q.feet < p.feet).forEach((q) => drawLeaf(g, q.x, q.y, q.s, q.rot));
  if (!night) drawBugs(g, sc.amb, proj, L.s, sc.t, sc.y, false, W);
  if (night) {   // 夜：まわりを暗くしてから、ほたるとおばけちゃんは自分で光っているように明るく描く
    tint(g, W, H, sky); drawNightLights(g, L, sc.cam, sc.t); drawShootingStar(g, sc.amb, W, L.hz);
    drawBugs(g, sc.amb, proj, L.s, sc.t, sc.y, false, W);
    glow(g, p.x, p.y - 2 * p.s, 26 * p.s);
    drawObakeAt(g, o);
  } else {
    drawObakeAt(g, o);
    lv.filter((q) => q.feet >= p.feet).forEach((q) => drawLeaf(g, q.x, q.y, q.s, q.rot));
    tint(g, W, H, sky);
  }
  drawBugs(g, sc.amb, proj, L.s, sc.t, sc.y, true, W);
  drawFx(g, sc.fx, L.ui);
  if (sc.emote && o.ox > 0 && o.ox < W) drawEmote(g, sc.emote.name, o.ox, o.top, L.ui, sc.t - sc.emote.from, W);
  drawMarkers(g, L, sc, p);
}

// 描き手（renderer）：resize(W, H, 解像度の倍率) と draw(state, sc, now)
export function create2D(canvas) {
  const g = canvas.getContext('2d');
  let W = 0, H = 0;
  const r = {
    kind: '2d', canvas, wait: 0, bytes: 0,
    resize(w, h, rs) { W = w; H = h; canvas.width = Math.round(w * rs); canvas.height = Math.round(h * rs); g.setTransform(rs, 0, 0, rs, 0, 0); },
    // measure：描き終わるまで待って時間を計る（?perf のとき）。2D は毎フレーム画面まるごとを作りなおして渡す
    draw(state, sc, now, measure) {
      drawScene(g, W, H, state, sc, now);
      if (measure) { const t = performance.now(); g.getImageData(0, 0, 1, 1); r.wait = performance.now() - t; r.bytes = canvas.width * canvas.height * 4; }
    },
  };
  return r;
}
