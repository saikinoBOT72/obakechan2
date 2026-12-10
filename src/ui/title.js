// タイトル画面：おばけちゃん・はじめる・版番号・アップデート
import { drawObake } from '../render/obake_body.js';
import { VERSION } from '../version.js';
import { checkUpdate, applyUpdate } from '../core/update.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// onStart：はじめるを押したとき。beforeUpdate：アップデート直前（セーブ用）
export function showTitle(el, onStart, beforeUpdate) {
  el.innerHTML = `<div class="tt-box">
    <canvas class="tt-cv"></canvas>
    <h1>おばけちゃん</h1>
    <button class="tt-start">はじめる</button>
    <div class="tt-up">アップデートをかくにん中…</div>
    <div class="tt-ver">ver ${VERSION}</div></div>`;
  el.hidden = false;
  const cv = el.querySelector('.tt-cv'), d = window.devicePixelRatio || 1, n = 150;
  cv.width = cv.height = n * d; cv.style.width = cv.style.height = `${n}px`;
  const g = cv.getContext('2d'); g.scale(d, d); drawObake(g, n * 0.6, n * 0.48, n / 40, 1, 'happy');
  el.querySelector('.tt-start').onclick = () => { el.hidden = true; onStart(); };
  const up = el.querySelector('.tt-up');
  checkUpdate().then((r) => {
    if (r.error) { up.textContent = 'オフラインであそべます'; return; }
    if (!r.has) { up.textContent = 'さいしんばんです'; return; }
    up.innerHTML = `<button class="tt-upbtn">アップデート（ver ${esc(r.latest)}）</button>${r.note ? `<div class="tt-note">${esc(r.note)}</div>` : ''}`;
    up.querySelector('.tt-upbtn').onclick = () => { up.textContent = 'アップデート中…'; beforeUpdate(); applyUpdate(); };
  });
}
