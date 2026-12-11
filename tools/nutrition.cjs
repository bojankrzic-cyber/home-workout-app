// Nourish (nutrition): engine + screen.   NODE_PATH=$(npm root -g) node tools/nutrition.cjs
global.window = global;
require('../js/nutrition.js');
const N = global.Nutrition, errs = [], ok = (c, m) => { if (!c) errs.push(m); };

// ---- engine
const base = { sex: 'm', birthYear: new Date().getFullYear() - 35, height: 180, weight: 80, days: 4, goal: 'general', bodyLog: [] };
let t = N.targets(base);
ok(t && t.kcal > 2200 && t.kcal < 3000, 'maintenance kcal plausible: ' + (t && t.kcal));
ok(t.p === 130, 'general protein 1.6 g/kg → 130 g: ' + t.p);
ok(Math.abs((t.p * 4 + t.c * 4 + t.f * 9) - t.kcal) < 60, 'macros add up to kcal');
ok(N.targets({ sex: 'm', birthYear: 1990 }) === null, 'no targets without body data');
const cut = N.targets(Object.assign({}, base, { goal: 'fatloss' })), bulk = N.targets(Object.assign({}, base, { goal: 'muscle' }));
ok(cut.kcal < t.kcal && bulk.kcal > t.kcal, 'goal shifts kcal');
ok(N.targets({ sex: 'f', birthYear: 1950, height: 150, weight: 40, days: 1, goal: 'fatloss' }).kcal >= 1200, 'never below the safe floor');
ok(N.targets(Object.assign({}, base, { birthYear: new Date().getFullYear() - 65 })).p > t.p, 'older adults: a little more protein');

const s = { settings: Object.assign({}, base, { food: {}, water: {} }) };
const d = '2026-11-02';
N.add(s, d, 'breakfast', N.FOODS[0], 2); N.add(s, d, 'lunch', { name: 'Soup', kcal: '250', p: '12', c: '20', f: '8' }, 1);
const tot = N.total(N.entries(s, d));
ok(tot.kcal === 78 * 2 + 250 && tot.p === 12 + 12, 'totals: ' + JSON.stringify(tot));
ok(N.add(s, d, 'snack', { name: 'x', kcal: -5, p: 'abc', c: 0, f: 0 }).kcal === 0, 'bad input is clamped to 0');
const id = N.entries(s, d)[0].id; N.remove(s, d, id); ok(N.entries(s, d).length === 2, 'remove');
ok(N.addWater(s, d, 250) === 250 && N.addWater(s, d, -1000) === 0, 'water never below 0');
ok(N.search('chick')[0].name === 'Chicken breast' && N.search('zzz').length === 0, 'search');
ok(N.recents(s, 5, new Date(d + 'T12:00:00')).some(x => x.name === 'Soup'), 'recents contain the logged food');
ok(N.nudge(Object.assign({}, base, { goal: 'fatloss', bodyLog: [{ date: '2026-10-01', kg: 80 }, { date: '2026-10-10', kg: 80 }, { date: '2026-10-20', kg: 80.1 }] })).kcal === -100, 'flat weight on a cut → nudge');
ok(N.nudge(Object.assign({}, base, { goal: 'fatloss', bodyLog: [{ date: '2026-10-01', kg: 80 }] })) === null, 'no nudge from one weigh-in');

// ---- screen
(async () => {
  const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path');
  const port = 8700 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: path.resolve(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' })).newPage();
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/index.html?p=5176&src=qr`); await page.waitForTimeout(1500);
  await page.click('#qrStart'); await page.click('[data-anchor="breakfast"]'); await page.waitForTimeout(400);
  await page.evaluate(() => window.__go('home')); await page.waitForTimeout(300);
  await page.click('.main-nav [data-go="nutrition"]'); await page.waitForTimeout(300);
  ok(await page.$('.nr-setup'), 'no body data → setup card');
  await page.evaluate(() => { const s = App.state().settings; Object.assign(s, { sex: 'f', birthYear: 1990, height: 168, weight: 65, goal: 'general' }); App.save(); App.refresh(); });
  await page.waitForTimeout(300);
  ok(!(await page.$('.nr-setup')) && /kcal left/.test(await page.textContent('.nr-hero')), 'targets shown with a profile');
  await page.click('[data-nadd="breakfast"]'); await page.waitForTimeout(300);
  await page.fill('#nq', 'egg'); await page.waitForTimeout(200);
  await page.click('.nr-food >> nth=0'); await page.waitForTimeout(400);
  ok(/Egg/.test(await page.textContent('.nr-meal')) && !(await page.$('.nr-sheet')), 'food added, sheet closed');
  await page.click('[data-nadd="lunch"]'); await page.click('#ncOpen'); await page.fill('#ncName', 'Dal'); await page.fill('#ncKcal', '320'); await page.fill('#ncP', '14');
  await page.click('#ncSave'); await page.waitForTimeout(400);
  const eaten = await page.evaluate(() => Nutrition.total(Nutrition.entries(App.state(), Nutrition.ymd())));
  ok(eaten.kcal === 78 + 320 && eaten.p === 6 + 14, 'logged totals: ' + JSON.stringify(eaten));
  await page.click('[data-nw="250"]'); await page.click('[data-nw="500"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => Nutrition.waterOf(App.state(), Nutrition.ymd())) === 750, 'water');
  await page.click('[data-ndel]'); await page.waitForTimeout(200);
  ok((await page.$$('.nr-item')).length === 1, 'remove an entry');
  ok((await page.$$('.nr-day')).length === 7, 'week strip');
  await page.screenshot({ path: process.env.SHOT || '/tmp/nourish.png' });
  await browser.close(); srv.kill();
  console.log(errs.length ? 'FAIL\n' + errs.join('\n') : 'no errors'); process.exit(errs.length ? 1 : 0);
})();
