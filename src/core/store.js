// セーブ／読みこみ（いまは localStorage。P3 で同期版に差しかえる）
const KEY = 'obakechan2.save';

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && s.v === 1 ? s : null;
  } catch (e) { return null; }
}

export function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* いっぱい・使えないときは何もしない */ }
}
