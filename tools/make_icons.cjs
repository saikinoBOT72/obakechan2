// アイコン画像を作る：node tools/make_icons.cjs（リポジトリのいちばん上で。Playwright が要る）
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/render/obake_body.js'), 'utf8').replace('export function', 'function');
  const b = await chromium.launch(), p = await b.newPage();
  for (const n of [180, 512]) {
    await p.setContent(`<canvas id="c" width="${n}" height="${n}"></canvas><script>${src}
      const c = document.getElementById('c'), g = c.getContext('2d');
      g.fillStyle = '#fff8ef'; g.fillRect(0, 0, ${n}, ${n});
      g.fillStyle = '#f4bcc6'; g.beginPath(); g.ellipse(${n} * 0.5, ${n} * 0.86, ${n} * 0.34, ${n} * 0.07, 0, 0, 7); g.fill();
      drawObake(g, ${n} * 0.53, ${n} * 0.5, ${n} / 34, 1, 'happy');</script>`);
    const data = await p.evaluate(() => document.getElementById('c').toDataURL('image/png').split(',')[1]);
    fs.writeFileSync(path.join(__dirname, `../icons/icon-${n}.png`), Buffer.from(data, 'base64'));
  }
  await b.close();
})();
