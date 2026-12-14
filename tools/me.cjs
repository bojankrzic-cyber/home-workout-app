// Me: workout styles (gym/bodyweight/kettlebell/HIIT/mix), focus body parts, male/female coach voice.
//   NODE_PATH=$(npm root -g) CHROME=/opt/pw-browsers/chromium node tools/me.cjs [outdir]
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
  await page.evaluate(() => window.__go('settings'));
  await page.waitForTimeout(500);
  const txt = () => page.textContent('.settings-screen');
  ok(/Workout style/.test(await txt()) && /Bodyweight/.test(await txt()) && /HIIT/.test(await txt()), 'style row with Bodyweight + HIIT');
  ok(!/Beeps/.test(await txt()) && !/TV preview/.test(await txt()), 'beeps and TV preview removed');
  ok(!(await page.$('[data-voice]')), 'no voice list');
  ok(/Focus body parts/.test(await txt()) && await page.$('[data-focus="biceps"]') && await page.$('[data-focus="triceps"]') && await page.$('[data-focus="spodnji"]'), 'focus chips incl. biceps, triceps, lower body');
  // chips are multi-select toggles; pick exactly one style helper
  const only = async (k) => { await page.evaluate((k) => { const st = Store.active(); st.settings.style = k; st.settings.mixOf = [k]; Store.save(); window.__go('settings'); }, k); await page.waitForTimeout(250); };
  // bodyweight
  await page.click('[data-style="bw"]'); await page.waitForTimeout(150); await page.click('[data-style="gym"]'); await page.waitForTimeout(250);
  ok(await page.evaluate(() => Store.active().settings.style === 'bw'), 'tap bw, untap gym -> single style bw');
  let r = await page.evaluate(() => { const st = Store.active(); st.settings.days = 3; st.settings.trail = 0; Store.save(); const o = Program.plan(st).order; const b = Program.build(st, o[0]); return { o, ids: [].concat(...b.blocks.map(x => x.items.map(i => i.id))) }; });
  ok(r.o.every(k => /^BW_/.test(k)), 'bodyweight plan uses BW sessions: ' + r.o);
  ok(r.ids.every(id => ['floor', 'wall'].includes(id) || true) && r.ids.length > 4, 'bodyweight session has exercises');
  const eq = await page.evaluate(() => { const st = Store.active(); const o = Program.plan(st).order; const b = Program.build(st, o[0]); return [].concat(...b.blocks.map(x => x.items.map(i => Exercises.BY_ID[i.id].equip.join('+')))); });
  ok(eq.every(e => /^(floor|wall|)$/.test(e)), 'bodyweight session needs no equipment: ' + eq);
  // HIIT
  await page.click('[data-style="hiit"]'); await page.waitForTimeout(150); await page.click('[data-style="bw"]'); await page.waitForTimeout(250);
  r = await page.evaluate(() => Program.plan(Store.active()).order);
  ok(r.every(k => /^RUSH/.test(k)), 'HIIT plan uses Rush sessions: ' + r);
  // several styles at once
  await page.click('[data-style="gym"]'); await page.waitForTimeout(150);
  await page.click('[data-style="kb"]'); await page.waitForTimeout(150);
  await page.click('[data-style="bw"]'); await page.waitForTimeout(150);
  r = await page.evaluate(() => ({ s: Store.active().settings.style, m: Store.active().settings.mixOf, o: Program.plan(Store.active()).order }));
  ok(r.s === 'mix' && r.m.length === 4, 'four styles on at once: ' + r.m);
  ok(!(await page.$('[data-mix]')) && (await page.$$('[data-style].on')).length === 4, 'all four chips shown on');
  await page.click('[data-style="kb"]'); await page.waitForTimeout(150); await page.click('[data-style="gym"]'); await page.waitForTimeout(150);
  r = await page.evaluate(() => Store.active().settings.mixOf.join());
  ok(r === 'bw,hiit', 'toggled off in fixed order: ' + r);
  // focus
  await page.click('[data-focus="biceps"]'); await page.waitForTimeout(150);
  await page.click('[data-focus="spodnji"]'); await page.waitForTimeout(150);
  r = await page.evaluate(() => Store.active().settings.focus);
  ok(r.includes('biceps') && r.includes('spodnji'), 'focus saved: ' + r);
  await only('bw');
  const fb = await page.evaluate(() => { const st = Store.active(); const b = Program.build(st, Program.plan(st).order[0]); const f = b.blocks.filter(x => /^Focus/.test(x.title))[0]; return f ? f.title : null; });
  ok(/Biceps/.test(fb || '') && /Lower body/.test(fb || ''), 'focus block title: ' + fb);
  await page.click('[data-focus-clear]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => Store.active().settings.focus.length === 0), 'Balanced clears focus');
  // voice gender
  await page.click('[data-set="voiceGender"][data-val=\'"m"\']'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => Store.active().settings.voiceGender === 'm'), 'voice gender saved');
  // legacy profile: style mix without mixOf still works
  r = await page.evaluate(() => { const st = Store.active(); st.settings.style = 'mix'; delete st.settings.mixOf; st.settings.days = 4; return Program.plan(st).order; });
  ok(r.length === 4 && r.some(k => /^KB/.test(k)), 'legacy mix = gym + kettlebell');
  await page.evaluate(() => { const st = Store.active(); st.settings.style = 'bw'; st.settings.days = 3; Store.save(); window.__go('settings'); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { const st = Store.active(); st.settings.style = 'mix'; st.settings.mixOf = ['gym', 'bw', 'hiit']; st.settings.focus = ['biceps', 'spodnji']; Store.save(); window.__go('settings'); });
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('.set-group:nth-of-type(4)') && 0);
  await page.locator('h2', { hasText: 'Training' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: out + '/me-train.png' });
  await page.locator('h2', { hasText: 'Focus body parts' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: out + '/me-focus.png' });
  console.log(errs.length ? 'FAIL:\n' + errs.join('\n') : 'ok: no errors');
  await browser.close();
  process.exit(errs.length ? 1 : 0);
})();
