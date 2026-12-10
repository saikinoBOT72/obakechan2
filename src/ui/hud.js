// 上の表示：名前・何日目・ようす・ステータスのバー
import { dayCount } from '../core/time.js';
import { isSad } from '../core/state.js';

const ITEMS = [['hunger', 'おなか', '🍙'], ['mood', 'ごきげん', '💗'], ['energy', 'げんき', '⭐'], ['clean', 'きれい', '✨']];

export function createHud(el) {
  el.innerHTML = `<div class="title"><span>おばけちゃん <small class="day"></small></span><span class="tag"></span></div>
    <div class="bars">${ITEMS.map(([k, name, icon]) =>
      `<div class="st"><span class="lb">${icon} ${name}</span><div class="bar"><div class="fill" data-k="${k}"></div></div></div>`).join('')}</div>`;
  const day = el.querySelector('.day'), tag = el.querySelector('.tag');
  const fills = [...el.querySelectorAll('.fill')];
  return {
    update(state, now) {
      day.textContent = `${dayCount(state, now)}日目`;
      const t = state.sleeping ? 'すやすや' : isSad(state) ? 'しょんぼり' : 'げんき';
      tag.textContent = t; tag.dataset.t = t;
      fills.forEach((f) => {
        const v = state.stats[f.dataset.k];
        f.style.width = `${v}%`;
        f.className = `fill${v < 20 ? ' low' : v < 50 ? ' mid' : ''}`;
      });
    },
  };
}
