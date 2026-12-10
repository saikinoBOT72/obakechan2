// 光の地図：画面の 1/4 の大きさで、光（かけ算）とにじむ光（足し算）を1回で描く（描き先2枚）。
// 地面の光だまりは「地面の上の 3D の位置」で計算するので、奥ほどつぶれた形になる。
// 影：近い光だけ（castShadow）、おばけちゃんを丸い玉として、地面に落ちる影を計算する。
import { program, batch } from './gl.js';
import { perspK } from '../render/view.js';

export const DEPTH = 1800;   // 奥行きの換算：画面の大きさ k の所は、目から DEPTH / k はなれている（大きいほど地面がねて見える）

const VS = `
in vec2 a_c; in vec4 a_box; in vec4 a_halo; in vec4 a_pos; in vec4 a_col; in vec4 a_gcol;
uniform vec2 u_res;
out vec2 v_css; out vec4 v_halo; out vec4 v_pos; out vec4 v_col; out vec4 v_gcol;
void main() {
  vec2 p = mix(a_box.xy, a_box.zw, a_c * .5 + .5); v_css = p;
  gl_Position = vec4(p.x / u_res.x * 2. - 1., 1. - p.y / u_res.y * 2., 0., 1.);
  v_halo = a_halo; v_pos = a_pos; v_col = a_col; v_gcol = a_gcol;
}`;
const FS = `
in vec2 v_css; in vec4 v_halo; in vec4 v_pos; in vec4 v_col; in vec4 v_gcol;
uniform vec4 u_v;     // cam, 地平線の y, 画面の高さ, 画面の幅
uniform vec4 u_occ;   // おばけちゃんの玉：X, 奥行き, 高さ, 半径
uniform float u_scale, u_depth;
layout(location=0) out vec4 o_light; layout(location=1) out vec4 o_glow;
void main() {
  vec3 light = vec3(0.);
  if (v_css.y > u_v.y && v_pos.w > 0.) {
    float k = .65 + .5 * clamp((v_css.y - u_v.y) / (u_v.z - u_v.y), 0., 1.);
    vec3 P = vec3(u_v.x + (v_css.x - u_v.w * .5) / k, u_depth / k, 0.);
    vec3 d = v_pos.xyz - P; float f = max(0., 1. - dot(d, d) / (v_pos.w * v_pos.w)); f *= f;
    if (v_col.w > .5 && f > 0.) {
      float t = clamp(dot(u_occ.xyz - P, d) / dot(d, d), 0., 1.);
      float dd = length(P + d * t - u_occ.xyz);
      f *= mix(.2, 1., smoothstep(u_occ.w * .55, u_occ.w * 1.25, dd));
    }
    light = v_col.rgb * f;
  }
  float h = v_halo.w * clamp(1. - length(v_css - v_halo.xy) / v_halo.z, 0., 1.);
  o_light = vec4(light * u_scale, 0.); o_glow = vec4(v_gcol.rgb * h, 0.);
}`;

export function createLight(gl) {
  const prog = program(gl, VS, FS);
  const b = batch(gl, prog, [['a_box', 4], ['a_halo', 4], ['a_pos', 4], ['a_col', 4], ['a_gcol', 4]], 64);
  let fb = null, tl = null, tg = null, w = 0, h = 0;
  const mk = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (gl.hf) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  return {
    get scale() { return gl.hf ? 1 : 0.5; },   // 明るさ 1 より上を持てない形式なら、半分にして持つ
    get light() { return tl; }, get glow() { return tg; }, get size() { return [w, h]; },
    resize(pw, ph) {
      if (fb) { gl.deleteFramebuffer(fb); gl.deleteTexture(tl); gl.deleteTexture(tg); }
      w = Math.max(1, Math.round(pw / 4)); h = Math.max(1, Math.round(ph / 4));
      tl = mk(); tg = mk(); fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tl, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, tg, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok && gl.hf) { gl.hf = false; this.resize(pw, ph); }   // 小数の形式に描けない端末は、ふつうの形式でやりなおす
    },
    // 光を1つ足す。q：{ x, y（光の元の画面位置）, X, H（地面の上の高さ）, k（光の元の足もとの遠近）, R（光だまりの半径）,
    //   col（光の色×強さ）, halo（にじみの半径 px）, ha（にじみの強さ）, gcol（にじみの色）, shadow }
    add(L, cam, q) {
      let x0 = q.x - q.halo, x1 = q.x + q.halo, y0 = q.y - q.halo, y1 = q.y + q.halo;
      const D = DEPTH / q.k;
      if (q.R > 0) {   // 光だまりの届く範囲（地面の上）
        const kf = Math.max(0.65, DEPTH / (D + q.R)), kn = Math.min(1.15, DEPTH / Math.max(1, D - q.R));
        const yOf = (k) => L.groundTop + (k - 0.65) / 0.5 * (L.H - L.groundTop);
        y0 = Math.min(y0, yOf(kf)); y1 = Math.max(y1, yOf(kn) + 2);
        const xs = [q.X - q.R, q.X + q.R].flatMap((X) => [kf, kn].map((k) => L.W / 2 + (X - cam) * k));
        x0 = Math.min(x0, ...xs); x1 = Math.max(x1, ...xs);
      }
      x0 = Math.max(0, x0); x1 = Math.min(L.W, x1); y0 = Math.max(0, y0); y1 = Math.min(L.H, y1);
      if (x0 >= x1 || y0 >= y1) return;
      const c = q.col || [0, 0, 0], gc = q.gcol || [1, 1, 1];
      b.push(x0, y0, x1, y1, q.x, q.y, q.halo || 1, q.ha || 0, q.X, D, q.H, q.R || 0, c[0], c[1], c[2], q.shadow ? 1 : 0, gc[0], gc[1], gc[2], 0);
    },
    // ambient：まわりの明るさ [r,g,b]。occ：おばけちゃんの玉 [X, 奥行き, 高さ, 半径]
    draw(L, cam, ambient, occ) {
      const scale = gl.hf ? 1 : 0.5; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h);
      gl.clearBufferfv(gl.COLOR, 0, [ambient[0] * scale, ambient[1] * scale, ambient[2] * scale, 1]);
      gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]);
      gl.blendFunc(gl.ONE, gl.ONE);
      b.flush((u) => {
        gl.uniform2f(u.u_res, L.W, L.H); gl.uniform4f(u.u_v, cam, L.groundTop, L.H, L.W);
        gl.uniform4f(u.u_occ, occ[0], occ[1], occ[2], occ[3]); gl.uniform1f(u.u_scale, scale); gl.uniform1f(u.u_depth, DEPTH);
      });
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
  };
}

// 画面の y にある地面の、奥行きの換算値
export const depthAt = (L, y) => DEPTH / perspK(L, y);
