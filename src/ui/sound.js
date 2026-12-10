// 効果音：音のファイルは使わず WebAudio でその場で作る。やさしく小さめに。
// iPhone は指でさわったときにしか音を出せないので、タッチのたびに unlock() でめざめさせる。
const KEY = 'obakechan2.opt';
let ctx = null, master = null, on = readOn();

function readOn() { try { return (JSON.parse(localStorage.getItem(KEY)) || {}).sound !== false; } catch (e) { return true; } }
export function soundOn() { return on; }
export function setSound(v) {
  on = v;
  try { localStorage.setItem(KEY, JSON.stringify({ sound: v })); } catch (e) { /* 保存できなくても鳴らし分けはできる */ }
  if (v) unlock();
}

export function unlock() {
  if (!on) return;
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

// ひとつの音：f は高さ（Hz）、at は何秒後、dur は長さ。o.to で高さをすべらせる
function tone(f, at, dur, o = {}) {
  const t = ctx.currentTime + at, osc = ctx.createOscillator(), gn = ctx.createGain(), v = o.vol || 0.2;
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.8);
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(v, t + 0.012);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gn); gn.connect(master); osc.start(t); osc.stop(t + dur + 0.05);
}
// ざらざらした音（もぐもぐ・ほうき）
function noise(at, dur, o = {}) {
  const t = ctx.currentTime + at, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gn = ctx.createGain();
  src.buffer = b; f.type = 'bandpass'; f.Q.value = o.q || 1.2;
  f.frequency.setValueAtTime(o.f || 1500, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(o.vol || 0.2, t + dur * 0.3); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(gn); gn.connect(master); src.start(t); src.stop(t + dur + 0.02);
}
const N = (m) => 440 * Math.pow(2, (m - 69) / 12);   // 音の番号（60 がド）→ Hz
const seq = (notes, gap, dur, o, at = 0) => notes.forEach((m, i) => tone(N(m), at + i * gap, dur, o));

const SFX = {
  pop: () => tone(480, 0, 0.12, { to: 880, vol: 0.14 }),
  tap: () => tone(N(88), 0, 0.08, { vol: 0.06 }),
  hello: () => { tone(N(79), 0, 0.14, { to: N(84), vol: 0.13 }); tone(N(84), 0.14, 0.22, { to: N(88), vol: 0.13 }); },
  feed: () => {
    [0, 0.17, 0.34].forEach((a) => { noise(a, 0.07, { f: 700, vol: 0.22 }); tone(N(57), a, 0.08, { type: 'triangle', vol: 0.1 }); });
    seq([84, 88], 0.08, 0.3, { vol: 0.1 }, 0.56);
  },
  play: () => { tone(200, 0, 0.32, { to: 620, type: 'triangle', vol: 0.16 }); [76, 79, 84].forEach((m, i) => tone(N(m), 0.3 + i * 0.12, 0.2, { vol: 0.11 })); },
  pet: () => { tone(N(84), 0, 0.35, { vol: 0.1 }); tone(N(88), 0.1, 0.45, { vol: 0.1 }); },
  petMuch: () => tone(N(72), 0, 0.22, { to: N(69), vol: 0.1 }),
  clean: () => { noise(0, 0.3, { f: 1100, to: 4200, vol: 0.16 }); tone(N(91), 0.24, 0.25, { vol: 0.06 }); tone(N(96), 0.32, 0.35, { vol: 0.06 }); },
  sleep: () => seq([79, 76, 72], 0.22, 0.55, { type: 'triangle', vol: 0.1 }),
  wake: () => seq([72, 76, 79, 84], 0.09, 0.28, { vol: 0.11 }),
  no: () => { tone(N(57), 0, 0.12, { type: 'triangle', vol: 0.14 }); tone(N(55), 0.16, 0.18, { type: 'triangle', vol: 0.14 }); },
  hush: () => tone(N(64), 0, 0.5, { to: N(60), type: 'triangle', vol: 0.07 }),
};
// おせわの結果の名前 → 音
const BY = { noDirt: 'no', wakeNight: 'no', full: 'no', tired: 'no', hungry: 'no', sleeping: 'hush' };

export function sfx(name) {
  if (!on || !ctx || ctx.state === 'closed') return;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  const f = SFX[BY[name] || name];
  try { if (f) f(); } catch (e) { /* 音が出せなくてもゲームは続ける */ }
}
