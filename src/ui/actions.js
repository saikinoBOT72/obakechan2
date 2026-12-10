// 下のボタン。押されたら onAct(名前) を呼ぶ。
const BUTTONS = [['feed', '🍙', 'ごはん'], ['play', '⚽', 'あそぶ'], ['clean', '🧹', 'おそうじ'], ['sleep', '🌙', 'ねる']];

export function createActions(el, onAct) {
  el.innerHTML = BUTTONS.map(([a, icon, name]) =>
    `<button data-a="${a}"><span class="i">${icon}</span><span class="n">${name}</span></button>`).join('');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) onAct(b.dataset.a);
  });
  const sleep = el.querySelector('[data-a="sleep"]');
  return {
    update(state) {
      sleep.querySelector('.i').textContent = state.sleeping ? '☀️' : '🌙';
      sleep.querySelector('.n').textContent = state.sleeping ? 'おこす' : 'ねる';
    },
  };
}
