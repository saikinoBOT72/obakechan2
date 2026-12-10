// 光の粒（GPU の点）：星（位置は最初に1回だけ送り、またたきとカメラのずれはシェーダーで計算）と、ほたるの芯。
import { program, stat } from './gl.js';
import { star, STAR_N } from '../render/sky.js';

const VS = `
layout(location=0) in vec4 a_p;   // 星：x0, y, 半径, 速さ ／ ふつう：x, y, 半径, 透明度
layout(location=1) in vec4 a_c;   // 色 rgb, 番号（星のまたたきのずれ）
uniform vec2 u_res; uniform float u_px, u_star, u_t, u_cam;
out vec4 v_c; out float v_a; out float v_r;
void main() {
  vec2 p = a_p.xy; float a = a_p.w;
  if (u_star > .5) { p.x = mod(a_p.x - u_cam * .02, u_res.x); a = .45 + .55 * abs(sin(u_t * a_p.w + a_c.w)); }
  gl_Position = vec4(p.x / u_res.x * 2. - 1., 1. - p.y / u_res.y * 2., 0., 1.);
  v_r = a_p.z * u_px; gl_PointSize = v_r * 2. + 2.;
  v_c = a_c; v_a = a;
}`;
const FS = `
in vec4 v_c; in float v_a; in float v_r; out vec4 o;
void main() {
  float d = length(gl_PointCoord * 2. - 1.) * (v_r + 1.);   // 中心からのピクセル
  float a = (1. - smoothstep(v_r - .5, v_r + .5, d)) * v_a;
  o = vec4(v_c.rgb, 1.) * a;
}`;

export function createPoints(gl) {
  const prog = program(gl, VS, FS);
  const mk = () => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.bindVertexArray(null);
    return { vao, buf, n: 0 };
  };
  const stars = mk(), dyn = mk(), data = new Float32Array(256 * 8);
  let starKey = '', n = 0;
  const draw = (g, isStar, u) => {
    gl.useProgram(prog.p);
    gl.uniform2f(prog.u.u_res, u.W, u.H); gl.uniform1f(prog.u.u_px, u.px); gl.uniform1f(prog.u.u_star, isStar ? 1 : 0);
    gl.uniform1f(prog.u.u_t, u.t || 0); gl.uniform1f(prog.u.u_cam, u.cam || 0);
    gl.bindVertexArray(g.vao); gl.drawArrays(gl.POINTS, 0, g.n); gl.bindVertexArray(null); stat.draws++;
  };
  return {
    // 星を描く（画面の大きさが変わったときだけ位置を送りなおす）
    stars(L, u) {
      const key = `${L.W}x${L.H}`;
      if (key !== starKey) {
        starKey = key; const a = new Float32Array(STAR_N * 8);
        for (let i = 0; i < STAR_N; i++) { const s = star(L, i); a.set([s.x0, s.y, s.r, s.sp, 1, 0.965, 0.784, i], i * 8); }
        gl.bindBuffer(gl.ARRAY_BUFFER, stars.buf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); stat.bytes += a.byteLength; stars.n = STAR_N;
      }
      draw(stars, true, u);
    },
    put(x, y, r, a, col) { if (n < 256) { data.set([x, y, r, a, col[0], col[1], col[2], 0], n * 8); n++; } },
    flush(u) {
      if (!n) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, dyn.buf); const sub = data.subarray(0, n * 8);
      gl.bufferData(gl.ARRAY_BUFFER, sub, gl.STREAM_DRAW); stat.bytes += sub.byteLength; dyn.n = n;
      draw(dyn, false, u); n = 0;
    },
  };
}
