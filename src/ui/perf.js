// ?perf：1フレームの内訳（動き・組み立て・送る・仕上げ・HUD）と送った量を画面のすみに出す。
// 計るために毎フレーム描き終わるまで待つ（GPU待ち）ので、?perf のときは少し重くなる。
export function createPerf() {
  if (!new URLSearchParams(location.search).has('perf')) return null;
  const el = document.createElement('pre'); el.id = 'perf'; document.body.append(el);
  const keys = ['move', 'compose', 'upload', 'post', 'gpu', 'bytes', 'draws', 'frame'];
  let sum = {}, n = 0, last = performance.now(), hud = 0, tiles = 0;
  const reset = () => { sum = Object.fromEntries(keys.map((k) => [k, 0])); n = 0; };
  reset();
  const ms = (v) => `${v.toFixed(2)}ms`;
  return {
    hud(v) { hud = v; },
    // rd：描き手、move：動きの時間、draw：描く時間（全体）、dt：前のフレームからの秒
    frame(rd, move, draw, dt) {
      const p = rd.kind === 'gl' ? rd.perf : { compose: draw, upload: 0, post: 0, gpu: rd.wait || 0, bytes: rd.bytes || 0, draws: 0, tiles: 0 };
      sum.move += move; sum.compose += p.compose; sum.upload += p.upload; sum.post += p.post; sum.gpu += p.gpu;
      sum.bytes += p.bytes; sum.draws += p.draws; sum.frame += dt * 1000; tiles += p.tiles; n++;
      const now = performance.now(); if (now - last < 500) return;
      last = now; const a = (k) => sum[k] / n;
      const gl = rd.kind === 'gl';
      el.textContent = [
        `${gl ? 'きれい（WebGL）' : 'かるい（2D）'}  ${Math.round(1000 / a('frame'))}fps`,
        `動き     ${ms(a('move'))}`,
        `組み立て ${ms(a('compose'))}${gl ? '' : '（2D はここで全部描く）'}`,
        `送る     ${ms(a('upload'))}  ${(a('bytes') / 1024).toFixed(1)}KB/フレーム${gl ? '' : '（画面まるごと）'}`,
        `仕上げ   ${gl ? ms(a('post')) : '—'}`,
        `GPU待ち  ${ms(a('gpu'))}`,
        `HUD      ${ms(hud)}（1秒に1回）`,
        gl ? `帯 +${tiles}  描いた回数 ${Math.round(a('draws'))}` : '',
      ].join('\n');
      tiles = 0; reset();
    },
  };
}
