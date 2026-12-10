// 下のボタン。押されたら onAct(名前) を呼ぶ。
import { iconEl, paintIcon } from './icon_el.js';

const BUTTONS = [['feed', 'onigiri', 'ごはん'], ['play', 'ball', 'あそぶ'], ['clean', 'broom', 'おそうじ'], ['sleep', 'moon', 'ねる']];

export function createActions(el, onAct) {
  el.innerHTML = BUTTONS.map(([a, , name]) => `<button data-a="${a}"><span class="n">${name}</span></button>`).join('');
  el.querySelectorAll('button').forEach((b, i) => b.prepend(iconEl(BUTTONS[i][1], 30)));
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) onAct(b.dataset.a);
  });
  const sleep = el.querySelector('[data-a="sleep"]'), awakeOnly = [...el.querySelectorAll('[data-a="feed"], [data-a="play"]')];
  let was = null;
  return {
    update(state) {
      if (was === state.sleeping) return;   // 変わったときだけ
      was = state.sleeping;
      paintIcon(sleep.querySelector('.ic'), state.sleeping ? 'sun' : 'moon');
      sleep.querySelector('.n').textContent = state.sleeping ? 'おこす' : 'ねる';
      awakeOnly.forEach((b) => b.classList.toggle('dim', state.sleeping));   // 寝ている間はできない（押すと すやすや）
    },
  };
}
