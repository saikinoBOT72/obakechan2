// おばけちゃんの状態：作る・時間を進める・おせわする。見た目は持たない。
import { RULES as R } from './rules.js';
import { isNight, HOUR } from './time.js';

export const STATS = ['hunger', 'mood', 'energy', 'clean'];
const OK = ['feed', 'play', 'pet', 'petMuch', 'clean', 'sleep', 'wake', 'wakeNight'];   // 日記に残す結果

const clamp = (v) => Math.max(0, Math.min(100, v));
function add(s, eff) { for (const k in eff) s.stats[k] = clamp(s.stats[k] + eff[k]); }

export function newState(now) {
  return { v: 1, born: now, last: now, lastAct: now, stats: { ...R.start }, sleeping: false, dirt: [], pet: { n: 0, t: 0 }, log: [] };
}

// 古いセーブに足りない項目をおぎなう（項目を足したらここも見る）
export function migrate(s) {
  const base = newState(s.born || Date.now());
  for (const k in base) if (s[k] === undefined) s[k] = base[k];
  for (const k in base.stats) if (typeof s.stats[k] !== 'number') s.stats[k] = base.stats[k];
  return s;
}

export function isSad(s) { return STATS.some((k) => s.stats[k] < R.sadBelow); }

// きれいさに合わせて、よごれの数をそろえる
function syncDirt(s) {
  const want = Math.floor((100 - s.stats.clean) / R.dirtPer);
  while (s.dirt.length < want) s.dirt.push({ x: 0.2 + Math.random() * 0.6, y: Math.random() });
  while (s.dirt.length > want) s.dirt.pop();
}

// 1分ぶん進める
function step(s, t, h) {
  const night = isNight(t), wasNight = isNight(t - 60e3), st = s.stats, d = R.decay;
  if (night && !wasNight) s.sleeping = true;    // 夜になったら眠る
  if (!night && wasNight) s.sleeping = false;   // 朝になったら起きる
  if (night && !s.sleeping && t - s.lastAct > R.nightAwakeMin * 60e3) s.sleeping = true;   // 夜ふかしは少しだけ
  const low = STATS.filter((k) => k !== 'mood' && st[k] < R.sadBelow).length;
  st.hunger = clamp(st.hunger - d.hunger * h * (s.sleeping ? R.sleepHungerMul : 1));
  st.mood = clamp(st.mood - d.mood * h * (1 + low * R.lowMoodMul) * (s.sleeping ? R.sleepMoodMul : 1));
  st.clean = clamp(st.clean - d.clean * h);
  if (s.sleeping) {
    st.energy = clamp(st.energy + R.sleepEnergy * h);
    if (!night && st.energy >= 100) s.sleeping = false;   // 昼寝はげんき満タンで起きる
  } else {
    st.energy = clamp(st.energy - d.energy * h);
    if (st.energy <= 0) s.sleeping = true;                 // 力つきて眠る
  }
}

// 最後に見た時刻から now まで、1分ずつ進める
export function advance(s, now) {
  const STEP = 60e3, h = STEP / HOUR;
  let t = Math.max(s.last, now - R.maxCatchupHours * HOUR);
  while (t + STEP <= now) { t += STEP; step(s, t, h); }
  s.last = t;
  syncDirt(s);
}

// おせわ。結果のキー（セリフや動きの名前）を返す。arg：clean ならよごれの番号（なしで全部）
export function act(s, a, now, who = 'p1', arg) {
  advance(s, now);
  const st = s.stats, A = R.actions;
  let r;
  if (s.sleeping && a !== 'sleep' && a !== 'clean') r = 'sleeping';
  else if (a === 'feed') {
    if (st.hunger >= R.fullAt) r = 'full'; else { add(s, A.feed); r = 'feed'; }
  } else if (a === 'play') {
    if (st.energy < R.tiredBelow) r = 'tired'; else if (st.hunger < R.hungryBelow) r = 'hungry'; else { add(s, A.play); r = 'play'; }
  } else if (a === 'pet') {
    if (now - s.pet.t > R.petWindowMin * 60e3) s.pet.n = 0;
    const m = A.pet.mood * Math.pow(R.petFalloff, s.pet.n);
    s.pet.n++; s.pet.t = now; add(s, { mood: m });
    r = m < 1 ? 'petMuch' : 'pet';
  } else if (a === 'clean') {
    if (!s.dirt.length) r = 'noDirt';
    else if (arg == null) { s.dirt = []; st.clean = 100; r = 'clean'; }
    else { s.dirt.splice(arg, 1); add(s, { clean: R.dirtPer }); r = 'clean'; }
  } else if (a === 'sleep') {
    if (!s.sleeping) { s.sleeping = true; r = 'sleep'; }
    else { s.sleeping = false; if (isNight(now)) { add(s, A.wakeAtNight); r = 'wakeNight'; } else r = 'wake'; }
  }
  syncDirt(s);
  if (OK.includes(r)) {
    s.lastAct = now;
    s.log.push({ t: now, who, act: r });
    if (s.log.length > R.logMax) s.log.splice(0, s.log.length - R.logMax);
  }
  return r;
}
