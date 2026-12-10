// 上の表示：名前・何日目・ようす・ステータスのバー
import { dayCount } from '../core/time.js';
import { isSad } from '../core/state.js';
import { iconEl } from './icon_el.js';

const ITEMS = [['hunger', 'おなか', 'onigiri'], ['mood', 'ごきげん', 'heart'], ['energy', 'げんき', 'star'], ['clean', 'きれい', 'sparkle']];

export function createHud(el, onMenu) {
  el.innerHTML = `<div class="title"><span>おばけちゃん <small class="day"></small></span><span class="right"><span class="tag"></span><button class="gear" aria-label="せってい"></button></span></div>
    <div class="bars">${ITEMS.map(([k, name]) =>
      `<div class="st"><span class="lb">${name}</span><div class="bar"><div class="fill" data-k="${k}"></div></div></div>`).join('')}</div>`;
  el.querySelectorAll('.st').forEach((st, i) => st.prepend(iconEl(ITEMS[i][2], 20)));
  const gear = el.querySelector('.gear'); gear.append(iconEl('gear', 22)); gear.onclick = onMenu;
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
