// 場面 → 描く物のリスト。位置と大きさは 2D 版と同じ計算（scene.js・sky.js・ambient.js・markers.js）を使う。
// spr：sprites、shp：shapes、pts：points、lit：light。A：アトラス
import { KMAX, FLAPS } from './atlas.js';
import { DEPTH } from './light.js';
import { rgb } from './gl.js';
import { SKY, SUN, MOON, MIST, cloudList } from '../render/sky.js';
import { GROUND } from '../render/world.js';
import { bugScreen, flap, fireGlow } from '../render/ambient.js';
import { fxLook } from '../render/effects.js';
import { PROP_S } from '../render/props.js';
import { emotePop, EMOTE_R } from '../render/bubble.js';
import { markerPos, markerBob, posBarLook, tapRingLook } from '../render/markers.js';
import { project } from '../render/view.js';
import { C } from '../render/style.js';

const SHADOW = [...rgb(C.LINE), 0.15];
const c4 = (hex, a = 1) => [...rgb(hex), a];

// 背景（半分の解像度）：空と草地のグラデーションだけ（なめらかなので細かさがいらない）。
// 縁取りのある物（太陽・雲・丘）は、くっきりさせるため場面のほうで描く
export function backdrop(f) {
  const { L, shp, sky } = f, [top, bot] = SKY[sky];
  shp.vgrad(0, 0, L.W, L.hz, c4(top), c4(bot)); shp.vgrad(0, L.hz, L.W, L.groundTop - L.hz, c4(bot), c4(bot));
  shp.vgrad(0, L.groundTop, L.W, L.H - L.groundTop, c4(GROUND[0]), c4(GROUND[1])); shp.flush();
}
// 太陽と雲（丘より奥）
export function skyFront(f) {
  const { L, spr, A, sky, cam, t } = f;
  if (sky === 'night') return;
  const sun = SUN(L, sky); spr.put(A.get('sun'), sun.x, sun.y);
  for (const c of cloudList(L, cam, t)) spr.put(A.get('cloud' + c.i), c.x, c.y);
  spr.flush();
}

// 朝もや（丘と草地の上、おばけちゃんより奥）
export function mist(f) {
  const { L, shp, sky } = f; if (sky !== 'morning') return;
  const m = MIST(L), c = (a) => [...m.col.map((v) => v / 255), a];
  shp.vgrad(0, m.y0, L.W, m.mid - m.y0, c(0), c(m.a)); shp.vgrad(0, m.mid, L.W, m.y1 - m.mid, c(m.a), c(0)); shp.flush();
}

function leaf(f, q) { f.spr.put(f.A.get('leaf'), q.x, q.y, { s: q.s / (f.L.s * KMAX), rot: q.rot }); }
function bugs(f, front) {
  const { L, spr, A, sc, t } = f, proj = (x, d) => project(L, f.cam, x, d);
  for (const b of sc.amb.bugs) {
    if (b.kind !== 'bf' || (b.y >= sc.y) !== front) continue;
    const q = bugScreen(b, proj, L.s, t); if (q.x < -20 || q.x > L.W + 20) continue;
    const i = Math.round((flap(b, t) - FLAPS[0]) / (FLAPS[1] - FLAPS[0]));
    spr.put(A.get(`bf${b.ci}_${i}`), q.x, q.y, { s: q.k / (L.s * KMAX), a: Math.min(1, b.life) });
  }
}
// おばけちゃん（影・体・持ち物）。アトラスのおばけちゃんの枠をここで描きなおして送る
function obake(f) {
  const { spr, shp, A, o, L } = f, sh = o.shadow, S = L.s * KMAX;
  shp.ellipse(sh.x, sh.y, sh.rx, sh.ry, SHADOW); shp.flush();
  const r = A.obake(o);
  spr.put(A.get('obake'), o.ox, o.py, { sx: o.sx * r, sy: o.sy * r, rot: o.rot, flip: o.face < 0 });
  for (const q of o.props) spr.put(A.get(q.kind), q.x, q.y, { s: q.s / (S * PROP_S[q.kind]), rot: q.rot });
}

// 場面（光をかける物）：おちば・ちょうちょ・（昼と夕方は）おばけちゃん
export function sceneBody(f) {
  const { spr, lv, p, night } = f;
  lv.filter((q) => night || q.feet < p.feet).forEach((q) => leaf(f, q));
  bugs(f, false); spr.flush();
  if (!night) { obake(f); lv.filter((q) => q.feet >= p.feet).forEach((q) => leaf(f, q)); }
  bugs(f, true); spr.flush();
}

// 光：夜はおばけちゃん・ほたる・月、夕方は沈む太陽のにじみ
export function lights(f) {
  const { L, lit, sc, p, o, sky, cam, t } = f, k = p.s / L.s;
  const occ = [sc.x * L.worldW, DEPTH / k, (p.feet - (o.py - 13.6 * o.s)) / k, 11 * L.s];
  if (sky === 'evening') { const sun = SUN(L, sky); lit.add(L, cam, { x: sun.x, y: sun.y, halo: 46 * L.s, ha: 0.22, gcol: [1, 0.75, 0.5], R: 0 }); }
  if (sky === 'morning') { const sun = SUN(L, sky); lit.add(L, cam, { x: sun.x, y: sun.y, halo: 40 * L.s, ha: 0.16, gcol: [1, 0.88, 0.72], R: 0 }); }
  if (sky !== 'night') return occ;
  const m = MOON(L); lit.add(L, cam, { x: m.x, y: m.y, halo: m.glow, ha: 0.35, gcol: [1, 0.94, 0.7], R: 0 });
  const g = f.state.sleeping ? 0.5 + 0.12 * Math.sin(t * 1.2) : 1;   // 寝ている間は光を落とし、寝息に合わせてゆっくり明滅
  lit.add(L, cam, { x: p.x, y: p.y - 2 * p.s, halo: 26 * p.s, ha: 0.3 * g, gcol: [1, 1, 0.92],
    X: occ[0], H: occ[2], k, R: 72 * L.s, col: [0.42 * g, 0.39 * g, 0.27 * g] });
  const proj = (x, d) => project(L, cam, x, d), flies = sc.amb.bugs.filter((b) => b.kind === 'fly');
  const near = flies.map((b) => [b, Math.abs(b.x - sc.x) * L.worldW + Math.abs(b.y - sc.y) * 300]).sort((a, b) => a[1] - b[1]).slice(0, 2).map((a) => a[0]);
  for (const b of flies) {   // 近い2匹だけ、おばけちゃんの影を落とす
    const q = bugScreen(b, proj, L.s, t), gk = q.k / L.s, gl = fireGlow(b, t) * Math.min(1, b.life);
    lit.add(L, cam, { x: q.x, y: q.y, halo: 7 * q.k * Math.max(1, gl * 0.75), ha: Math.min(1, 0.7 * gl), gcol: [0.94, 1, 0.59],
      X: b.x * L.worldW, H: b.h * L.s, k: gk, R: 34 * L.s, col: [0.2 * gl, 0.25 * gl, 0.1 * gl], shadow: near.includes(b) && gl > 0.3 });
  }
  return occ;
}

// 光をかけたあとにのせる物：星・月・流れ星・（夜の）おばけちゃん・ほたるの芯・演出・ふきだし・目印
export function overlay(f) {
  const { L, spr, shp, pts, A, sc, p, o, sky, cam, t, night, u } = f;
  if (night) {
    pts.stars(L, { ...u, t, cam });
    const m = MOON(L); spr.put(A.get('moon'), m.x, m.y); spr.flush();
    const sh = sc.amb.shoot;
    if (sh) {
      const k = sh.age, x = L.W * sh.x - k * L.W * 0.25, y = L.hz * sh.y + k * L.hz * 0.25;
      shp.streak(x, y, x + L.W * 0.12, y - L.hz * 0.12, 2.2, [1, 0.98, 0.82, Math.sin(k * Math.PI)]); shp.flush();
    }
    obake(f); spr.flush();
    const proj = (x, d) => project(L, cam, x, d);
    for (const b of sc.amb.bugs) {
      if (b.kind !== 'fly') continue;
      const q = bugScreen(b, proj, L.s, t); pts.put(q.x, q.y, 0.8 * q.k, Math.min(1, 0.4 + 0.6 * fireGlow(b, t)) * Math.min(1, b.life), [1, 1, 0.82]);
    }
    pts.flush(u);
  }
  for (const q of sc.fx) { const v = fxLook(q); spr.put(A.get('fx_' + q.type), q.x, q.y, { s: q.size, a: v.a, rot: v.rot }); }
  if (sc.emote && o.ox > 0 && o.ox < L.W) {
    const pop = emotePop(sc.t - sc.emote.from), r = EMOTE_R * L.ui, x = Math.min(L.W - r - 6, Math.max(r + 6, o.ox));
    spr.put(A.get('bubble'), x, o.top, { s: pop });
    spr.put(A.get('em_' + sc.emote.name), x, o.top - (r + 3 * L.ui) * pop, { s: pop });
  }
  const mk = markerPos(L, p);
  if (mk) { const bob = markerBob(sc.t); spr.put(A.get(mk.left ? 'badgeL' : 'badgeR'), mk.x + (mk.left ? -bob : bob), mk.y); }
  spr.flush();
  const ring = tapRingLook(L, sc); if (ring) shp.ring(ring.x, ring.y, ring.rx + 1, ring.ry + 1, 2, [1, 1, 1, ring.a]);
  const bar = posBarLook(L, sc);
  if (bar) {
    shp.rrect(bar.bx, bar.by - 3, bar.bw, 6, 3, [...rgb(C.LINE), 0.35 * bar.vis]);
    shp.rrect(bar.bx + bar.bw * bar.a, bar.by - 3, bar.bw * (bar.b - bar.a), 6, 3, [1, 1, 1, 0.9 * bar.vis]);
    shp.ellipse(bar.dot, bar.by, 4.75, 4.75, [...rgb(C.LINE), bar.vis]); shp.ellipse(bar.dot, bar.by, 3.25, 3.25, c4(C.RED, bar.vis));
  }
  shp.flush();
}
