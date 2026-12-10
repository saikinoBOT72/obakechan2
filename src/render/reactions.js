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
