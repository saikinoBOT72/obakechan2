// はじめてのときのヒント。おばけちゃんのセリフではなく、画面の案内として下に小さく出す。
// 1つずつ出し、やってみたら（did）次へ。何度か出しても使われなければ、それで終わり。
const KEY = 'obakechan2.tips';
const TIPS = [
  ['pan', 'ゆびで左右になぞると、原っぱを見わたせるよ'],
  ['call', 'じめんをタップすると、おばけちゃんがやってくるよ', (s) => !s.sleeping],
  ['pet', 'おばけちゃんをタップすると、なでなでできるよ', (s) => !s.sleeping],
  ['leaf', 'おちばはタップすると、ひとつずつ拾えるよ', (s) => s.dirt.length > 0],
];
const SHOW = 12, REST = 20, TRIES = 3;   // 出す秒数・次に出すまでの秒数・出す回数

function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }

export function createTips(el) {
  const seen = read();   // id → 出した回数（done で 99）
  let cur = null, left = 0, wait = 4;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* 次も出るだけ */ } };
  function show(t) {
    cur = t; el.classList.toggle('on', !!t);
    if (t) { el.textContent = t[1]; left = SHOW; seen[t[0]] = (seen[t[0]] || 0) + 1; keep(); }
  }
  return {
    // 1秒ごとに呼ぶ。dt は秒
    tick(state, dt) {
      if (cur) { if ((left -= dt) <= 0 || (cur[2] && !cur[2](state))) { show(null); wait = REST; } return; }
      if ((wait -= dt) > 0) return;
      const t = TIPS.find(([id, , ok]) => (seen[id] || 0) < TRIES && (!ok || ok(state)));
      if (t) show(t);
    },
    did(id) {
      if (seen[id] >= 99) return;
      seen[id] = 99; keep();
      if (cur && cur[0] === id) { show(null); wait = 2.5; }
    },
  };
}
