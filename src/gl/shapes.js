// 絵を送らずシェーダーで直接描く形：たてのグラデ・だ円・輪・角丸の四角・太い線（先が消える）・光のにじみ。
import { program, batch } from './gl.js';

export const SH = { ELL: 0, RING: 1, RRECT: 2, VGRAD: 3, GLOW: 4, STREAK: 5 };

const VS = `
in vec2 a_c; in vec4 a_rect; in vec4 a_xf; in vec4 a_col; in vec4 a_col2;
uniform vec2 u_res;
out vec2 v_l; out vec2 v_wh; out vec4 v_xf; out vec4 v_col; out vec4 v_col2;
void main() {
  vec2 l = a_c * a_rect.zw;
  float c = cos(a_xf.x), s = sin(a_xf.x);
  vec2 p = a_rect.xy + vec2(c * l.x - s * l.y, s * l.x + c * l.y);
  gl_Position = vec4(p.x / u_res.x * 2. - 1., 1. - p.y / u_res.y * 2., 0., 1.);
  v_l = a_c; v_wh = a_rect.zw; v_xf = a_xf; v_col = a_col; v_col2 = a_col2;
}`;
const FS = `
in vec2 v_l; in vec2 v_wh; in vec4 v_xf; in vec4 v_col; in vec4 v_col2;
uniform float u_px;   // 1 css px が描き先で何ピクセルか（ふちのなめらかさ用）
out vec4 o;
void main() {
  int type = int(v_xf.y + .5);
  vec4 col = v_col; float a = 1.;
  float aa = 1. / max(u_px, .5);
  if (type == 0 || type == 1) {                       // だ円・輪（ふちは 1px でなめらかに）
    vec2 q = v_l * v_wh; float r = length(v_l), e = (r - 1.) * min(v_wh.x, v_wh.y);
    a = 1. - smoothstep(-aa, aa, e);
    if (type == 1) a *= smoothstep(-aa, aa, e + v_xf.z);
  } else if (type == 2) {                             // 角丸の四角（z：角の半径 px）
    vec2 q = abs(v_l * v_wh) - (v_wh - v_xf.z);
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - v_xf.z;
    a = 1. - smoothstep(-aa, aa, d);
  } else if (type == 3) {                             // 上 col → 下 col2
    col = mix(v_col, v_col2, v_l.y * .5 + .5);
  } else if (type == 4) {                             // まん中から外へ消える光
    a = clamp(1. - length(v_l), 0., 1.);
  } else if (type == 5) {                             // 太い線：左はし col → 右はしで消える
    float e = (abs(v_l.y) - 1.) * v_wh.y;
    a = (1. - smoothstep(-aa, aa, e)) * (1. - (v_l.x * .5 + .5));
  }
  o = vec4(col.rgb, 1.) * col.a * a;
}`;

export function createShapes(gl) {
  const prog = program(gl, VS, FS);
  const b = batch(gl, prog, [['a_rect', 4], ['a_xf', 4], ['a_col', 4], ['a_col2', 4]], 512);
  let W = 1, H = 1, px = 1;
  const put = (type, x, y, hw, hh, col, o = {}) => {
    const c2 = o.col2 || col;
    b.push(x, y, hw, hh, o.rot || 0, type, o.p || 0, 0, col[0], col[1], col[2], col[3] ?? 1, c2[0], c2[1], c2[2], c2[3] ?? 1);
  };
  return {
    begin(w, h, pxPerCss) { W = w; H = h; px = pxPerCss; },
    ellipse: (x, y, rx, ry, col) => put(0, x, y, rx, ry, col),
    ring: (x, y, rx, ry, width, col) => put(1, x, y, rx, ry, col, { p: width }),
    rrect: (x, y, w, h, r, col) => put(2, x + w / 2, y + h / 2, w / 2, h / 2, col, { p: r }),
    vgrad: (x, y, w, h, top, bottom) => put(3, x + w / 2, y + h / 2, w / 2, h / 2, top, { col2: bottom }),
    glow: (x, y, r, col) => put(4, x, y, r, r, col),
    // (x1,y1) で明るく (x2,y2) で消える、太さ w の線
    streak(x1, y1, x2, y2, w, col) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) / 2;
      put(5, (x1 + x2) / 2, (y1 + y2) / 2, len, w / 2, col, { rot: Math.atan2(dy, dx) });
    },
    flush() { b.flush((u) => { gl.uniform2f(u.u_res, W, H); gl.uniform1f(u.u_px, px); }); },
  };
}
