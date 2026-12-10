// アップデート：最新の版番号を見に行く・保存した版を消して読みこみ直す
import { VERSION } from '../version.js';

export function registerSW() {
  const ok = location.protocol === 'https:' || location.hostname === 'localhost';
  if (ok && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

// { latest, note, has }（has：新しい版がある）。つながらないときは { error: true }
export async function checkUpdate() {
  try {
    const t = await (await fetch(`src/version.js?check=${Date.now()}`, { cache: 'no-store' })).text();
    const latest = (t.match(/VERSION\s*=\s*'([^']+)'/) || [])[1];
    const note = (t.match(/NOTE\s*=\s*'([^']*)'/) || [])[1] || '';
    return latest ? { latest, note, has: latest !== VERSION } : { error: true };
  } catch (e) { return { error: true }; }
}

export async function applyUpdate() {
  if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  location.reload();
}
