// おせわの結果 → おばけちゃんの反応。おばけちゃんはほとんどしゃべらない。
// 動き（anim と秒数）・表情（expr）・ふきだしのアイコン（emote）・演出（fx）で伝える。
export const REACT = {
  feed: { anim: 'eat', dur: 1.6 },
  full: { anim: 'shake', dur: 0.7, expr: 'squeeze' },
  play: { anim: 'play', dur: 1.8, emote: 'note' },
  tired: { anim: 'shake', dur: 0.6, expr: 'sleep', emote: 'dots' },
  hungry: { anim: 'shake', dur: 0.6, expr: 'squeeze', emote: 'onigiri' },
  pet: { anim: 'pet', dur: 0.8, fx: 'heart' },
  petMuch: { anim: 'shake', dur: 0.5, expr: 'squeeze' },
  clean: { anim: 'happy', dur: 1, fx: 'spots' },
  noDirt: { anim: 'happy', dur: 0.6, emote: 'sparkle' },
  sleep: { emote: 'moon' },
  wake: { anim: 'happy', dur: 0.8, emote: 'exclaim' },
  wakeNight: { anim: 'shake', dur: 0.6, expr: 'squeeze', emote: 'dots' },
  sleeping: { fx: 'zzz' },
};

// 開いたときのふきだし（なければ null）
export function helloEmote(state, sad) {
  if (state.sleeping) return null;
  if (sad) return 'dots';
  if (state.stats.hunger < 30) return 'onigiri';
  return 'heart';
}

// してほしいこと：足りないものがあると、ときどきふきだしで知らせる（下のボタンと同じアイコン）
export const WANT = { below: 35, first: 5, every: [20, 32], quiet: 10 };   // これ未満で知らせる・最初・間かく（秒）・おせわの後は待つ
const WANT_ICON = { hunger: 'onigiri', mood: 'ball', energy: 'moon', clean: 'broom' };
export function wantEmote(state) {
  const st = state.stats; let best = null;
  for (const k in WANT_ICON) if (st[k] < WANT.below && (!best || st[k] < st[best])) best = k;
  return best && WANT_ICON[best];
}
