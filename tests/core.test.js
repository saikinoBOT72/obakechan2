// しくみ（src/core）のテスト：npm test（時刻は Asia/Tokyo で計算）
import assert from 'node:assert/strict';
import { newState, advance, act, migrate, isSad } from '../src/core/state.js';
import { RULES } from '../src/core/rules.js';

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();   // 2026年12月d日 h:m
const H = 3600e3;
let n = 0;
function test(name, fn) { fn(); n++; console.log('ok', name); }

test('はじめの状態', () => {
  const s = newState(at(10, 12));
  assert.equal(s.stats.hunger, RULES.start.hunger);
  assert.equal(s.sleeping, false);
  assert.equal(isSad(s), false);
});

test('昼に10時間でおなかが約33へる', () => {
  const s = newState(at(10, 8)); s.stats.hunger = 100;
  advance(s, at(10, 18));
  assert.ok(Math.abs(s.stats.hunger - (100 - RULES.decay.hunger * 10)) < 0.5, s.stats.hunger);
});

test('23時に眠り、7時に起きる', () => {
  const s = newState(at(10, 22));
  advance(s, at(10, 23, 30)); assert.equal(s.sleeping, true);
  advance(s, at(11, 7, 30)); assert.equal(s.sleeping, false);
});

test('夜に起こしても、しばらく何もしないとまた眠る', () => {
  const s = newState(at(10, 22)); advance(s, at(11, 1));
  assert.equal(act(s, 'sleep', at(11, 1)), 'wakeNight');
  advance(s, at(11, 1, 10)); assert.equal(s.sleeping, false);
  advance(s, at(11, 1, 30)); assert.equal(s.sleeping, true);
});

test('おなかいっぱいなら食べない・ペコペコなら遊ばない', () => {
  const s = newState(at(10, 12)); s.stats.hunger = 99;
  assert.equal(act(s, 'feed', at(10, 12)), 'full');
  s.stats.hunger = 5; s.stats.energy = 80;
  assert.equal(act(s, 'play', at(10, 12)), 'hungry');
});

test('寝ている間はごはんを食べない', () => {
  const s = newState(at(10, 12)); s.sleeping = true;
  assert.equal(act(s, 'feed', at(10, 12)), 'sleeping');
});

test('おちばを1枚ひろうと1枚へる・全部ひろうと0', () => {
  const s = newState(at(10, 12)); s.stats.clean = 30; advance(s, at(10, 12));
  const k = s.dirt.length; assert.ok(k >= 3);
  act(s, 'clean', at(10, 12), 'p1', 0); assert.equal(s.dirt.length, k - 1);
  act(s, 'clean', at(10, 12)); assert.equal(s.dirt.length, 0); assert.equal(s.stats.clean, 100);
});

test('なですぎると効かなくなる', () => {
  const s = newState(at(10, 12)); let r;
  for (let i = 0; i < 10; i++) r = act(s, 'pet', at(10, 12));
  assert.equal(r, 'petMuch');
});

test('長く閉じていても、進めるのは7日まで', () => {
  const s = newState(at(1, 12));
  const t0 = Date.now(); advance(s, at(30, 12));
  assert.ok(Date.now() - t0 < 2000);
  assert.equal(s.last, at(30, 12));
});

test('古いセーブに足りない項目をおぎなう', () => {
  const old = { v: 1, born: at(1, 12), last: at(1, 12), stats: { hunger: 50, mood: 50, energy: 50 }, sleeping: false, dirt: [] };
  const s = migrate(old);
  assert.equal(s.stats.clean, RULES.start.clean);
  assert.ok(Array.isArray(s.log)); assert.ok(s.pet);
  assert.equal(typeof s.lastAct, 'number');
});

test('日記にはうまくいったおせわだけ残る', () => {
  const s = newState(at(10, 12)); s.stats.hunger = 50;
  act(s, 'feed', at(10, 12)); s.stats.hunger = 99; act(s, 'feed', at(10, 12));
  assert.deepEqual(s.log.map((e) => e.act), ['feed']);
});

console.log(`\n${n} 件ぜんぶ OK`);
