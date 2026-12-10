// WebGL の描き手。順番：背景（半分の解像度）→ 場面 → 光の地図（1/4）→ 仕上げ（1回）→ 上にのせる物。
// 作れないとき（WebGL2 がない・シェーダーが通らない）は null を返す → 2D 版を使う。
import { createContext, target, freeTarget, useTarget, stat, rgb } from './gl.js';
import { createSprites } from './sprites.js';
import { createShapes } from './shapes.js';
import { createPoints } from './points.js';
import { createAtlas } from './atlas.js';
import { createTiles } from './tiles.js';
import { createLight } from './light.js';
import { createPost } from './post.js';
import { backdrop, skyFront, mist, sceneBody, lights, overlay } from './compose.js';
import { layout } from '../render/view.js';
import { obakePos, obakeLook, leaves } from '../render/scene.js';
import { TINT } from '../render/sky.js';
import { skyOf } from '../core/time.js';

const BG = 0.5;   // 背景（空と草地のグラデーション）は半分の解像度
const AMBIENT = { morning: rgb(TINT.morning), day: [1, 1, 1], evening: rgb(TINT.evening), night: rgb(TINT.night) };

export function createGL(canvas, onLost) {
  const gl = createContext(canvas); if (!gl) return null;
  let spr, shp, pts, lit, post;
  try { spr = createSprites(gl); shp = createShapes(gl); pts = createPoints(gl); lit = createLight(gl); post = createPost(gl); }
  catch (e) { console.warn('WebGL をあきらめて 2D で描きます', e); return null; }
  let W = 1, H = 1, rs = 1, L = null, A = null, tiles = null, sceneT = null, bgT = null, lost = false;
  const perf = { compose: 0, upload: 0, post: 0, gpu: 0, bytes: 0, draws: 0, tiles: 0 };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; onLost && onLost(); });

  return {
    kind: 'gl', canvas, perf, gl, atlas: () => A,
    resize(w, h, r) {
      if (lost) return;
      W = w; H = h; rs = r; L = layout(W, H);
      canvas.width = Math.round(W * rs); canvas.height = Math.round(H * rs);
      if (A) A.free(); if (tiles) tiles.free(); freeTarget(gl, sceneT); freeTarget(gl, bgT);
      A = createAtlas(gl, L, rs); tiles = createTiles(gl, L, rs);
      sceneT = target(gl, canvas.width, canvas.height); bgT = target(gl, canvas.width * BG, canvas.height * BG);
      lit.resize(canvas.width, canvas.height);
    },
    draw(state, sc, now, measure) {
      if (lost || !L) return;
      stat.bytes = 0; stat.draws = 0; stat.upMs = 0;
      const t0 = performance.now(), sky = skyOf(now), night = sky === 'night', cam = sc.cam, p = obakePos(sc, W, H);
      const f = { L, A, spr, shp, pts, lit, sc, state, p, o: obakeLook(sc, state, p), lv: leaves(sc, state, W, H), sky, night, cam, t: sc.t,
        u: { W, H, px: rs } };
      const built0 = tiles.built;
      // 背景（半分の解像度）
      useTarget(gl, bgT); shp.begin(W, H, rs * BG); backdrop(f);
      // 場面
      useTarget(gl, sceneT); post.copy(bgT.tex);
      spr.begin(A, W, H); shp.begin(W, H, rs);
      skyFront(f); tiles.hills(cam); tiles.ground(cam); mist(f);
      sceneBody(f);
      const t1 = performance.now(), up1 = stat.upMs;
      // 光の地図と仕上げ
      const occ = lights(f); lit.draw(L, cam, AMBIENT[sky], occ);
      useTarget(gl, null, canvas.width, canvas.height); post.final(sceneT.tex, lit, sky, sc.t);
      overlay(f);
      const t2 = performance.now(), up2 = stat.upMs;
      tiles.prefetch(cam);   // 先読みの帯（作るのは組み立てに数える）
      const t3 = performance.now();
      if (measure) { gl.finish(); perf.gpu = performance.now() - t3; }
      perf.upload = stat.upMs; perf.compose = (t1 - t0 - up1) + (t3 - t2 - (stat.upMs - up2)); perf.post = t2 - t1 - (up2 - up1);
      perf.bytes = stat.bytes; perf.draws = stat.draws; perf.tiles = tiles.built - built0;
    },
  };
}
