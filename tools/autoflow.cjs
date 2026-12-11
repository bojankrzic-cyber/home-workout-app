// Hands-free flow: after the last rep the set ends by itself and rest starts; rest ending or "Skip rest" starts the next
// set with no confirmation screen; left/right sets switch sides alone. Also: profile-based starting weights and the
// body-part focus block.   NODE_PATH=$(npm root -g) node tools/autoflow.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const port = 8400 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: path.resolve(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const errs = [], ok = (c, m) => { if (!c) errs.push(m); };
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' })).newPage();
  page.on('pageerror', e => errs.push(e.message));
  await page.clock.install();
  await page.goto(`http://127.0.0.1:${port}/index.html?p=5176&src=qr`); await page.clock.runFor(1500);
  await page.click('#qrStart'); await page.click('[data-anchor="breakfast"]'); await page.clock.runFor(300);

  // --- profile-driven starting weights + focus block (pure logic)
  const prog = await page.evaluate(() => {
    const base = Store.active();
    const mk = (o) => ({ settings: Object.assign({}, base.settings, o), ex: {}, customs: {}, log: [] });
    const load = (st, id) => Program.build(st, 'F1').blocks.reduce((a, b) => a.concat(b.items), []).filter(i => i.id === id).map(i => i.sug && i.sug.load)[0];
    const keyOf = st => Program.build(st, 'F1').blocks.map(b => b.items.map(i => i.id + ':' + (i.sug ? i.sug.load : '')));
    const big = mk({ sex: 'm', weight: 100, birthYear: 1990, level: 'adv' }), small = mk({ sex: 'f', weight: 55, birthYear: 1960, level: 'beg' });
    const foc = mk({ focus: ['roke', 'rame'], sessionMin: null }), none = mk({ focus: [] });
    const titles = st => Program.build(st, 'F1').blocks.map(b => b.title);
    return { keysBig: keyOf(big), keysSmall: keyOf(small), focT: titles(foc), noneT: titles(none) };
  });
  const flat = a => [].concat(...a);
  const nums = ks => flat(ks).map(x => parseFloat(x.split(':')[1])).filter(n => !isNaN(n));
  const sum = a => a.reduce((x, y) => x + y, 0);
  ok(sum(nums(prog.keysBig)) > sum(nums(prog.keysSmall)) * 1.5, 'starting loads scale with the profile (heavy advanced man vs. light older beginner woman): ' + sum(nums(prog.keysBig)) + ' vs ' + sum(nums(prog.keysSmall)));
  ok(prog.focT.some(t => /^Focus · /.test(t)) && !prog.noneT.some(t => /^Focus/.test(t)), 'focus block only when body parts are chosen: ' + JSON.stringify(prog.focT));
  ok(prog.focT.length === prog.noneT.length + 1, 'exactly one extra block');

  // --- the player
  await page.evaluate(() => {
    const s = Store.active();
    s.settings.sessionMin = null; s.settings.focus = [];
    s.customs.AUTO = { name: 'Auto test', custom: true, blocks: [
      { title: 'Main Lift', items: [{ id: 'k_row', sets: 2, reps: [8, 10], rest: 30 }] },
      { title: 'Accessory', items: [{ id: 'k_pallof', sets: 1, reps: [8, 10], rest: 20, perSide: true }] },
      { title: 'Cooldown', items: [{ id: 'hamstring_bench', sets: 1, time: 40, rest: 10 }] }] };
    Store.save(); window.__go('player', { key: 'AUTO' });
  });
  await page.clock.runFor(500);
  ok(await page.evaluate(() => Store.active().settings.handsFree) === true, 'hands-free is on by default');
  const q = sel => page.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent : null; }, sel);
  const resting = () => page.evaluate(() => document.querySelector('.player').classList.contains('resting'));
  const noGate = () => page.evaluate(() => !document.querySelector('.gate'));
  const untilRest = async (max) => { for (let k = 0; k < max && !await resting(); k++) await page.clock.runFor(500); return resting(); };

  ok(/standing row/.test(await q('#wName')), 'starts with the row');
  ok(await untilRest(200), 'set 1: after the last rep the app goes to rest by itself (no tap)');
  ok(/Rest/.test(await q('#wName')), 'rest screen');
  // skip rest -> next set starts at once, no confirmation
  await page.evaluate(() => document.querySelector('#wDone').click()); await page.clock.runFor(300);
  ok(!await resting() && await noGate() && /standing row/.test(await q('#wName')) && /SET 2 OF 2/.test(await q('#wRingTop')), 'skip rest: set 2 starts immediately, no gate: ' + await q('#wRingTop'));
  ok(await untilRest(200), 'set 2 ends by itself too');
  // rest runs out on its own -> next exercise starts with no gate
  for (let k = 0; k < 80 && await resting(); k++) await page.clock.runFor(500);
  ok(!await resting() && await noGate() && /Pallof/.test(await q('#wName')), 'rest over: Pallof starts by itself, no gate');
  ok(/LEFT/.test(await q('#wRingTop')), 'left side first');
  let right = false;
  for (let k = 0; k < 200 && !right; k++) { await page.clock.runFor(500); right = /RIGHT/.test(await q('#wRingTop')); }
  ok(right, 'left done -> switches to the right side by itself');
  ok(await untilRest(200), 'right done -> rest by itself');

  // --- profile screen: training plan panel
  await page.evaluate(() => { window.__go('home'); }); await page.clock.runFor(300);
  await page.evaluate(() => { window.__go('profileEdit', { id: Store.active().id }); }); await page.clock.runFor(300);
  const ui = await page.evaluate(() => ({ h: [...document.querySelectorAll('.panel h3')].map(h => h.textContent), chips: [...document.querySelectorAll('[data-pm="focus"]')].length }));
  ok(ui.h.indexOf('Training plan') >= 0 && ui.chips === 7, 'profile has the Training plan panel with 7 body-part chips: ' + JSON.stringify(ui));
  await page.click('[data-pm="focus"][data-val=\'"roke"\']'); await page.clock.runFor(200);
  await page.click('#pSave'); await page.clock.runFor(400);
  ok(JSON.stringify(await page.evaluate(() => Store.active().settings.focus)) === '["roke"]', 'focus is saved to the profile');

  await browser.close(); srv.kill();
  console.log(errs.length ? 'FAIL\n' + errs.join('\n') : 'no errors'); process.exit(errs.length ? 1 : 0);
})();
