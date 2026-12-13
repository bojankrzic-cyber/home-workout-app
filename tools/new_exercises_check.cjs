// Renders every exercise listed in tools/new_exercises.json (4 frames each) and fails on console errors / empty figures.
//   export NODE_PATH=$(npm root -g) CHROME=/opt/pw-browsers/chromium; node tools/new_exercises_check.cjs /tmp/o_new
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2] || '.';
  fs.mkdirSync(out, { recursive: true });
  const list = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'new_exercises.json'), 'utf8'));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const page = await (await browser.newContext({ viewport: { width: 900, height: 700 }, serviceWorkers: 'block' })).newPage();
  const errs = [], ok = (c, m) => { if (!c) errs.push(m); };
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  if (await page.$('[data-wl="train"]')) { await page.click('[data-wl="train"]'); await page.waitForTimeout(300); }
  await page.fill('#pName', 'Test'); await page.click('#pSave'); await page.waitForTimeout(500);
  const res = await page.evaluate((ids) => {
    const wrap = document.createElement('div');
    wrap.id = 'sheet'; wrap.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99999;overflow:auto;padding:6px';
    document.body.appendChild(wrap);
    const info = [];
    ids.forEach(id => {
      const e = Exercises.BY_ID[id], row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:4px;align-items:center;margin-bottom:2px;border-bottom:1px solid #ccc';
      row.innerHTML = '<div style="width:150px;font:12px sans-serif">' + id + '</div>';
      wrap.appendChild(row);
      const T = Figure.totalDur(e.anim), cells = [];
      [0.08, 0.32, 0.58, 0.85].forEach(f => {
        const c = document.createElement('div'); c.style.cssText = 'width:170px;height:105px;background:#f4f4f4'; row.appendChild(c);
        const p = new Figure.Player(c, { aspect: 170 / 105 }); p.load(e.anim); p.stop(); p.setTime(T * f); cells.push(c);
      });
      info.push({ id, svgs: cells.map(c => c.querySelectorAll('svg *').length), name: e.name, anim: !!e.anim, groups: e.groups, muscles: e.anim.muscles });
    });
    return info;
  }, list.map(x => x.id));
  res.forEach(r => ok(r.svgs.every(n => n > 8), r.id + ': empty render ' + r.svgs));
  res.forEach(r => ok(r.groups.length && r.muscles.p.length, r.id + ': missing groups/muscles'));
  const n = 6;
  for (let i = 0; i * n < list.length; i++) {
    await page.evaluate((o) => { document.getElementById('sheet').scrollTop = o; }, i * n * 108);
    await page.screenshot({ path: out + '/sheet' + i + '.png' });
  }
  console.log('rendered', res.length, 'exercises');
  await browser.close();
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no errors');
  process.exit(errs.length ? 1 : 0);
})();
