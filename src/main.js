// 起動とループ：読みこみ → 時間を進める → 毎フレーム描く。タッチとボタンをおせわにつなぐ。
import { newState, advance, act, isSad } from './core/state.js';
import { load, save, wipe } from './core/store.js';
import { createScene, updateScene, hitScene, react, showEmote, pan, dirtPos, callTo, lookAtObake, touch } from './render/scene.js';
import { pickRenderer } from './render/pick.js';
import { helloEmote } from './render/reactions.js';
import { createHud } from './ui/hud.js';
import { createActions } from './ui/actions.js';
import { bindPointer } from './ui/pointer.js';
import { showTitle } from './ui/title.js';
import { createTips } from './ui/tips.js';
import { openMenu } from './ui/menu.js';
import { unlock, sfx } from './ui/sound.js';
import { opt, setOpt } from './ui/options.js';
import { createPerf } from './ui/perf.js';
import { registerSW } from './core/update.js';

const $ = (id) => document.getElementById(id), stage = $('stage');
let W = 0, H = 0, rd = null;
function resize() {
  const r = stage.getBoundingClientRect();
  W = r.width; H = r.height;
  rd.resize(W, H, Math.min(2, window.devicePixelRatio || 1));   // 描く細かさは画面の2倍まで
}
// 描き方をえらぶ（せっていの「えがきかた」）。WebGL が失われたら 2D にきりかえる
function useRenderer(mode) { rd = pickRenderer(mode, $('cv'), $('gl'), () => useRenderer('light')); if (W) resize(); }
useRenderer(opt('draw', 'gl'));

const state = load() || newState(Date.now());
const sc = createScene();
const titleEl = $('title'), menuEl = $('menu'), perf = createPerf();
if (perf) window.__obake = { state, sc, rd: () => rd };   // ?perf のときだけ、調べる用に見せる
const hud = createHud($('hud'), () => {
  sfx('tap');
  openMenu(menuEl, { onTitle: title, onReset: () => { wipe(); location.reload(); }, draw: rd.kind, onDraw: (m) => { setOpt('draw', m); useRenderer(m); return rd.kind; } });
});
const tips = createTips($('tip'));
const bar = createActions(document.getElementById('actions'), (a) => doAct(a));

function refresh() {
  const t = performance.now(); hud.update(state, Date.now()); bar.update(state);
  if (perf) perf.hud(performance.now() - t);
}

function doAct(a, arg) {
  // きれいにする場所は、消える前に覚えておく
  const spots = a === 'clean' ? (arg == null ? state.dirt : [state.dirt[arg]]).map((d) => dirtPos(d, W, H, sc)) : null;
  const r = act(state, a, Date.now(), 'p1', arg);
  react(sc, r, W, H, spots); sfx(r);
  if (r === 'pet' || r === 'petMuch') tips.did('pet');
  if (r === 'clean' && arg != null) tips.did('leaf');
  save(state); refresh();
}

function hello() {
  advance(state, Date.now());
  const e = helloEmote(state, isSad(state));
  showEmote(sc, e, 2.6); if (e) sfx('hello');
  save(state); refresh();
}

bindPointer(stage, (dx) => { pan(sc, dx, W, H); tips.did('pan'); }, (x, y) => {
  const h = hitScene(sc, state, x, y, W, H);
  if (h === 'marker') { lookAtObake(sc); sfx('tap'); }
  else if (h && h.dirt != null) doAct('clean', h.dirt);
  else if (h === 'obake') doAct('pet');
  else if (h && h.bug) { touch(sc, h.bug, !state.sleeping); sfx('tap'); }
  else if (h && h.ground && !state.sleeping) { callTo(sc, h.ground.x, h.ground.d); sfx('pop'); tips.did('call'); }
});
['pointerup', 'click'].forEach((ev) => document.addEventListener(ev, unlock, true));   // iPhone はさわったときに音をめざめさせる
const TITLE_AFTER = 30 * 60e3;   // これより長く閉じていたら、もどったときタイトルから
let hiddenAt = 0;
function title() { showTitle(titleEl, hello, () => save(state)); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); save(state); }
  else if (Date.now() - hiddenAt > TITLE_AFTER) { advance(state, Date.now()); refresh(); title(); }
  else hello();
  if (!document.hidden && rd.kind === '2d' && opt('draw', 'gl') === 'gl') useRenderer('gl');   // WebGL が落ちていたら、もどったときにやりなおす
});
window.addEventListener('pagehide', () => save(state));
window.addEventListener('resize', resize);
document.addEventListener('gesturestart', (e) => e.preventDefault());   // iPhone のピンチ拡大を止める

let prev = performance.now(), tick = 0, saveTick = 0;
function loop(t) {
  const dt = Math.min(0.1, (t - prev) / 1000); prev = t;
  if ((tick += dt) >= 1) {                 // 1秒ごとに時間を進める
    tick = 0; advance(state, Date.now()); refresh();
    if ((saveTick += 1) >= 30) { saveTick = 0; save(state); }
    if (titleEl.hidden && menuEl.hidden) tips.tick(state, 1);
  }
  if (!titleEl.hidden) { requestAnimationFrame(loop); return; }   // タイトルの間は、タイトルの背景だけ動かす
  const a = performance.now();
  updateScene(sc, dt, state, W, H, Date.now());
  const b = performance.now();
  rd.draw(state, sc, Date.now(), !!perf);
  if (perf) perf.frame(rd, b - a, performance.now() - b, dt);
  requestAnimationFrame(loop);
}

registerSW();
resize();
advance(state, Date.now()); save(state); refresh();
title();
requestAnimationFrame(loop);
