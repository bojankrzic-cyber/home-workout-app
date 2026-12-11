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

const tt = N.targets(base, true), tr = N.targets(base, false);
ok(tt.kcal > t.kcal && tr.kcal < t.kcal && tt.water > tr.water, 'training day > base > rest day');
const off = N.fromOff({ status: 1, product: { product_name: 'Skyr', brands: 'Acme,Foo', serving_quantity: '150', nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, carbohydrates_100g: 4, fat_100g: 0.2 } } });
ok(off && off.name === 'Skyr' && off.brand === 'Acme' && off.servingG === 150 && off.per100.kcal === 63, 'OFF parse: ' + JSON.stringify(off));
ok(N.fromOff({ status: 0 }) === null && N.fromOff({ status: 1, product: { product_name: 'x', nutriments: {} } }) === null, 'OFF without energy → null');
ok(N.fromOff({ status: 1, product: { product_name: 'kJ only', nutriments: { 'energy-kj_100g': 418.4 } } }).per100.kcal === 100, 'kJ converted');
ok(JSON.stringify(N.scale(off.per100, 200)) === JSON.stringify({ kcal: 126, p: 22, c: 8, f: 0 }), 'scale: ' + JSON.stringify(N.scale(off.per100, 200)));
// My meals / favourites / copy meal
const s3 = { settings: { food: {}, water: {} } };
N.add(s3, '2026-11-01', 'breakfast', N.FOODS[0], 2); N.add(s3, '2026-11-01', 'breakfast', { name: 'Skyr', kcal: 100, p: 17, c: 4, f: 0 }, 1); N.add(s3, '2026-11-01', 'lunch', { name: 'Soup', kcal: 250, p: 12, c: 20, f: 8 }, 1);
const sm = N.saveMeal(s3, '', N.entries(s3, '2026-11-01').filter(e => e.meal === 'breakfast'));
ok(sm && sm.items.length === 2 && sm.name.indexOf(' + ') > 0 && N.myMeals(s3).length === 1, 'save meal: ' + JSON.stringify(sm));
ok(N.logMeal(s3, '2026-11-02', 'snack', sm.id) === 2 && N.entries(s3, '2026-11-02').every(e => e.meal === 'snack'), 'log a saved meal into another slot');
ok(N.copyMeal(s3, '2026-11-01', '2026-11-03', 'lunch') === 1 && N.entries(s3, '2026-11-03')[0].name === 'Soup', 'copy one meal slot');
N.delMeal(s3, sm.id); ok(N.myMeals(s3).length === 0, 'delete saved meal');
ok(N.toggleFav(s3, { name: 'Skyr ×2', kcal: 100, p: 17, c: 4, f: 0 }) === true && N.isFav(s3, 'Skyr') && N.toggleFav(s3, { name: 'Skyr' }) === false && !N.isFav(s3, 'Skyr'), 'favourite toggles by base name');
const s2 = { settings: { food: {}, water: {} } }; N.add(s2, '2026-11-01', 'lunch', { name: 'A', kcal: 100, p: 5, c: 1, f: 1 }, 1);
ok(N.copyDay(s2, '2026-11-01', '2026-11-02') === 1 && N.entries(s2, '2026-11-02')[0].id !== N.entries(s2, '2026-11-01')[0].id, 'copy day gives new ids');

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
  // yesterday + copy
  await page.evaluate(() => { const S = App.state(), y = Nutrition.ymd(new Date(Date.now() - 864e5)); Nutrition.add(S, y, 'breakfast', { name: 'Yday oats', kcal: 300, p: 10, c: 40, f: 5 }, 1); App.save(); App.refresh(); });
  await page.waitForTimeout(300);
  await page.click('[data-ncopy]'); await page.waitForTimeout(400);
  ok(/Yday oats/.test(await page.textContent('.nr-meal')), 'copy yesterday');
  await page.click('[data-ndel]'); await page.waitForTimeout(300);
  // barcode result (Open Food Facts mocked)
  await page.route(/openfoodfacts\.org/, r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ status: 1, product: { product_name: 'Skyr natural', brands: 'Acme', serving_quantity: 150, nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, carbohydrates_100g: 4, fat_100g: 0.2 } } }) }));
  await page.evaluate(() => App.go('foodItem', { code: '7612345678900', meal: 'breakfast' })); await page.waitForTimeout(600);
  ok(/Skyr natural/.test(await page.textContent('#fiBody')) && /95 kcal/.test(await page.textContent('.nr-fi-total')), 'barcode product + 150 g serving: ' + await page.textContent('#fiBody'));
  await page.click('[data-fg="200"]'); await page.click('#fiAdd'); await page.waitForTimeout(500);
  ok(/Skyr natural/.test(await page.textContent('.nr-meal')) && (await page.evaluate(() => Nutrition.total(Nutrition.entries(App.state(), Nutrition.ymd())).p)) === 22, 'barcode food added (200 g → 22 g protein)');
  await page.click('[data-ndel]'); await page.waitForTimeout(300);
  await page.click('[data-nadd="breakfast"]'); await page.waitForTimeout(300);
  ok(await page.$('#ncScan'), 'scan barcode chip in the add sheet'); await page.click('#ncScan'); await page.waitForTimeout(500);
  ok(/Scan a food barcode/.test(await page.textContent('.topbar')), 'scanner opens in food mode');
  await page.evaluate(() => App.go('nutrition')); await page.waitForTimeout(300);
  await page.click('[data-nadd="breakfast"]'); await page.waitForTimeout(300);
  await page.fill('#nq', 'egg'); await page.waitForTimeout(200);
  await page.click('.nr-food >> nth=0'); await page.waitForTimeout(400);
  ok(/Egg/.test(await page.textContent('.nr-meal')) && !(await page.$('.nr-sheet')), 'food added, sheet closed');
  // My meals + favourites + copy a single meal
  await page.click('[data-nsave="breakfast"]'); await page.waitForTimeout(300);
  ok((await page.evaluate(() => Nutrition.myMeals(App.state()).length)) === 1, 'save breakfast as my meal');
  await page.click('[data-nadd="dinner"]'); await page.waitForTimeout(300);
  ok(await page.$('[data-nmeal]'), 'my meals listed in the add sheet');
  await page.click('[data-nstar] >> nth=0'); await page.waitForTimeout(300);
  ok(await page.$('.nr-star.on'), 'favourite starred'); 
  await page.click('[data-nmeal]'); await page.waitForTimeout(400);
  ok(/Egg/.test(await page.evaluate(() => document.querySelectorAll('.nr-meal')[2].textContent)), 'saved meal logged into dinner');
  await page.evaluate(() => { const S = App.state(), y = Nutrition.ymd(new Date(Date.now() - 864e5)); Nutrition.add(S, y, 'lunch', { name: 'Yday soup', kcal: 200, p: 9, c: 20, f: 5 }, 1); App.save(); App.refresh(); });
  await page.waitForTimeout(300);
  await page.click('[data-ncm="lunch"]'); await page.waitForTimeout(400);
  ok(/Yday soup/.test(await page.evaluate(() => document.querySelectorAll('.nr-meal')[1].textContent)), 'copy yesterday’s lunch only');
  await page.evaluate(() => { const S = App.state(), m = S.settings.food, t = Nutrition.ymd(); m[t] = m[t].filter(e => e.meal !== 'dinner' && e.name !== 'Yday soup'); App.save(); App.refresh(); });
  await page.waitForTimeout(200);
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
