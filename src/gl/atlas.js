// アトラス：動く物の絵を1枚の大きな絵にまとめ、最初に1回だけ GPU に送る（画面の大きさが変わったら作りなおす）。
// 遠近で大きさが変わる物は、いちばん手前（KMAX）の大きさで描いておき、GPU で縮める。
// おばけちゃんの枠（'obake'）だけは描きなおして、その部分だけ送る（見た目が変わったときだけ。
// マフラーのゆれは 1秒 20 コマ、大きさは 4% きざみで描き、間の大きさは GPU で合わせる）。
import { texture, subUpload } from './gl.js';
import { drawCloud, cloudScale, CLOUD_N } from '../render/sky.js';
import { drawIcon } from '../render/icons.js';
import { drawButterfly, WING } from '../render/ambient.js';
import { drawLeaf, drawOnigiri, drawBall, PROP_S } from '../render/props.js';
import { fxShape } from '../render/effects.js';
import { drawBubbleShape, EMOTE_R } from '../render/bubble.js';
import { drawBadge } from '../render/markers.js';
import { drawObake } from '../render/obake_body.js';

export const KMAX = 1.15;
export const FLAPS = [0.5, 2 / 3, 5 / 6, 1];   // ちょうちょのはばたき4コマ
export const FX = ['heart', 'note', 'sparkle', 'zzz', 'crumb', 'drop'];
export const EMOTES = ['onigiri', 'note', 'dots', 'heart', 'sparkle', 'moon', 'exclaim', 'ball', 'broom'];
const BS = 1.7;   // ちょうちょの大きさ（虫の大きさ × BS）

// 名前・支点から見た範囲（css px）・描き方（支点が (0,0)）
function entries(L) {
  const s = L.s, u = L.ui, S = s * KMAX, E = [];
  const add = (name, x0, y0, x1, y1, draw) => E.push({ name, x0, y0, x1, y1, draw });
  const box = (name, r, draw) => add(name, -r, -r, r, r, draw);
  for (let i = 0; i < CLOUD_N; i++) { const c = s * cloudScale(i); add('cloud' + i, -8.6 * c - 3, -7 * c - 3, 9.9 * c + 3, 4.6 * c + 3, (g) => drawCloud(g, 0, 0, c)); }
  box('sun', 20 * s * 0.6, (g) => drawIcon(g, 'sun', 0, 0, 20 * s));
  box('moon', 18 * s * 0.6, (g) => drawIcon(g, 'moon', 0, 0, 18 * s));
  const B = S * BS;
  WING.forEach((col, c) => FLAPS.forEach((f, i) => add(`bf${c}_${i}`, -3.2 * B, -2 * B, 3.2 * B, 1.7 * B, (g) => drawButterfly(g, { col }, 0, 0, B, f))));
  add('leaf', -5.4 * S, -2.8 * S, 5.4 * S, 2.8 * S, (g) => drawLeaf(g, 0, 0, S, 0));
  const O = S * PROP_S.onigiri, Bl = S * PROP_S.ball;
  box('onigiri', 8.6 * O, (g) => drawOnigiri(g, 0, 0, O));
  box('ball', 7.2 * Bl, (g) => drawBall(g, 0, 0, Bl, 0));
  FX.forEach((n) => box('fx_' + n, 3.4 * u, (g) => fxShape(g, n, u)));
  const er = EMOTE_R * u;
  add('bubble', -er - 3, -2 * er - 3 * u - 3, er + 3, 3, (g) => drawBubbleShape(g, u));
  EMOTES.forEach((n) => box('em_' + n, er * 1.25 * 0.62, (g) => drawIcon(g, n, 0, 0, er * 1.25)));
  add('badgeL', -25, -18, 18, 18, (g) => drawBadge(g, 0, 0, true));
  add('badgeR', -18, -18, 25, 18, (g) => drawBadge(g, 0, 0, false));
  add('obake', -26 * S, -28 * S, 14 * S, 5 * S, null);   // 支点：足もと（体の中心の 13.6 下）。右向きだけ描く（左は GPU で裏返す）。測った範囲 -24.9〜12.8・-27.3〜4.2
  return E;
}

// 棚に並べるように詰める
function pack(E, rs, maxW) {
  E.sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0));
  let x = 2, y = 2, row = 0, W = 0;
  for (const e of E) {
    e.pw = Math.ceil((e.x1 - e.x0) * rs); e.ph = Math.ceil((e.y1 - e.y0) * rs);
    if (x + e.pw + 2 > maxW) { x = 2; y += row + 3; row = 0; }
    e.px = x; e.py = y; x += e.pw + 3; row = Math.max(row, e.ph); W = Math.max(W, x);
  }
  return { w: W, h: y + row + 2 };
}

export function createAtlas(gl, L, rs) {
  const E = entries(L), size = pack(E, rs, Math.min(4096, Math.max(1024, Math.ceil(L.W * rs))));
  const cv = document.createElement('canvas'); cv.width = size.w; cv.height = size.h;
  const g = cv.getContext('2d'), map = {};
  for (const e of E) {
    g.setTransform(rs, 0, 0, rs, e.px - e.x0 * rs, e.py - e.y0 * rs);
    if (e.draw) { g.save(); e.draw(g); g.restore(); }
    map[e.name] = { uv: [e.px / size.w, e.py / size.h, (e.px + e.pw) / size.w, (e.py + e.ph) / size.h],
      w: e.pw / rs, h: e.ph / rs, ax: -e.x0, ay: -e.y0, e };
  }
  const tex = texture(gl, size.w, size.h, cv);
  cv.width = cv.height = 1;   // 送ったら手元の絵はいらない
  const ob = map.obake.e, oc = document.createElement('canvas'); oc.width = ob.pw; oc.height = ob.ph;
  const og = oc.getContext('2d'), S = L.s * KMAX;
  let key = '', drawn = 1;
  return {
    tex, size, get: (name) => map[name],
    // おばけちゃんを（変わっていれば）描きなおして送る。o：obakeLook の結果。返す値：GPU で合わせる倍率
    obake(o) {
      const sq = S * Math.pow(1.04, Math.round(Math.log(o.s / S) / Math.log(1.04)));
      // しっぽのゆれ：歩くと大きく速いので 1秒に20回、立っているときはゆっくりなので10回だけ描きなおす
      const hz = o.anim.sway > 1.2 ? 20 : 10;
      const t = Math.round(o.anim.t * hz) / hz, sway = Math.round(o.anim.sway * 8) / 8;
      const k = `${sq.toFixed(4)}|${o.expr}|${t}|${sway}`;
      if (k !== key) {
        key = k; drawn = sq;
        og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, oc.width, oc.height);
        og.setTransform(rs, 0, 0, rs, -ob.x0 * rs, -ob.y0 * rs);
        drawObake(og, 0, -13.6 * sq, sq, 1, o.expr, { t, sway });
        subUpload(gl, tex, ob.px, ob.py, oc);
      }
      return o.s / drawn;
    },
    free() { gl.deleteTexture(tex); },
  };
}
