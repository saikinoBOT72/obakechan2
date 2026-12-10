// アトラスの絵を GPU で動かして描く。毎フレーム渡すのは位置・回転・大きさ・色（透明度）だけ。
import { program, batch } from './gl.js';

const VS = `
in vec2 a_c; in vec4 a_rect; in vec4 a_xf; in vec4 a_uv; in vec4 a_col;
uniform vec2 u_res;
out vec2 v_uv; out vec4 v_col;
void main() {
  vec2 l = a_c * a_rect.zw + a_xf.yz;                       // 四角の角（支点からの位置）
  float c = cos(a_xf.x), s = sin(a_xf.x);
  vec2 p = a_rect.xy + vec2(c * l.x - s * l.y, s * l.x + c * l.y);
  gl_Position = vec4(p.x / u_res.x * 2. - 1., 1. - p.y / u_res.y * 2., 0., 1.);
  v_uv = mix(a_uv.xy, a_uv.zw, a_c * .5 + .5);
  v_col = a_col;
}`;
const FS = `
in vec2 v_uv; in vec4 v_col; uniform sampler2D u_tex; out vec4 o;
void main() { vec4 t = texture(u_tex, v_uv); o = vec4(t.rgb * v_col.rgb, t.a) * v_col.a; }`;

export function createSprites(gl) {
  const prog = program(gl, VS, FS);
  const b = batch(gl, prog, [['a_rect', 4], ['a_xf', 4], ['a_uv', 4], ['a_col', 4]], 1024);
  let tex = null, W = 1, H = 1;
  return {
    // atlas：{ tex, get(name) → { uv:[u0,v0,u1,v1], w, h, ax, ay } }（w,h：css px、ax,ay：支点）
    begin(atlas, w, h) { tex = atlas; W = w; H = h; },
    // 絵 e を (x, y) に置く。支点まわりに rot 回転、sx・sy 倍。col：[r,g,b]（かけ算）、a：透明度
    put(e, x, y, o = {}) {
      if (!e) return;
      const sx = (o.sx ?? o.s ?? 1) * (o.flip ? -1 : 1), sy = o.sy ?? o.s ?? 1, c = o.col || [1, 1, 1];
      const hw = e.w / 2 * sx, hh = e.h / 2 * sy, ox = (e.w / 2 - e.ax) * sx, oy = (e.h / 2 - e.ay) * sy;
      b.push(x, y, hw, hh, o.rot || 0, ox, oy, 0, e.uv[0], e.uv[1], e.uv[2], e.uv[3], c[0], c[1], c[2], o.a ?? 1);
    },
    flush() {
      b.flush((u) => {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.tex);
        gl.uniform1i(u.u_tex, 0); gl.uniform2f(u.u_res, W, H);
      });
    },
  };
}
