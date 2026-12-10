// タイトル画面：原っぱの背景（title_bg.js）・はじめる・版番号・アップデート
import { VERSION } from '../version.js';
import { checkUpdate, applyUpdate } from '../core/update.js';
import { startTitleBg } from './title_bg.js';
import { unlock, sfx } from './sound.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// onStart：はじめるを押したとき。beforeUpdate：アップデート直前（セーブ用）
export function showTitle(el, onStart, beforeUpdate) {
  el.innerHTML = `<canvas class="tt-bg"></canvas><div class="tt-box">
    <button class="tt-start">はじめる</button>
    <div class="tt-card"><div class="tt-up">アップデートをかくにん中…</div><div class="tt-ver">ver ${VERSION}</div></div></div>`;
  el.hidden = false;
  const stop = startTitleBg(el.querySelector('.tt-bg'));
  el.querySelector('.tt-start').onclick = () => { unlock(); sfx('pop'); stop(); el.hidden = true; el.innerHTML = ''; onStart(); };
  const up = el.querySelector('.tt-up');
  checkUpdate().then((r) => {
    if (!up.isConnected) return;
    if (r.error) { up.textContent = 'オフラインであそべます'; return; }
    if (!r.has) { up.textContent = 'さいしんばんです'; return; }
    up.innerHTML = `<button class="tt-upbtn">アップデート（ver ${esc(r.latest)}）</button>${r.note ? `<div class="tt-note">${esc(r.note)}</div>` : ''}`;
    up.querySelector('.tt-upbtn').onclick = () => { up.textContent = 'アップデート中…'; beforeUpdate(); applyUpdate(); };
  });
}
