// セーブ／読みこみ（いまは localStorage。P3 で同期版に差しかえる）
import { migrate } from './state.js';

const KEY = 'obakechan2.save';

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && s.v === 1 ? migrate(s) : null;
  } catch (e) { return null; }
}

let wiped = false;   // けしたあとは、閉じるときのセーブもしない
export function wipe() { wiped = true; try { localStorage.removeItem(KEY); } catch (e) { /* なし */ } }

export function save(s) {
  if (wiped) return;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* いっぱい・使えないときは何もしない */ }
}
