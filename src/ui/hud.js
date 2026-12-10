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
  const fills = [...el.querySelectorAll('.fill')], last = {};
  // 前とちがうときだけ書きかえる（いらない書きかえで画面を描きなおさせない）
  const set = (key, v, fn) => { if (last[key] !== v) { last[key] = v; fn(v); } };
  return {
    update(state, now) {
      set('day', `${dayCount(state, now)}日目`, (v) => { day.textContent = v; });
      set('tag', state.sleeping ? 'すやすや' : isSad(state) ? 'しょんぼり' : 'げんき', (v) => { tag.textContent = v; tag.dataset.t = v; });
      fills.forEach((f) => {
        const v = Math.round(state.stats[f.dataset.k] * 2) / 2;   // 0.5 きざみ
        set(f.dataset.k, v, () => { f.style.width = `${v}%`; f.className = `fill${v < 20 ? ' low' : v < 50 ? ' mid' : ''}`; });
      });
    },
  };
}
