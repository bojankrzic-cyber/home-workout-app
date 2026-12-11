// Recipes: engine + screens.   NODE_PATH=$(npm root -g) node tools/recipes.cjs   (SHOT=dir saves screenshots)
global.window = global;
require('../js/nutrition.js'); require('../js/recipes.js');
const fs = require('fs'), path = require('path');
const R = global.Recipes, errs = [], ok = (c, m) => { if (!c) errs.push(m); };

ok(R.LIST.length >= 20, 'at least 20 recipes: ' + R.LIST.length);
const ids = new Set();
R.LIST.forEach(r => {
  ok(!ids.has(r.id), 'unique id ' + r.id); ids.add(r.id);
  ok(['breakfast', 'lunch', 'dinner', 'snack'].includes(r.meal), r.id + ' meal');
  ok(r.steps.length >= 2 && r.steps.every(s => s.length > 10), r.id + ' steps');
  r.ing.forEach(i => ok(R.ING[i[0]] && i[1] >= 0, r.id + ' ingredient ' + i[0]));
  ok(fs.existsSync(path.join(__dirname, '..', 'img/recipes', r.id + '.webp')), r.id + ' image missing');
  const m = R.macros(r);
  ok(m.kcal >= 250 && m.kcal <= 750, r.id + ' kcal plausible ' + m.kcal);
  ok(m.p >= 12, r.id + ' protein ' + m.p);
  ok(Math.abs(m.p * 4 + m.c * 4 + m.f * 9 - m.kcal) < m.kcal * 0.12, r.id + ' macros consistent with kcal: ' + JSON.stringify(m));
});
ok(R.macros(R.BY.skyr_berry_bowl).p === 34, 'skyr bowl protein');
ok(R.macros(R.BY.chicken_quinoa_bowl, 2).p === 84, 'scale');
ok(R.diet(R.BY.tofu_scramble) === 'vegan' && R.diet(R.BY.overnight_oats) === 'vegetarian' && R.diet(R.BY.baked_salmon_veg) === '', 'diet');
ok(R.find({ tag: 'vegan' }).every(r => R.diet(r) === 'vegan') && R.find({ tag: 'protein' }).length >= 8, 'filter by tag');
ok(R.find({ meal: 'snack' }).length === 2 && R.find({ q: 'salmon' })[0].id === 'baked_salmon_veg', 'meal + search (ingredient)');
ok(R.suggest(35, 12, 3).every(r => r.meal === 'lunch' || r.meal === 'snack') && R.suggest(35, 8, 1)[0].meal === 'breakfast', 'suggest follows the hour');
ok(R.amount('egg', 165) === '3 eggs (165 g)' && R.amount('milk', 150) === '150 ml' && R.amount('spices', 0) === 'to taste', 'amounts: ' + R.amount('egg', 165));
const sh = R.shopping({ chicken_quinoa_bowl: 2, greek_chicken_salad: 4 });
const chicken = sh.flatMap(g => g.items).find(i => i.id === 'chicken');
ok(chicken && chicken.grams === 300 + 600, 'shopping combines + scales: ' + JSON.stringify(chicken));
ok(sh.map(g => g.cat).join() === 'produce,protein,dairy,grain,pantry', 'aisle order: ' + sh.map(g => g.cat));

(async () => {
  const { chromium } = require('playwright'), { spawn } = require('child_process');
  const port = 8800 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: path.resolve(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' })).newPage();
  page.on('pageerror', e => errs.push(e.message));
  const shot = async n => { if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, n + '.png') }); };
  await page.goto(`http://127.0.0.1:${port}/index.html?p=5176&src=qr`); await page.waitForTimeout(1500);
  await page.click('#qrStart'); await page.click('[data-anchor="breakfast"]'); await page.waitForTimeout(400);
  await page.evaluate(() => { const s = App.state().settings; Object.assign(s, { sex: 'f', birthYear: 1990, height: 168, weight: 65, goal: 'general' }); App.save(); window.__go('home'); });
  await page.waitForTimeout(300);
  await page.click('.main-nav [data-go="nutrition"]'); await page.waitForTimeout(500);

  for (const r of R.LIST) {
    await page.evaluate(id => App.go('recipe', { id }), r.id); await page.waitForTimeout(150);
    for (const sel of ['[data-sv="1"]', '[data-sv="-1"]', '#rcShop']) { const e = await page.$(sel); if (e) await e.click().catch(() => {}); }
    await page.click('#rcLog').catch(() => {}); await page.waitForTimeout(150);
    await page.evaluate(() => { const w = document.querySelector('.sheet-wrap'); if (w) w.click(); }); await page.waitForTimeout(100);
  }
  await page.evaluate(() => App.go('recipes', { tag: '' })); await page.waitForTimeout(300);
  for (const sel of ['[data-rm="breakfast"]', '[data-rm="lunch"]', '[data-rm="dinner"]', '[data-rm="snack"]', '[data-rfavf="1"]', '[data-rfavf="1"]', '[data-rt="protein"]', '[data-rt="quick"]', '[data-rt="vegetarian"]', '[data-rt="vegan"]', '[data-rt="prep"]', '[data-rt="nocook"]']) { const e = await page.$(sel); if (e) { await e.click().catch(() => {}); await page.waitForTimeout(120); } }
  await page.fill('#rcQ', 'zzzz'); await page.waitForTimeout(200);
  await page.evaluate(() => App.go('shopping')); await page.waitForTimeout(300);
  await page.click('#shCopy').catch(() => {});
  await page.evaluate(() => { const s = App.state().settings; s.shop = { r: {}, done: {} }; App.save(); App.go('shopping', {}, true); }); await page.waitForTimeout(300);
  await browser.close(); srv.kill(); process.exit(0);
})();
