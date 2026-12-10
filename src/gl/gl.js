// WebGL の土台：シェーダー・テクスチャ・描き先（FBO）・まとめ描き（インスタンス）・送った量の計測。
// 色はすべて「アルファをかけた後の色」（premultiplied）であつかう。
export const stat = { bytes: 0, draws: 0, upMs: 0 };   // 1フレームで GPU に送った量（バイト）・描いた回数・送るのにかかった時間
const now = () => performance.now();

export function createContext(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'low-power' });
  if (!gl) return null;
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.hf = !!gl.getExtension('EXT_color_buffer_half_float') || !!gl.getExtension('EXT_color_buffer_float');
  return gl;
}

const HEAD = '#version 300 es\nprecision highp float;\n';
// シェーダーを作る。{ p, u: { 名前: 場所 } }
export function program(gl, vs, fs) {
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, HEAD + src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, name); }
  return { p, u };
}

// テクスチャ。src が canvas ならその絵を送る。null なら空で作る
export function texture(gl, w, h, src = null, o = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  const f = o.nearest ? gl.NEAREST : gl.LINEAR, wrap = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (o.half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else if (src) { const t0 = now(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); stat.bytes += w * h * 4; stat.upMs += now() - t0; }
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  return t;
}
// テクスチャの一部を canvas の絵でおきかえる
export function subUpload(gl, t, x, y, src) {
  const t0 = now(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, src);
  stat.bytes += src.width * src.height * 4; stat.upMs += now() - t0;
}

// 描き先（画面の外の絵）。half：明るさを 1 より大きく持てる形式（使えれば）
export function target(gl, w, h, half = false) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const tex = texture(gl, w, h, null, { half: half && gl.hf }), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fb, tex, w, h };
}
export function useTarget(gl, t, W, H) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
  gl.viewport(0, 0, t ? t.w : W, t ? t.h : H);
}
export function freeTarget(gl, t) { if (t) { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); } }

// まとめ描き：四角を1回の命令でたくさん描く。layout：[['a_名前', 数], ...]（1つ分の数字の並び）
export function batch(gl, prog, layout, max = 2048) {
  const vao = gl.createVertexArray(), stride = layout.reduce((a, l) => a + l[1], 0);
  gl.bindVertexArray(vao);
  const corner = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corner);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const lc = gl.getAttribLocation(prog.p, 'a_c'); gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 2, gl.FLOAT, false, 0, 0);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  let off = 0;
  for (const [name, n] of layout) {
    const loc = gl.getAttribLocation(prog.p, name);
    if (loc >= 0) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride * 4, off * 4); gl.vertexAttribDivisor(loc, 1); }
    off += n;
  }
  gl.bindVertexArray(null);
  const data = new Float32Array(max * stride);
  const b = {
    n: 0, stride, data, max,
    push(...v) { if (b.n >= max) return; data.set(v, b.n * stride); b.n++; },
    // ためた分を描く。before：シェーダーを使う前の準備（uniform など）
    flush(before) {
      if (!b.n) return;
      gl.useProgram(prog.p); if (before) before(prog.u);
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      const t0 = now(), sub = data.subarray(0, b.n * stride); gl.bufferData(gl.ARRAY_BUFFER, sub, gl.STREAM_DRAW);
      stat.bytes += sub.byteLength; stat.draws++; stat.upMs += now() - t0;
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n);
      gl.bindVertexArray(null); b.n = 0;
    },
  };
  return b;
}

// 画面いっぱいの三角形1枚（仕上げ・コピー用）
export function fullscreen(gl) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return { draw() { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); stat.draws++; } };
}
export const FS_VERT = 'layout(location=0) in vec2 a_p; out vec2 v_uv; void main(){ v_uv = a_p * .5 + .5; gl_Position = vec4(a_p, 0., 1.); }';

// 色 '#rrggbb' → [r, g, b]（0〜1）
export function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
