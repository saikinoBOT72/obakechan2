// 帯（タイル）：丘と草地は動かないので、横に区切った「帯」の絵にして使い回す。
// 画面に入る帯だけ作って送る。先読みの帯は1フレーム1本まで。
// 丘：x = w − cam×par（平行に動くだけ）。草地：帯は「ワールドの横位置 × 画面の高さ」で持ち、遠近法はシェーダーで計算。
import { program, texture, stat } from './gl.js';
import { KMAX } from './atlas.js';
import { hillLayers, hillTop, drawHillSpan, landItems, drawItem, HORIZON_W } from '../render/world.js';
import { perspK } from '../render/view.js';
import { C } from '../render/style.js';

const TW = 256, M = 4;   // 帯の幅（px）・となりと重ねる幅

// 頂点：a_c.x 左右（0/1）、a_c.y 段（0 帯の上・1 地平線・2 画面の下）。
// 草地の帯は、地平線から下で手前ほど広がる台形にぴったり合わせて描く（むだに塗らない）
const VS = `
in vec2 a_c; uniform vec4 u_box; uniform vec2 u_res, u_core; uniform vec4 u_t, u_v; uniform float u_persp; out vec2 v_css;
void main() {
  vec2 p = vec2(mix(u_box.x, u_box.z, a_c.x), a_c.y < .5 ? u_box.y : u_box.w);
  if (u_persp > .5) {
    float k = a_c.y < 1.5 ? .65 : 1.15, c = a_c.x < .5 ? u_core.x : u_core.y;
    p = vec2(u_v.w * .5 + (c - u_v.x) * k + (a_c.x - .5) * 2., a_c.y < .5 ? u_t.z : a_c.y < 1.5 ? u_v.y : u_v.z);
  }
  v_css = p;
  gl_Position = vec4(p.x / u_res.x * 2. - 1., 1. - p.y / u_res.y * 2., 0., 1.);
}`;
const FS = `
in vec2 v_css; uniform sampler2D u_tex; uniform float u_persp;
uniform vec4 u_t;      // 絵のはし（座標の始め・終わり）・上・下
uniform vec2 u_core;   // この帯が受けもつ座標
uniform vec4 u_v;      // 丘：cam×par ／ 草地：cam, 地平線の y, 画面の高さ, 画面の幅
out vec4 o;
void main() {
  float c = v_css.x + u_v.x;
  if (u_persp > .5) {
    float k = .65 + .5 * clamp((v_css.y - u_v.y) / (u_v.z - u_v.y), 0., 1.);
    c = u_v.x + (v_css.x - u_v.w * .5) / k;
  }
  if (c < u_core.x || c >= u_core.y) discard;
  o = texture(u_tex, vec2((c - u_t.x) / (u_t.y - u_t.x), (v_css.y - u_t.z) / (u_t.w - u_t.z)));
}`;

export function createTiles(gl, L, rs) {
  const prog = program(gl, VS, FS), vao = gl.createVertexArray();
  gl.bindVertexArray(vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1, 0, 2, 1, 2]), gl.STATIC_DRAW);
  const lc = gl.getAttribLocation(prog.p, 'a_c'); gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  // 丘の下のはしは地平線まで（その下は草地のグラデーション。地平線の線がつなぎ目をかくす）
  const hills = hillLayers(L).map((h) => ({ ...h, top: hillTop(L, h) - 4, bot: L.groundTop + 1, dens: rs, persp: false }));
  const ground = { top: L.groundTop - 30 * L.s, bot: L.H, dens: rs * KMAX, persp: true };
  const cache = new Map();
  let built = 0;

  // 帯を1本作る
  function build(layer, i) {
    const c0 = i * TW - M, c1 = (i + 1) * TW + M, vd = layer.persp ? rs : layer.dens;
    const w = Math.ceil((c1 - c0) * layer.dens), h = Math.ceil((layer.bot - layer.top) * vd);
    if (!layer.cv) { layer.cv = document.createElement('canvas'); layer.cv.width = w; layer.cv.height = h; }   // 下書き用（層ごとに同じ大きさ）
    const sg = layer.cv.getContext('2d');
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, w, h);
    if (!layer.persp) {
      sg.setTransform(layer.dens, 0, 0, vd, -c0 * layer.dens, -layer.top * vd);
      drawHillSpan(sg, L, layer, c0, c1, layer.bot);
    } else {
      sg.fillStyle = C.LINE; sg.fillRect(0, (L.groundTop - layer.top - HORIZON_W / 2) * rs, w, HORIZON_W * rs);
      for (const it of landItems(L)) {
        const ext = it.r * L.s * it.z;
        if (it.u + ext < c0 || it.u - ext > c1) continue;
        const k = perspK(L, it.y);
        sg.setTransform(layer.dens / k, 0, 0, rs, (it.u - c0) * layer.dens, (it.y - layer.top) * rs);
        drawItem(sg, L, it, 0, 0, k);
      }
    }
    const t = texture(gl, w, h, layer.cv);
    built++;
    return { tex: t, c0, c1, used: 0 };
  }

  function get(layer, li, i, need) {
    const key = li + ':' + i; let t = cache.get(key);
    if (!t && need) { t = build(layer, i); cache.set(key, t); }
    return t;
  }

  // 画面に入る帯の番号
  const span = (a, b) => { const r = []; for (let i = Math.floor(a / TW); i <= Math.floor(b / TW); i++) r.push(i); return r; };
  const groundRange = (cam) => [cam - L.W / 2 / 0.65, cam + L.W / 2 / 0.65];
  const hillRange = (cam, h) => [cam * h.par - 10, cam * h.par + L.W + 16];

  function draw(layer, li, t, cam) {
    const u = prog.u;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.uniform4f(u.u_t, t.c0, t.c1, layer.top, layer.bot); gl.uniform2f(u.u_core, t.c0 + M, t.c1 - M);
    if (layer.persp) gl.uniform4f(u.u_v, cam, L.groundTop, L.H, L.W);
    else {
      const off = cam * layer.par;
      gl.uniform4f(u.u_box, t.c0 + M - off, layer.top, t.c1 - M - off, layer.bot);
      gl.uniform4f(u.u_v, off, 0, 0, 0);
    }
    gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 6); stat.draws++;
  }

  function layerPass(layer, li, range, cam) {
    gl.useProgram(prog.p); gl.uniform1i(prog.u.u_tex, 0); gl.uniform2f(prog.u.u_res, L.W, L.H); gl.uniform1f(prog.u.u_persp, layer.persp ? 1 : 0);
    for (const i of span(range[0], range[1])) { const t = get(layer, li, i, true); if (t) draw(layer, li, t, cam); }
    gl.bindVertexArray(null);
  }

  return {
    get built() { return built; },
    hills(cam) { hills.forEach((h, li) => layerPass(h, li, hillRange(cam, h), cam)); },
    ground(cam) { layerPass(ground, 9, groundRange(cam), cam); },
    // 先読み：となりの帯を1本だけ作る。遠くの帯は捨てる
    prefetch(cam) {
      const want = [[ground, 9, groundRange(cam)], ...hills.map((h, li) => [h, li, hillRange(cam, h)])];
      for (const [layer, li, [a, b]] of want) {
        for (const i of [Math.floor(a / TW) - 1, Math.floor(b / TW) + 1]) if (!cache.has(li + ':' + i)) { get(layer, li, i, true); return; }
      }
      if (cache.size > 24) for (const [key, t] of cache) {
        const [li, i] = key.split(':').map(Number), layer = li === 9 ? ground : hills[li], [a, b] = li === 9 ? groundRange(cam) : hillRange(cam, layer);
        if (i < Math.floor(a / TW) - 2 || i > Math.floor(b / TW) + 2) { gl.deleteTexture(t.tex); cache.delete(key); }
      }
    },
    free() { for (const t of cache.values()) gl.deleteTexture(t.tex); cache.clear(); [ground, ...hills].forEach((l) => { if (l.cv) l.cv.width = l.cv.height = 1; }); },
  };
}
