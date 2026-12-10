// おばけちゃんのセリフ（おせわの結果のキーごと）。P5 以降は content に移して増やす。
const L = {
  hello: ['おかえり！', 'あ、きてくれた！', 'まってたよ〜'],
  hungry: ['おなかすいた…', 'ごはん、まだ？'],
  sad: ['しょんぼり…', 'さみしかった…'],
  feed: ['おいしい！', 'もぐもぐ…', 'ごちそうさま！'],
  full: ['もうおなかいっぱい…', 'もうたべられない〜'],
  play: ['たのしい！', 'もっとあそぼ！', 'わーい！'],
  tired: ['つかれちゃった…', 'ちょっとやすみたい'],
  pet: ['えへへ', 'くすぐったい', 'もっと〜'],
  petMuch: ['ちょっとなですぎ…', 'もうじゅうぶん！'],
  clean: ['ぴかぴか！', 'きれいになった！'],
  noDirt: ['もうきれいだよ'],
  sleep: ['おやすみ…'],
  wake: ['おはよ〜'],
  wakeNight: ['まだねむいよ…'],
  sleeping: ['すやすや…'],
};

export function line(key) {
  const a = L[key];
  return a ? a[Math.floor(Math.random() * a.length)] : '';
}

// 開いたときのひとこと
export function helloKey(state, sad) {
  if (state.sleeping) return 'sleeping';
  if (sad) return 'sad';
  if (state.stats.hunger < 30) return 'hungry';
  return 'hello';
}
