// 画面の座標まわり（遠近法）。どの絵もここを通して位置と大きさを決める。
// ワールド：x はワールドの割合（0〜1）、d は奥行き（0 奥〜1 手前。おばけちゃんが歩ける範囲）。
// カメラ cam：画面のまん中に見えているワールドの位置（px）。奥のものほど小さく、間がつまって見える。

export function layout(W, H) {
  const s = Math.max(1.6, Math.min(W / 215, H / 170)), hz = Math.round(H * 0.3);
  return { W, H, s, ui: Math.max(3, s * 1.4), hz, groundTop: hz + 4 * s, worldW: Math.max(W * 3, 1100) };
}

// 画面の高さ y での遠近の大きさ（地平線 0.65 〜 いちばん手前 1.15）
export function perspK(L, y) { return 0.65 + 0.5 * Math.max(0, Math.min(1, (y - L.groundTop) / (L.H - L.groundTop))); }

export function depthY(L, d) { return L.groundTop + 16 * L.s + d * (L.H - L.groundTop - 26 * L.s); }
export function yToDepth(L, y) { return Math.max(0, Math.min(1, (y - L.groundTop - 16 * L.s) / (L.H - L.groundTop - 26 * L.s))); }

// 画面の高さ y にあるワールドの x → 画面
export function projectY(L, cam, x, y) { const k = perspK(L, y); return { x: L.W / 2 + (x * L.worldW - cam) * k, y, k }; }
export function project(L, cam, x, d) { return projectY(L, cam, x, depthY(L, d)); }

// 画面の点 → ワールド（x 割合・奥行き d）
export function unproject(L, cam, sx, sy) {
  const k = perspK(L, sy);
  return { x: (cam + (sx - L.W / 2) / k) / L.worldW, d: yToDepth(L, sy) };
}

// いちばん手前がワールドの外にはみ出さないカメラ位置
export function clampCam(L, c) { const half = L.W / 2 / 1.15; return Math.max(half, Math.min(L.worldW - half, c)); }
