// New navigation (Today · Nutrition · Workout · Progress · Me), Workout menu (Gym, Trail, Rush 25), empty Nutrition screen,
// Health under Today, and the Rush 25 program.   NODE_PATH=$(npm root -g) node tools/rush.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const port = 8600 + Math.floor(Math.random() * 90);
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: path.resolve(__dirname, '..'), stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const errs = [], ok = (c, m) => { if (!c) errs.push(m); };
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' })).newPage();
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/index.html?p=5176&src=qr`); await page.waitForTimeout(1500);
  await page.click('#qrStart'); await page.click('[data-anchor="breakfast"]'); await page.waitForTimeout(400);
  await page.evaluate(() => window.__go('home')); await page.waitForTimeout(400);

  const nav = await page.$$eval('.main-nav > .btn', els => els.map(e => e.querySelector('span').textContent));
  ok(JSON.stringify(nav) === JSON.stringify(['Today', 'Nutrition', 'Workout', 'Progress', 'Me']), 'nav order: ' + nav);
  ok(await page.evaluate(() => document.querySelectorAll('.main-nav > .btn')[2].classList.contains('start-tab')), 'Workout is the centre button');

  await page.click('.main-nav [data-sheet="start"]'); await page.waitForTimeout(300);
  const worlds = await page.$$eval('.sh-world b', els => els.map(e => e.textContent));
  ok(JSON.stringify(worlds) === JSON.stringify(['Gym', 'Trail', 'Rush 25']), 'Workout menu: ' + worlds);
  await page.click('.sh-world.w-rush'); await page.waitForTimeout(400);
  ok(await page.$('.hero-card') && /Rush 25/.test(await page.textContent('.topbar')), 'Rush hub opens');
  ok((await page.$$('.session-card')).length === 6, 'six Rush workouts');

  // nutrition: empty
  await page.click('.main-nav [data-go="nutrition"]'); await page.waitForTimeout(300);
  ok(await page.$('.empty-state') && (await page.$$('.session-card')).length === 0, 'Nutrition is an empty screen');

  // health under Today
  await page.click('.main-nav [data-go="home"]'); await page.waitForTimeout(300);
  await page.click('.t-health'); await page.waitForTimeout(300);
  ok(/body weight/i.test(await page.textContent('.sheet')) && !(await page.$('.sheet .sh-back')), 'Health sheet opens from Today, no back to Workout');
  await page.evaluate(() => document.querySelector('.sheet-wrap').remove());

  // sessions: 25 min, new moves present, all moves animated
  const info = await page.evaluate(() => {
    const st = Store.active(), out = [];
    Program.RUSH_KEYS.forEach(k => {
      const s = Program.build(st, k), steps = Program.steps(s); let sec = 0; steps.forEach(x => sec += x.sec + x.rest);
      out.push({ k, min: Math.round(sec / 60 * 10) / 10, est: Program.estimateMin(s), ids: [...new Set(steps.map(x => x.id))], anim: steps.every(x => Exercises.BY_ID[x.id].anim) });
    });
    return out;
  });
  info.forEach(i => { ok(i.min >= 24 && i.min <= 27, i.k + ' real length ' + i.min); ok(i.est >= 24 && i.est <= 28, i.k + ' shown length ' + i.est); ok(i.anim, i.k + ' every move has an animation'); });
  const NEW = ['jumping_jack', 'butt_kicks', 'tuck_jump', 'lunge_jump', 'shoulder_taps', 'flutter_kicks', 'squat_thrust'];
  const used = new Set([].concat(...info.map(i => i.ids)));
  ok(NEW.every(id => used.has(id)), 'all 7 new moves are used: ' + NEW.filter(id => !used.has(id)));

  // play one: starts on its own, moves through work/rest by itself
  await page.clock.install();
  await page.evaluate(() => window.__go('player', { key: 'RUSH1' })); await page.clock.runFor(500);
  ok(/High knees/.test(await page.textContent('#wName')), 'Rush plays: warm-up first');
  let sawRest = false, names = new Set();
  for (let k = 0; k < 400; k++) { await page.clock.runFor(1000); names.add(await page.textContent('#wName')); if (await page.evaluate(() => document.querySelector('.player').classList.contains('resting'))) sawRest = true; }
  ok(sawRest && names.size >= 6, 'runs by itself through work and rest: ' + [...names].join(' | '));

  await browser.close(); srv.kill();
  console.log(errs.length ? 'FAIL\n' + errs.join('\n') : 'no errors'); process.exit(errs.length ? 1 : 0);
})();
