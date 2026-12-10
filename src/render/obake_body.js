/* おばけちゃんの素体（見た目だけ）＋基本の赤いしましまマフラー。おばけじゃんぴんぐの Kabe.ghost から取り出したもの。
   着せ替え・ポーズ・動きは入れていない（立って右を向いた止め絵）。表情は目だけ切りかえられる。canvas 2D だけで動く。

   使い方：
     drawObake(ctx, 100, 100, 3);        // (x, y) が体のまん中、3 倍の大きさ、右向き
     drawObake(ctx, 100, 100, 3, -1);    // 左向き
     drawObake(ctx, 100, 100, 3, 1, 'happy');   // 表情：normal / happy（^ ^）/ sleep（とじた目）/ squeeze（> <）
     drawObake(ctx, 100, 100, 3, 1, 'normal', { t: 秒, sway: 1〜3 });   // マフラーのしっぽをゆらす（sway：歩くと大きく）

   大きさ 1 のとき：体の幅 約23（手をふくむ）・高さ 約27。頭のてっぺんは y - 12.5、すその山の下は y + 13.6 くらい。
   マフラーのしっぽは体の左うしろ（右を向いているとき）へ、x - 18 くらいまで垂れる。

   描く順番（下から）：マフラーのしっぽ → 後ろの手 → 体 → すその内側の影 → 頭の光 → 目 → ほっぺ → 首のマフラー（帯と結び目） → 前の手 */
export function drawObake(g, x, y, scale, face, expr, anim) {
  scale = scale || 1; face = face || 1;

  // ---------- 色 ----------
  var BODY = '#ffffff';     // 体
  var SHADE = '#e3ddef';    // 体の影（右下に残る色）
  var LINE = '#2b2235';     // 縁取り・目
  var CHEEK = '#ffc4d0';    // ほっぺ
  var SCARF = '#e5463f';    // マフラー（赤）
  var SCARF_SHADE = '#b3302b';
  var SCARF_STRIPE = '#ffe3df';

  // ---------- 体の形（単位は大きさ 1 のときの px） ----------
  var TOP = -12.5;          // 頭のてっぺん
  var HALF = 10;            // 体の幅の半分
  var SHOULDER = 11.5;      // 頭のてっぺんから肩（横がまっすぐになる所）まで
  var FLARE = 1.6;          // すそが外へ広がる分
  var HEM = 10;             // すその高さ（山のつけ根）
  var WAVES = 3;            // すその丸い山の数
  var AMP = 2.4;            // 山の高さ（×1.5 で使う）
  var HAND = 2.1;           // 手の丸の半径
  var HANDS = [[-8.5, 4], [8.5, 4]];      // 後ろの手・前の手
  var EYES = [[2.2, -4.2], [6.6, -4.4]];  // 目の位置（右を向いている）
  var LOOK = 0.6;                         // 目線（目を右へずらす量）
  var CHEEKS = [[0.2, -1], [8.8, -1.3]];  // ほっぺの位置

  // ---------- マフラーの形 ----------
  var M = { wrapY: 0.8, wrapW: 21, wrapH: 3.6, sag: 2.2, wrapStripes: 5, stripeW: 0.9,   // 首の帯：高さ・幅・太さ・前のたるみ・縦じまの数と太さ
    knotX: -9.6, knotY: 0.9, knotR: 2.5,                                                 // 結び目
    tailX: -8.5, tailY: 1.4, len: 0.62, tailW: 3.4, taper: 0.2, back: 0.75, notch: 1.6, stripes: 2 };   // しっぽ：根元・長さ・太さ・先細り・後ろの1本・はしの切れ込み・横じま
  var TAIL = [[-4, -1], [-11, 2], [-15, 8], [-17, 15], [-16, 21]];   // しっぽの道すじ（立っているとき）
  var T = anim ? anim.t * 0.5 : Math.PI / 5;   // しっぽのゆれの時刻（anim なしは止め絵の形）
  var SW = anim && anim.sway || 1, TR = SW - 1;   // ゆれの大きさ・うしろへなびく分

  // ---------- 描く道具 ----------
  function ell(cx, cy, rx, ry, rot) { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { var A = rgb(a), B = rgb(b); return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * k); }).join(',') + ')'; }
  function alpha(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  // 塗り方の決まり：縁取り（線）→ 中を影の色 → 左上へ off ずらした形をベースの色で（右下に影が残る）
  function solid(path, base, shade, off, lw) {
    path(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = LINE; g.lineWidth = lw * 2; g.stroke();
    g.save(); path(); g.clip(); g.fillStyle = shade; g.fillRect(-400, -400, 800, 800);
    g.translate(-off, -off); path(); g.fillStyle = base; g.fill(); g.restore();
  }
  // 点の並びをなめらかな線に（Catmull-Rom）
  function spline(pts, n) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (var s = 0; s < n; s++) {
        var t = s / n, t2 = t * t, t3 = t2 * t, o = [];
        for (var k = 0; k < 2; k++) o.push(0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
        out.push(o);
      }
    }
    out.push(pts[pts.length - 1]); return out;
  }

  // ---------- 体 ----------
  // 体の線：頭は丸く、横はまっすぐ下りて、すそが外へ少し広がり、丸い山で波打つ
  function bodyPath() {
    var sh = TOP + SHOULDER, x0 = HALF + FLARE, x1 = -(HALF + FLARE);
    g.beginPath(); g.moveTo(0, TOP);
    g.bezierCurveTo(HALF * 0.8, TOP, HALF, sh - 5, HALF, sh);
    g.quadraticCurveTo(HALF, HEM - 3, x0, HEM);
    for (var i = 0; i < WAVES; i++) {   // 丸い山（半円に近い形）
      var a = x0 + (x1 - x0) * i / WAVES, b = x0 + (x1 - x0) * (i + 1) / WAVES, d = AMP * 1.5;
      g.bezierCurveTo(a + (b - a) * 0.02, HEM + d, b - (b - a) * 0.02, HEM + d, b, HEM + (i < WAVES - 1 ? 0.2 : 0));
    }
    g.quadraticCurveTo(-HALF, HEM - 3, -HALF, sh);
    g.bezierCurveTo(-HALF, sh - 5, -HALF * 0.8, TOP, 0, TOP); g.closePath();
  }
  // 手：小さな丸（少しだけ横長）
  function hand(p) { solid(function () { ell(p[0], p[1], HAND, HAND * 0.9); }, BODY, SHADE, 0.5, 1.0); }

  // ---------- マフラー ----------
  // 平たい布（しっぽ1本）：道すじにそって幅をつけ、先は細く、はしは内側へ切れ込む。stripes なら横じまを2本
  function ribbon(pts, w0, base, shade, stripes) {
    var s = spline(pts, 5), L = [], R = [], n = s.length;
    for (var i = 0; i < n; i++) {
      var a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], nx = -(b[1] - a[1]), ny = b[0] - a[0], d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d;
      var w = w0 * (1 - M.taper * i / n); L.push([s[i][0] + nx * w, s[i][1] + ny * w]); R.push([s[i][0] - nx * w, s[i][1] - ny * w]);
    }
    var e = s[n - 1], f = s[n - 2], dx = e[0] - f[0], dy = e[1] - f[1], dl = Math.hypot(dx, dy) || 1;
    var shape = function () {
      g.beginPath(); g.moveTo(L[0][0], L[0][1]); L.forEach(function (p) { g.lineTo(p[0], p[1]); });
      g.lineTo(e[0] - dx / dl * M.notch, e[1] - dy / dl * M.notch);
      for (var j = n - 1; j >= 0; j--) g.lineTo(R[j][0], R[j][1]); g.closePath();
    };
    solid(shape, base, shade, stripes ? 1.1 : 0.6, 1.0);
    if (!stripes) return;
    g.strokeStyle = SCARF_STRIPE; g.lineWidth = 0.8;
    [0.62, 0.78].slice(0, M.stripes).forEach(function (q) { var k = Math.round(q * (n - 1)); g.beginPath(); g.moveTo(L[k][0], L[k][1]); g.lineTo(R[k][0], R[k][1]); g.stroke(); });
  }
  // しっぽ：前の1本（赤・しま）と、後ろの短い1本（影の色）
  function scarfTail() {
    var sx = M.tailX - TAIL[0][0], sy = M.tailY - TAIL[0][1], o = [TAIL[0][0] + sx, TAIL[0][1] + sy];
    var front = TAIL.map(function (p, i) { return [o[0] + (p[0] + sx - o[0]) * M.len + Math.sin(T * 6 + i * 1.3) * 0.15 * i * SW - 0.45 * i * TR, o[1] + (p[1] + sy - o[1]) * M.len + Math.cos(T * 6 + i * 1.1) * 0.2 * i * SW - 0.4 * i * TR]; });
    var back = front.map(function (p, i) { var f = i / (front.length - 1); return [o[0] + (p[0] - o[0]) * M.back + f * 1.2, o[1] + (p[1] - o[1]) * M.back + f * 2.6]; });
    ribbon(back, M.tailW * 0.85, SCARF_SHADE, mix(SCARF_SHADE, '#000000', 0.18), false);
    ribbon(front, M.tailW, SCARF, SCARF_SHADE, true);
  }
  // 首に巻いた帯：体を輪切りにした筒に巻きつける形（前ほど下がり、はしは後ろへ回りこむ）。縦じまははしほど細く。左に結び目
  function scarfWrap() {
    var cx = 0, cy = M.wrapY, w = M.wrapW, h = M.wrapH, R = w / 2, sag = M.sag, N = 14, top = [], bot = [], i, th;
    var yc = function (t) { return cy + sag * Math.cos(t); };
    var hh = function (t) { return h / 2 * (0.82 + 0.18 * Math.cos(t)); };
    for (i = 0; i <= N; i++) { th = -Math.PI / 2 + Math.PI * i / N; top.push([cx + R * Math.sin(th), yc(th) - hh(th)]); bot.push([cx + R * Math.sin(th), yc(th) + hh(th) + Math.sin(th * 7) * 0.12]); }
    var band = function () {
      g.beginPath(); g.moveTo(top[0][0], top[0][1]);
      for (var j = 1; j <= N; j++) g.lineTo(top[j][0], top[j][1]);
      g.quadraticCurveTo(cx + R + 1.3, cy, bot[N][0], bot[N][1]);
      for (j = N - 1; j >= 0; j--) g.lineTo(bot[j][0], bot[j][1]);
      g.quadraticCurveTo(cx - R - 1.3, cy, top[0][0], top[0][1]); g.closePath();
    };
    solid(band, SCARF, SCARF_SHADE, 0.9, 1.0);
    g.save(); band(); g.clip();
    var gr = g.createLinearGradient(cx - R - 1.3, 0, cx + R + 1.3, 0);   // 横へ回りこむほど暗く
    gr.addColorStop(0, alpha(SCARF_SHADE, 0.85)); gr.addColorStop(0.3, alpha(SCARF_SHADE, 0)); gr.addColorStop(0.7, alpha(SCARF_SHADE, 0)); gr.addColorStop(1, alpha(SCARF_SHADE, 0.95));
    g.fillStyle = gr; g.fillRect(cx - R - 2, cy - h - 2, w + 4, h * 2 + sag + 4);
    g.strokeStyle = SCARF_STRIPE; g.lineCap = 'butt';
    for (i = 0; i < M.wrapStripes; i++) {   // 縦じま
      th = -Math.PI / 2 + Math.PI * (i + 0.5) / M.wrapStripes; var c = Math.cos(th), sx = cx + R * Math.sin(th);
      g.globalAlpha = 0.55 + 0.45 * c; g.lineWidth = M.stripeW * (0.25 + 0.75 * c);
      g.beginPath(); g.moveTo(sx, yc(th) - hh(th) - 0.5); g.lineTo(sx, yc(th) + hh(th) + 0.5); g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.7; g.lineCap = 'round'; g.beginPath();   // 上のふちの光
    for (i = 4; i <= N - 4; i++) { th = -Math.PI / 2 + Math.PI * i / N; var tx = cx + R * Math.sin(th), ty = yc(th) - hh(th) + 0.7; if (i === 4) g.moveTo(tx, ty); else g.lineTo(tx, ty); }
    g.stroke(); g.restore();
    var kx = M.knotX, ky = cy + M.knotY, kr = M.knotR;   // 結び目：縦じま1本としわ1本
    var knot = function () { g.beginPath(); g.moveTo(kx - kr, ky - kr * 0.55); g.quadraticCurveTo(kx, ky - kr * 1.25, kx + kr, ky - kr * 0.6);
      g.quadraticCurveTo(kx + kr * 1.25, ky + kr * 0.2, kx + kr * 0.7, ky + kr * 0.95); g.quadraticCurveTo(kx - kr * 0.2, ky + kr * 1.2, kx - kr * 0.9, ky + kr * 0.7);
      g.quadraticCurveTo(kx - kr * 1.3, ky, kx - kr, ky - kr * 0.55); g.closePath(); };
    solid(knot, SCARF, SCARF_SHADE, 0.7, 1.0);
    g.save(); knot(); g.clip();
    g.strokeStyle = SCARF_STRIPE; g.lineWidth = M.stripeW * 0.8; g.beginPath(); g.moveTo(kx + kr * 0.15, ky - kr * 1.3); g.lineTo(kx - kr * 0.05, ky + kr * 1.3); g.stroke();
    g.restore();
    g.strokeStyle = SCARF_SHADE; g.lineWidth = 0.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(kx - kr * 0.55, ky + kr * 0.15); g.quadraticCurveTo(kx - kr * 0.1, ky + kr * 0.55, kx + kr * 0.5, ky + kr * 0.4); g.stroke();
  }

  // ---------- 描く ----------
  g.save(); g.translate(x, y); g.scale(face * scale, scale);
  scarfTail();                                       // マフラーのしっぽ（体の後ろ）
  hand(HANDS[0]);                                    // 後ろの手
  solid(bodyPath, BODY, SHADE, 1.9, 1.15);           // 体
  g.save(); bodyPath(); g.clip(); g.fillStyle = SHADE;   // すその内側の影
  g.beginPath(); g.moveTo(-20, HEM - 1.2); g.quadraticCurveTo(0, HEM - 3, 20, HEM - 1.2); g.lineTo(20, 30); g.lineTo(-20, 30); g.closePath(); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,255,255,0.9)'; ell(-HALF * 0.5, TOP + 4.5, 2.4, 1.3, -0.5); g.fill();   // 頭の光
  g.strokeStyle = LINE; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 1.25;   // 目：たての短い線
  EYES.forEach(function (e, i) {
    var ex = e[0] + LOOK, ey = e[1]; g.beginPath();
    if (expr === 'happy') { g.moveTo(ex - 1.3, ey + 0.7); g.lineTo(ex, ey - 0.9); g.lineTo(ex + 1.3, ey + 0.7); }   // ^ ^
    else if (expr === 'sleep') { g.moveTo(ex - 1.3, ey + 0.2); g.quadraticCurveTo(ex, ey + 1.4, ex + 1.3, ey + 0.2); }   // とじた目
    else if (expr === 'squeeze') { var d = i === 0 ? 1 : -1;   // > <（ぎゅっとつぶった目）
      g.moveTo(ex - 1.1 * d, ey - 1.3); g.lineTo(ex + 1.0 * d, ey); g.lineTo(ex - 1.1 * d, ey + 1.3); }
    else { g.moveTo(ex, ey - 1.7); g.lineTo(ex, ey + 1.7); }
    g.stroke();
  });
  g.fillStyle = CHEEK; CHEEKS.forEach(function (c) { ell(c[0], c[1], 1.9, 1.15); g.fill(); });   // ほっぺ
  scarfWrap();                                       // 首のマフラー（帯と結び目）
  hand(HANDS[1]);                                    // 前の手
  g.restore();
}
