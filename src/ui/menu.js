// せってい：こうかおん・タイトルへ・データをけす（2回たしかめる）
import { soundOn, setSound, sfx } from './sound.js';
import { VERSION } from '../version.js';

import { glUsable } from '../render/pick.js';

const DRAW = { gl: 'きれい', '2d': 'かるい' };
// o: { onTitle(), onReset(), draw（いまの描き方 'gl'/'2d'）, onDraw(mode) → 新しい描き方 }
export function openMenu(el, o) {
  const close = () => { el.hidden = true; el.innerHTML = ''; };
  function main() {
    el.innerHTML = `<div class="mn-box"><h2>せってい</h2>
      <button data-m="sound" class="mn-row">こうかおん<b>${soundOn() ? 'オン' : 'オフ'}</b></button>
      <button data-m="draw" class="mn-row"${glUsable() ? '' : ' disabled'}>えがきかた<b>${DRAW[o.draw]}${glUsable() ? '' : '（この端末は かるい だけ）'}</b></button>
      <button data-m="title" class="mn-row">タイトルにもどる</button>
      <button data-m="reset" class="mn-row mn-warn">データをけす</button>
      <button data-m="close" class="mn-close">とじる</button>
      <div class="mn-ver">ver ${VERSION}</div></div>`;
  }
  function confirm() {
    el.innerHTML = `<div class="mn-box"><h2>ほんとうにけす？</h2>
      <p>ようすも きろくも ぜんぶ消えて、<br>1日目 からやりなおしになります。</p>
      <button data-m="wipe" class="mn-row mn-warn">けす</button>
      <button data-m="back" class="mn-close">やめる</button></div>`;
  }
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) { if (e.target === el) close(); return; }
    const m = b.dataset.m;
    if (m === 'sound') { setSound(!soundOn()); sfx('pop'); main(); }
    else if (m === 'draw') { o.draw = o.onDraw(o.draw === 'gl' ? 'light' : 'gl'); sfx('pop'); main(); }
    else if (m === 'title') { close(); o.onTitle(); }
    else if (m === 'reset') confirm();
    else if (m === 'back') main();
    else if (m === 'wipe') { close(); o.onReset(); }
    else close();
  };
  main(); el.hidden = false;
}
