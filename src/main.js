// 起動とループ：読みこみ → 時間を進める → 毎フレーム描く。タッチとボタンをおせわにつなぐ。
import { newState, advance, act, isSad } from './core/state.js';
import { load, save } from './core/store.js';
import { createScene, updateScene, drawScene, hitScene, react, say, dirtPos } from './render/scene.js';
import { createHud } from './ui/hud.js';
import { createActions } from './ui/actions.js';
import { line, helloKey } from './ui/lines.js';
import { showTitle } from './ui/title.js';
import { registerSW } from './core/update.js';

const cv = document.getElementById('cv'), g = cv.getContext('2d');
let W = 0, H = 0;
function resize() {
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  W = r.width; H = r.height;
  cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  g.setTransform(d, 0, 0, d, 0, 0);
}

const state = load() || newState(Date.now());
const sc = createScene();
const hud = createHud(document.getElementById('hud'));
const bar = createActions(document.getElementById('actions'), (a) => doAct(a));

function refresh() { hud.update(state, Date.now()); bar.update(state); }

function doAct(a, arg) {
  // きれいにする場所は、消える前に覚えておく
  const spots = a === 'clean' ? (arg == null ? state.dirt : [state.dirt[arg]]).map((d) => dirtPos(d, W, H)) : null;
  const r = act(state, a, Date.now(), 'p1', arg);
  react(sc, r, W, H, spots);
  say(sc, line(r));
  save(state); refresh();
}

function hello() {
  advance(state, Date.now());
  say(sc, line(helloKey(state, isSad(state))), 3);
  save(state); refresh();
}

cv.addEventListener('pointerdown', (e) => {
  const r = cv.getBoundingClientRect();
  const h = hitScene(sc, state, e.clientX - r.left, e.clientY - r.top, W, H);
  if (h && h.dirt != null) doAct('clean', h.dirt);
  else if (h === 'obake') doAct('pet');
});
const TITLE_AFTER = 30 * 60e3;   // これより長く閉じていたら、もどったときタイトルから
let hiddenAt = 0;
function title() { showTitle(document.getElementById('title'), hello, () => save(state)); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); save(state); }
  else if (Date.now() - hiddenAt > TITLE_AFTER) { advance(state, Date.now()); refresh(); title(); }
  else hello();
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
  }
  updateScene(sc, dt, state, W, H);
  drawScene(g, W, H, state, sc, Date.now());
  requestAnimationFrame(loop);
}

registerSW();
resize();
advance(state, Date.now()); save(state); refresh();
title();
requestAnimationFrame(loop);
