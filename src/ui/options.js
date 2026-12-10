// せっていの保存（この端末だけ。セーブデータとは別）：sound（こうかおん）・draw（'gl' きれい／'light' かるい）
const KEY = 'obakechan2.opt';
let o = {};
try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { o = {}; }

export function opt(k, def) { return o[k] ?? def; }
export function setOpt(k, v) {
  o[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 保存できなくても今は使える */ }
}
