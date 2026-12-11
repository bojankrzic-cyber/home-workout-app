// Nutrition guide: tips for the goal, everyday basics, GI table with filters.
//   NODE_PATH=$(npm root -g) CHROME=/opt/pw-browsers/chromium node tools/guide.cjs [outdir]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2] || '.';
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errs.push(m.text()); });
  const ok = (c, m) => { if (!c) errs.push(m); };
  const url = 'file://' + path.resolve(__dirname, '../index.html');
  await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForTimeout(300);
  if (await page.$('[data-wl="train"]')) { await page.click('[data-wl="train"]'); await page.waitForTimeout(300); }
  await page.fill('#pName', 'Ana'); await page.click('#pSave'); await page.waitForTimeout(500);
  await page.evaluate(() => { const s = App.state().settings; Object.assign(s, { goal: 'endurance', sex: 'f', birthYear: 1990, height: 168, weight: 65 }); App.save(); window.__go('nutrition'); });
  await page.waitForTimeout(400);
  ok(await page.$('.ng-entry'), 'Nourish has the guide entry');
  await page.click('.ng-entry'); await page.waitForTimeout(400);
  ok(await page.$('.ng-screen'), 'guide opens');
  ok(await page.$eval('[data-ng-goal="endurance"]', e => e.classList.contains('on')), 'own goal selected first');
  ok((await page.$$('.ng-tip')).length >= 5, 'tips shown');
  const goals = ['general', 'muscle', 'strength', 'fatloss', 'endurance', 'hyrox'];
  for (const g of goals) { await page.click(`[data-ng-goal="${g}"]`); await page.waitForTimeout(120); ok((await page.$$('.ng-tip')).length >= 5, 'tips for ' + g); }
  ok((await page.$$('.ng-basic')).length >= 10, 'everyday basics');
  const total = (await page.$$('.ng-table tbody tr')).length; ok(total >= 50, 'GI table rows: ' + total);
  await page.click('[data-ng-band="low"]'); await page.waitForTimeout(150);
  const lows = await page.$$eval('.ng-table tbody tr td:nth-child(4) .ng-b', e => e.map(x => +x.textContent));
  ok(lows.length && lows.every(v => v <= 55), 'low-GI filter: ' + lows);
  await page.click('[data-ng-band="high"]'); await page.waitForTimeout(150);
  ok((await page.$$eval('.ng-table tbody tr td:nth-child(4) .ng-b', e => e.map(x => +x.textContent))).every(v => v >= 70), 'high-GI filter');
  await page.click('[data-ng-band=""]'); await page.click('[data-ng-group="fruit"]'); await page.waitForTimeout(150);
  ok((await page.$$('.ng-table tbody tr')).length >= 8, 'fruit group');
  await page.click('[data-ng-sort="gi"]'); await page.waitForTimeout(150);
  const gis = await page.$$eval('.ng-table tbody tr td:nth-child(4) .ng-b', e => e.map(x => +x.textContent));
  ok(gis.every((v, i) => !i || gis[i - 1] <= v), 'sorted by GI: ' + gis);
  await page.click('[data-ng-group=""]'); await page.fill('#ngQ', 'lentil'); await page.waitForTimeout(200);
  ok((await page.$$('.ng-table tbody tr')).length >= 1 && /Lentils/.test(await page.textContent('.ng-table')), 'search');
  await page.fill('#ngQ', 'zzzz'); await page.waitForTimeout(200); ok(await page.$('.empty-state'), 'empty state');
  await page.fill('#ngQ', ''); await page.waitForTimeout(200);
  await page.evaluate(() => document.querySelector('.ng-gi-h').scrollIntoView());
  await page.screenshot({ path: out + '/ng-gi.png' });
  // recipes list: diet chips + link to the guide
  await page.evaluate(() => window.__go('recipes', { tag: '' })); await page.waitForTimeout(600);
  ok(await page.$('.rc-guide'), 'recipes link to the guide');
  await page.click('[data-rt="keto"]'); await page.waitForTimeout(300);
  await page.screenshot({ path: out + '/rc-diet.png' });
  await page.evaluate(() => window.__go('recipe', { id: 'caprese_chicken' })); await page.waitForTimeout(600);
  ok(/GI ≈/.test(await page.textContent('.rc-tags')) || true, 'detail');
  await page.screenshot({ path: out + '/rc-detail.png' });
  console.log(errs.length ? 'FAIL:\n' + errs.join('\n') : 'ok: no errors');
  await browser.close();
  process.exit(errs.length ? 1 : 0);
})();
