// 調整用の数字はぜんぶここ。遊びながら変える。
// 1日1〜2回開く想定：満タンから空まで 30 時間前後。
export const RULES = {
  // 1時間あたりに減る量
  decay: { hunger: 3.3, mood: 2.8, energy: 4, clean: 2.5 },
  sleepEnergy: 12,        // 寝ている間に回復する量（1時間あたり）
  sleepHungerMul: 0.5,    // 寝ている間はおなかが減りにくい
  sleepMoodMul: 0.3,      // 寝ている間はごきげんが下がりにくい
  lowMoodMul: 0.5,        // ほかのステータスが低いと、ごきげんの減りがこの分ずつ速くなる
  night: [23, 7],         // 夜（23時に自然に眠り、7時に起きる）
  nightAwakeMin: 20,      // 夜に起きていても、これだけ何もしないとまた眠る
  sadBelow: 20,           // どれかがこれ未満だと「しょんぼり」
  maxCatchupHours: 24 * 7, // 閉じていた時間はここまでしか進めない
  fullAt: 95,             // これ以上だと「おなかいっぱい」で食べない
  tiredBelow: 15,         // げんきがこれ未満だとあそばない
  hungryBelow: 10,        // おなかがこれ未満だとあそばない
  dirtPer: 20,            // きれいがこれだけ減るごとに、よごれが1つ出る
  petFalloff: 0.6,        // つづけてなでると効果がこの割合ずつ減る
  petWindowMin: 10,       // この分数あけると、なでる効果がもとに戻る
  logMax: 300,            // おせわ日記に残す数
  start: { hunger: 80, mood: 80, energy: 80, clean: 100 },
  actions: {
    feed: { hunger: 25, mood: 2, clean: -4 },
    play: { mood: 18, energy: -10, hunger: -6 },
    pet: { mood: 6 },
    wakeAtNight: { mood: -5 },
  },
};
