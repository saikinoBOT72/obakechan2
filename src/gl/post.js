// 仕上げ（1回のパス）：場面に光をかける・にじむ光（少ない点で取る）・色の調整・ゆらぎ（ディザ）。
// ほかに、半分の解像度の背景を場面に写すコピーもここ。
import { program, fullscreen, FS_VERT } from './gl.js';

const FINAL = `
in vec2 v_uv; out vec4 o;
uniform sampler2D u_scene, u_light, u_glow;
uniform vec2 u_texel;    // 光の地図の1マス
uniform vec4 u_grade;    // あざやかさ・コントラスト・まわりの暗さ・にじみの強さ
uniform float u_inv, u_t;
void main() {
  vec3 c = texture(u_scene, v_uv).rgb;
  vec3 L = texture(u_light, v_uv).rgb * u_inv;
  vec3 g = texture(u_glow, v_uv).rgb;
  vec3 b = texture(u_glow, v_uv + u_texel * vec2(2.5, 1.)).rgb + texture(u_glow, v_uv + u_texel * vec2(-1., 2.5)).rgb
         + texture(u_glow, v_uv + u_texel * vec2(-2.5, -1.)).rgb + texture(u_glow, v_uv + u_texel * vec2(1., -2.5)).rgb;
  vec3 col = c * L + (g * .55 + b * .25 * .45) * u_grade.w;   // にじむ光：そのままの所と、少し広げた所をまぜる
  float l = dot(col, vec3(.299, .587, .114));
  col = mix(vec3(l), col, u_grade.x);
  col = (col - .5) * u_grade.y + .5;
  vec2 q = v_uv - .5; col *= 1. - u_grade.z * dot(q, q) * 2.;
  col += (fract(sin(dot(gl_FragCoord.xy + u_t, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  o = vec4(col, 1.);
}`;
const COPY = `in vec2 v_uv; out vec4 o; uniform sampler2D u_tex; void main() { o = texture(u_tex, v_uv); }`;

// 時間帯ごとの色の調整：あざやかさ・コントラスト・まわりの暗さ・にじみの強さ
const GRADE = { morning: [1.03, 1.01, 0.06, 1.8], day: [1, 1, 0, 1.8], evening: [1.04, 1.02, 0.12, 1.8], night: [1.05, 1.03, 0.3, 1.8] };

export function createPost(gl) {
  const fin = program(gl, FS_VERT, FINAL), copy = program(gl, FS_VERT, COPY), tri = fullscreen(gl);
  const bind = (i, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, i); };
  return {
    copy(tex) { gl.useProgram(copy.p); bind(0, tex, copy.u.u_tex); gl.disable(gl.BLEND); tri.draw(); gl.enable(gl.BLEND); },
    final(scene, light, sky, t) {
      gl.useProgram(fin.p); const u = fin.u, [lw, lh] = light.size, gr = GRADE[sky];
      bind(0, scene, u.u_scene); bind(1, light.light, u.u_light); bind(2, light.glow, u.u_glow);
      gl.uniform2f(u.u_texel, 1 / lw, 1 / lh); gl.uniform4f(u.u_grade, gr[0], gr[1], gr[2], gr[3]);
      gl.uniform1f(u.u_inv, 1 / light.scale); gl.uniform1f(u.u_t, t % 100);
      gl.disable(gl.BLEND); tri.draw(); gl.enable(gl.BLEND);
    },
  };
}
