// 時刻まわり（昼夜・空の色）
import { RULES } from './rules.js';

export const HOUR = 3600e3;
export const DAY = 24 * HOUR;

export function hourOf(t) { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; }

// 夜（自然に眠る時間）か
export function isNight(t) {
  const h = hourOf(t), [a, b] = RULES.night;
  return a > b ? (h >= a || h < b) : (h >= a && h < b);
}

// 窓の空：morning / day / evening / night
export function skyOf(t) {
  const h = hourOf(t);
  if (h >= 6 && h < 8) return 'morning';
  if (h >= 8 && h < 16.5) return 'day';
  if (h >= 16.5 && h < 18.5) return 'evening';
  return 'night';
}

// 育てて何日目か（1日目から）
export function dayCount(state, now) { return Math.floor((now - state.born) / DAY) + 1; }
