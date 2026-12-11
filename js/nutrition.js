/*
 * Nourish – the nutrition tab. Protein-first, no database licence, no guilt.
 *
 * What it does (v1, all on the device, syncs with the profile like everything else):
 *   - daily targets from the profile (sex, age, height, weight, goal, training days):
 *     calories (Mifflin-St Jeor × activity, goal-adjusted, never below a safe floor), protein g/kg, water
 *   - quick logging: ~60 common foods with a typical serving, "recent" foods in one tap, or a custom entry
 *   - a week view: calories and protein against the target, days where protein was hit
 *   - a weekly nudge from the body-weight trend (suggestion only – the person decides)
 *
 * State (profile settings): settings.food = { 'YYYY-MM-DD': [ { id, meal, name, kcal, p, c, f } ] },
 *   settings.water = { 'YYYY-MM-DD': ml }  (both kept 90 days).
 * The engine (Nutrition.*) has no DOM and is unit-tested in Node (tools/nutrition.cjs).
 * Wording stays neutral: no medical or weight-loss claims, targets are estimates.
 */
(function (global) {
  'use strict';
  var DAY = 864e5;
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function r(n, step) { step = step || 1; return Math.round(n / step) * step; }

  var MEALS = [
    { k: 'breakfast', name: 'Breakfast', ico: '🍳' },
    { k: 'lunch', name: 'Lunch', ico: '🥗' },
    { k: 'dinner', name: 'Dinner', ico: '🍲' },
    { k: 'snack', name: 'Snacks', ico: '🍎' }
  ];

  // [name, serving, kcal, protein g, carbs g, fat g] – typical servings, rounded values (generic, not brand data)
  var FOODS = [
    ['Egg', '1 large', 78, 6, 1, 5], ['Omelette (2 eggs)', '1 portion', 190, 13, 1, 15], ['Greek yogurt', '170 g', 100, 17, 6, 0],
    ['Skyr', '150 g', 90, 16, 5, 0], ['Cottage cheese', '125 g', 100, 14, 4, 4], ['Milk', '250 ml', 120, 8, 12, 5],
    ['Oatmeal with milk', '1 bowl', 260, 12, 40, 6], ['Muesli', '60 g', 220, 6, 38, 5], ['Whole-grain bread', '1 slice', 90, 4, 16, 1],
    ['Bread roll', '1 roll', 150, 5, 29, 1], ['Peanut butter', '1 tbsp', 95, 4, 3, 8], ['Honey', '1 tsp', 20, 0, 6, 0],
    ['Chicken breast', '150 g cooked', 240, 46, 0, 5], ['Turkey breast', '150 g cooked', 220, 43, 0, 4], ['Beef, lean', '150 g cooked', 330, 40, 0, 18],
    ['Pork loin', '150 g cooked', 300, 38, 0, 15], ['Salmon', '150 g cooked', 310, 33, 0, 20], ['Tuna, canned', '1 can (120 g)', 130, 28, 0, 2],
    ['White fish', '150 g cooked', 160, 33, 0, 2], ['Shrimp', '120 g cooked', 120, 25, 1, 2], ['Tofu', '150 g', 120, 13, 3, 7],
    ['Tempeh', '100 g', 190, 19, 9, 11], ['Lentils', '1 cup cooked', 230, 18, 40, 1], ['Chickpeas', '1 cup cooked', 270, 15, 45, 4],
    ['Black beans', '1 cup cooked', 230, 15, 41, 1], ['Hummus', '3 tbsp', 100, 4, 8, 6], ['Rice, cooked', '1 cup', 205, 4, 45, 0],
    ['Pasta, cooked', '1 cup', 220, 8, 43, 1], ['Potato, boiled', '200 g', 160, 4, 36, 0], ['Sweet potato', '200 g', 180, 4, 41, 0],
    ['Quinoa, cooked', '1 cup', 220, 8, 39, 4], ['Salad with dressing', '1 bowl', 120, 3, 8, 8], ['Vegetables, mixed', '200 g', 80, 4, 14, 1],
    ['Broccoli', '150 g', 50, 4, 10, 1], ['Avocado', '½ fruit', 120, 1, 6, 11], ['Olive oil', '1 tbsp', 120, 0, 0, 14],
    ['Banana', '1 medium', 105, 1, 27, 0], ['Apple', '1 medium', 95, 0, 25, 0], ['Berries', '100 g', 50, 1, 12, 0],
    ['Orange', '1 medium', 62, 1, 15, 0], ['Almonds', '30 g', 175, 6, 6, 15], ['Walnuts', '30 g', 195, 5, 4, 19],
    ['Cheese', '30 g', 110, 7, 0, 9], ['Mozzarella', '100 g', 250, 18, 2, 19], ['Pizza slice', '1 slice', 285, 12, 36, 10],
    ['Burger', '1 burger', 520, 28, 40, 28], ['Dark chocolate', '30 g', 170, 2, 13, 12], ['Cookie', '1 cookie', 90, 1, 12, 4],
    ['Ice cream', '1 scoop', 140, 2, 16, 7], ['Protein shake (whey, water)', '1 scoop', 120, 24, 3, 2], ['Protein bar', '1 bar', 200, 20, 20, 7],
    ['Coffee with milk', '1 cup', 40, 2, 3, 2], ['Orange juice', '250 ml', 110, 2, 26, 0], ['Beer', '500 ml', 215, 2, 18, 0],
    ['Wine', '150 ml', 125, 0, 4, 0], ['Soup, vegetable', '1 bowl', 110, 4, 16, 3], ['Sandwich, chicken', '1 sandwich', 380, 26, 36, 14],
    ['Wrap, veggie', '1 wrap', 330, 10, 46, 11], ['Smoothie, fruit', '300 ml', 180, 3, 40, 1]
  ].map(function (x, i) { return { id: 'f' + i, name: x[0], serving: x[1], kcal: x[2], p: x[3], c: x[4], f: x[5] }; });

  function age(s) { return s.birthYear ? new Date().getFullYear() - s.birthYear : null; }

  // Daily targets from the profile. null when the body basics are missing.
  function targets(s, training) {
    var a = age(s), w = s.weight, h = s.height;
    if (!(w && h && a && (s.sex === 'm' || s.sex === 'f'))) return null;
    var bmr = 10 * w + 6.25 * h - 5 * a + (s.sex === 'm' ? 5 : -161);
    var af = Math.min(1.75, 1.25 + 0.07 * Math.min(6, s.days || 3));            // 3 workouts ≈ 1.46, 5 ≈ 1.6
    var tdee = bmr * af;
    var adj = { fatloss: -0.15, muscle: 0.07, strength: 0.04, endurance: 0.05, hyrox: 0.05 }[s.goal] || 0;
    var floor = s.sex === 'm' ? 1500 : 1200;
    var kcal = Math.max(floor, r(tdee * (1 + adj) * (training === true ? 1.05 : training === false ? 0.97 : 1), 10));
    var gkg = { muscle: 2.0, strength: 1.8, fatloss: 2.0, endurance: 1.5, hyrox: 1.7 }[s.goal] || 1.6;
    if (a >= 60) gkg += 0.2;                                                     // older adults need a little more
    var p = r(w * gkg, 5), f = r(kcal * 0.27 / 9, 5), c = Math.max(0, r((kcal - p * 4 - f * 9) / 4, 5));
    return { kcal: kcal, p: p, c: c, f: f, water: Math.max(1500, r(w * 35, 50)) + (training === true ? 500 : 0), tdee: r(tdee, 10), floor: floor };
  }

  function entries(s, ds) { var m = s.settings && s.settings.food || s.food || {}; return m[ds] || []; }
  function food(s) { return s.settings.food = s.settings.food || {}; }
  function waterOf(s, ds) { return ((s.settings.water || {})[ds]) || 0; }

  function total(list) {
    var t = { kcal: 0, p: 0, c: 0, f: 0 };
    (list || []).forEach(function (e) { t.kcal += e.kcal || 0; t.p += e.p || 0; t.c += e.c || 0; t.f += e.f || 0; });
    t.kcal = Math.round(t.kcal); t.p = Math.round(t.p); t.c = Math.round(t.c); t.f = Math.round(t.f);
    return t;
  }

  function clamp(n, lo, hi) { n = parseFloat(String(n).replace(',', '.')); return isNaN(n) ? 0 : Math.min(hi, Math.max(lo, n)); }

  // add a food (catalog item × servings) or a custom entry; returns the stored entry
  function add(s, ds, meal, item, qty) {
    var q = qty || 1, e = {
      id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), meal: meal,
      name: item.name + (q !== 1 ? ' ×' + q : ''), kcal: Math.round(clamp(item.kcal, 0, 5000) * q),
      p: Math.round(clamp(item.p, 0, 500) * q), c: Math.round(clamp(item.c, 0, 800) * q), f: Math.round(clamp(item.f, 0, 400) * q)
    };
    if (item.serving) e.serving = item.serving;
    var m = food(s); (m[ds] = m[ds] || []).push(e);
    prune(s); return e;
  }
  function remove(s, ds, id) { var m = food(s); if (m[ds]) m[ds] = m[ds].filter(function (e) { return e.id !== id; }); }
  function addWater(s, ds, ml) { var w = s.settings.water = s.settings.water || {}; w[ds] = Math.max(0, Math.min(8000, (w[ds] || 0) + ml)); prune(s); return w[ds]; }

  function prune(s, now) {
    var cut = ymd(addDays(now || new Date(), -90));
    [s.settings.food, s.settings.water].forEach(function (m) { if (m) Object.keys(m).forEach(function (k) { if (k < cut) delete m[k]; }); });
  }

  // most recently logged distinct foods (name without the ×n suffix), newest first
  function recents(s, n, now) {
    var seen = {}, out = [], d = now || new Date();
    for (var i = 0; i < 30 && out.length < (n || 8); i++) {
      var list = entries(s, ymd(addDays(d, -i))).slice().reverse();
      list.forEach(function (e) {
        var base = e.name.replace(/ ×[\d.]+$/, '');
        if (seen[base] || out.length >= (n || 8)) return;
        var q = (e.name.match(/ ×([\d.]+)$/) || [0, 1])[1] * 1 || 1;
        seen[base] = 1; out.push({ name: base, serving: e.serving, kcal: Math.round(e.kcal / q), p: Math.round(e.p / q), c: Math.round(e.c / q), f: Math.round(e.f / q) });
      });
    }
    return out;
  }

  function search(q) {
    q = String(q || '').trim().toLowerCase(); if (!q) return FOODS.slice(0, 12);
    return FOODS.filter(function (x) { return x.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 20);
  }

  // 7 days ending at `now`: totals, whether anything was logged, protein hit (≥ 90 % of target)
  function week(s, now) {
    var t = targets(s.settings || s), out = [];
    for (var i = 6; i >= 0; i--) {
      var d = addDays(now || new Date(), -i), ds = ymd(d), tot = total(entries(s, ds));
      out.push({ date: ds, dow: d.getDay(), kcal: tot.kcal, p: tot.p, logged: entries(s, ds).length > 0, hit: !!(t && tot.p >= t.p * 0.9) });
    }
    return out;
  }

  // weekly nudge from the weight trend (a suggestion, never automatic). Needs ≥ 3 weigh-ins over ≥ 10 days.
  function nudge(set) {
    var t = targets(set), bl = (set.bodyLog || []).slice(-12);
    if (!t || bl.length < 3) return null;
    var first = bl[0], last = bl[bl.length - 1], days = (new Date(last.date) - new Date(first.date)) / DAY;
    if (days < 10) return null;
    var perWeek = (last.kg - first.kg) / days * 7, goal = set.goal;
    if (goal === 'fatloss' && perWeek > -0.1) return { dir: 'down', kcal: -100, text: 'Weight is flat over the last weeks – a small step of about 100 kcal less per day is an option.' };
    if (goal === 'fatloss' && perWeek < -1) return { dir: 'up', kcal: 100, text: 'Weight is dropping fast – about 100 kcal more per day keeps energy and training quality up.' };
    if (goal === 'muscle' && perWeek < 0.05) return { dir: 'up', kcal: 100, text: 'Weight is not moving – about 100 kcal more per day is an option for building.' };
    if (goal === 'muscle' && perWeek > 0.5) return { dir: 'down', kcal: -100, text: 'Weight is rising fast – about 100 kcal less per day keeps the gain lean.' };
    return null;
  }

  // copy a whole day (e.g. yesterday → today) – the quickest way to log a repeated routine
  function copyDay(s, from, to) {
    var src = entries(s, from).slice(), m = food(s); if (!src.length) return 0;
    m[to] = (m[to] || []).concat(src.map(function (e) { return Object.assign({}, e, { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }); }));
    return src.length;
  }

  // ---- My meals (saved meal templates) and favourite foods – settings.myMeals / settings.favFoods
  var base = function (n) { return String(n).replace(/ ×[\d.]+$/, ''); };
  function myMeals(s) { return s.settings.myMeals || []; }
  function saveMeal(s, name, items) {
    var list = s.settings.myMeals = s.settings.myMeals || [];
    if (!items.length) return null;
    var m = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), name: String(name || '').trim().slice(0, 40) || items.map(function (e) { return base(e.name); }).slice(0, 3).join(' + ').slice(0, 40),
      items: items.slice(0, 20).map(function (e) { return { name: e.name, serving: e.serving || '', kcal: e.kcal, p: e.p, c: e.c, f: e.f }; }) };
    list.unshift(m); if (list.length > 30) list.length = 30; return m;
  }
  function delMeal(s, id) { s.settings.myMeals = myMeals(s).filter(function (m) { return m.id !== id; }); }
  function logMeal(s, ds, meal, id) {
    var m = myMeals(s).filter(function (x) { return x.id === id; })[0]; if (!m) return 0;
    m.items.forEach(function (it) { add(s, ds, meal, it, 1); }); return m.items.length;
  }
  function favs(s) { return s.settings.favFoods || []; }
  function isFav(s, name) { return favs(s).some(function (f) { return f.name === base(name); }); }
  function toggleFav(s, it) {
    var nm = base(it.name), l = favs(s), i = -1; l.forEach(function (f, k) { if (f.name === nm) i = k; });
    if (i >= 0) l.splice(i, 1); else l.unshift({ name: nm, serving: it.serving || '', kcal: it.kcal, p: it.p, c: it.c, f: it.f });
    if (l.length > 40) l.length = 40; s.settings.favFoods = l; return i < 0;
  }
  // one meal slot copied from another day (e.g. yesterday's breakfast)
  function copyMeal(s, from, to, meal) {
    var src = entries(s, from).filter(function (e) { return e.meal === meal; }), m = food(s); if (!src.length) return 0;
    m[to] = (m[to] || []).concat(src.map(function (e) { return Object.assign({}, e, { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) }); }));
    return src.length;
  }

  // ---- Open Food Facts (barcode → per-100 g values). Only the barcode leaves the device.
  var OFF = 'https://world.openfoodfacts.org/api/v2/product/';
  function fromOff(j) {
    var p = j && j.status !== 0 && j.product; if (!p) return null;
    var n = p.nutriments || {}, kc = n['energy-kcal_100g'];
    if (kc == null && n['energy-kj_100g'] != null) kc = n['energy-kj_100g'] / 4.184;
    if (kc == null) return null;
    var sq = parseFloat(p.serving_quantity);
    return { name: (p.product_name || '').trim() || 'Product', brand: String((p.brands || '').split(',')[0] || '').trim(),
      per100: { kcal: Math.round(kc), p: +(n.proteins_100g || 0).toFixed(1), c: +(n.carbohydrates_100g || 0).toFixed(1), f: +(n.fat_100g || 0).toFixed(1) },
      servingG: sq > 0 && sq < 1000 ? Math.round(sq) : null, servingText: p.serving_size || '' };
  }
  function scale(per100, grams) { var k = grams / 100; return { kcal: Math.round(per100.kcal * k), p: Math.round(per100.p * k), c: Math.round(per100.c * k), f: Math.round(per100.f * k) }; }
  function cacheGet(code) { try { return JSON.parse(localStorage.getItem('fs.off.' + code) || 'null'); } catch (e) { return null; } }
  function cachePut(code, v) { try { localStorage.setItem('fs.off.' + code, JSON.stringify(v)); } catch (e) {} }
  function lookup(code) {
    var c = cacheGet(code); if (c) return Promise.resolve(c);
    if (typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(OFF + encodeURIComponent(code) + '.json?fields=product_name,brands,nutriments,serving_size,serving_quantity').then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { var v = fromOff(j); if (v) cachePut(code, v); return v; });
  }

  global.Nutrition = { copyMeal: copyMeal, myMeals: myMeals, saveMeal: saveMeal, delMeal: delMeal, logMeal: logMeal, favs: favs, isFav: isFav, toggleFav: toggleFav, copyDay: copyDay, fromOff: fromOff, scale: scale, lookup: lookup, MEALS: MEALS, FOODS: FOODS, targets: targets, entries: entries, total: total, add: add, remove: remove, addWater: addWater, waterOf: waterOf, recents: recents, search: search, week: week, nudge: nudge, ymd: ymd, age: age };

  // ------------------------------------------------------------------ UI
  (global.FS_MODULES = global.FS_MODULES || []).push(function (App) {
    var N = global.Nutrition, esc = App.esc, $ = App.$, $$ = App.$$, U = App.ui;
    function st() { return App.state(); }
    var viewDate = null;                        // null = today
    function ds() { return viewDate || ymd(); }
    var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    function ring(val, max) {
      var pct = max ? Math.min(1, val / max) : 0, c = 2 * Math.PI * 52, over = max && val > max * 1.1;
      return '<svg class="nr-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="10"/>' +
        '<circle cx="60" cy="60" r="52" fill="none" stroke="' + (over ? 'var(--warn)' : 'var(--accent)') + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (c * pct).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>';
    }
    function bar(label, val, max, unit) {
      var pct = max ? Math.min(100, Math.round(val / max * 100)) : 0;
      return '<div class="nr-bar"><div class="nr-bar-h"><span>' + label + '</span><b>' + val + (max ? ' / ' + max : '') + ' ' + unit + '</b></div><div class="nr-track"><i style="width:' + pct + '%"></i></div></div>';
    }

    function trainingDay(s, ds0) {
      try { var dt = new Date(ds0 + 'T12:00:00'); return Program.plan(s).days.indexOf(dt.getDay()) >= 0; } catch (e) { return null; }
    }
    function ymEntries(s, meal) { return N.entries(s, ymd(new Date(Date.now() - 864e5))).filter(function (e) { return e.meal === meal; }).length; }
    App.SCREENS.nutrition = function () {
      var s = st(), set = s.settings, d = ds(), isToday = d === ymd(), tday = trainingDay(s, d), t = N.targets(set, tday), list = N.entries(s, d), tot = N.total(list), water = N.waterOf(s, d);
      var left = t ? t.kcal - tot.kcal : null;
      var hero = '<div class="panel nr-hero">' +
        '<div class="nr-ringbox">' + ring(tot.kcal, t ? t.kcal : 0) + '<div class="nr-ring-c"><b>' + (t ? Math.abs(left) : tot.kcal) + '</b><small>' + (t ? (left >= 0 ? 'kcal left' : 'kcal over') : 'kcal eaten') + '</small></div></div>' +
        '<div class="nr-bars">' + bar('🥩 Protein', tot.p, t ? t.p : 0, 'g') + bar('🍚 Carbs', tot.c, t ? t.c : 0, 'g') + bar('🥑 Fat', tot.f, t ? t.f : 0, 'g') + '</div></div>';
      var setup = t ? '' : '<button class="panel nr-setup focusable" data-go="profileEdit" data-p=\'{"id":"' + s.id + '"}\'><b>🎯 Get your daily targets</b><small>Add sex, birth year, height and weight in “About you” – I’ll estimate calories, protein and water for your goal.</small></button>';
      var dayChip = t ? '<div class="hint nr-day-note">' + (tday ? '🏋️ Training day – a little more energy and water are built in.' : '🛋️ Rest day – slightly lower energy target.') + '</div>' : '';
      var gap = t && isToday ? proteinGap(t, tot) : '';
      var copy = isToday && !list.length && N.entries(s, ymd(new Date(Date.now() - 864e5))).length ? '<button class="btn focusable" data-ncopy="1">↺ Copy yesterday</button>' : '';
      var rec = (window.RecipesUI ? window.RecipesUI.entry(t ? t.p - tot.p : 0) : '') + (window.NutriGuide ? window.NutriGuide.entry() : '');
      var wRow = '<div class="panel nr-water"><div class="nr-bar-h"><span>💧 Water</span><b>' + (water / 1000).toFixed(2).replace(/\.?0+$/, '') + (t ? ' / ' + (t.water / 1000).toFixed(1) : '') + ' L</b></div>' +
        '<div class="nr-track"><i style="width:' + (t ? Math.min(100, Math.round(water / t.water * 100)) : Math.min(100, Math.round(water / 20))) + '%"></i></div>' +
        '<div class="opt-row"><button class="chip focusable" data-nw="-250">− 250 ml</button><button class="chip focusable" data-nw="250">＋ 250 ml</button><button class="chip focusable" data-nw="500">＋ 500 ml</button></div></div>';
      var meals = N.MEALS.map(function (m) {
        var items = list.filter(function (e) { return e.meal === m.k; }), mt = N.total(items);
        return '<div class="panel nr-meal"><div class="nr-meal-h"><h3>' + m.ico + ' ' + m.name + '</h3><span>' + (items.length ? mt.kcal + ' kcal · ' + mt.p + ' g protein' : '') + '</span>' +
          (items.length ? '<button class="btn sm ghost focusable" data-nsave="' + m.k + '" aria-label="Save as my meal" title="Save as my meal">💾</button>' : '') +
          (!items.length && isToday && ymEntries(s, m.k) ? '<button class="btn sm ghost focusable" data-ncm="' + m.k + '">↺ Yesterday</button>' : '') +
          '<button class="btn sm focusable" data-nadd="' + m.k + '" data-fid="na-' + m.k + '">＋ Add</button></div>' +
          items.map(function (e) { return '<div class="nr-item"><div><b>' + esc(e.name) + '</b><small>' + (e.serving ? esc(e.serving) + ' · ' : '') + e.kcal + ' kcal · ' + e.p + ' g protein</small></div><button class="btn sm ghost focusable" data-ndel="' + e.id + '" aria-label="Remove">✕</button></div>'; }).join('') + '</div>';
      }).join('');
      var wk = N.week(s), wkHtml = '<div class="panel nr-week"><div class="nr-bar-h"><span>This week</span><b>' + wk.filter(function (x) { return x.hit; }).length + ' / 7 protein days</b></div><div class="nr-days">' +
        wk.map(function (x) {
          var h = t && t.kcal ? Math.min(100, Math.round(x.kcal / t.kcal * 100)) : Math.min(100, Math.round(x.kcal / 30));
          return '<button class="nr-day focusable' + (x.date === d ? ' on' : '') + '" data-nday="' + x.date + '"><i class="' + (x.hit ? 'hit' : '') + '" style="height:' + (x.logged ? Math.max(8, h) : 4) + '%"></i><span>' + DOW[x.dow] + '</span></button>';
        }).join('') + '</div></div>';
      var nu = N.nudge(set), nuHtml = nu ? '<div class="panel nr-nudge">💡 ' + esc(nu.text) + '<div class="hint">Your weight trend suggests it – you decide. Targets are estimates, not medical advice.</div></div>' : '';
      var sup = (set.routine || []).length ? '<button class="t-health btn ghost focusable" data-go="routine"><span>💊 My supplement routine</span><small>Supplements complement a balanced diet</small></button>' : '';
      App.$('#app').innerHTML = '<div class="screen">' +
        '<div class="topbar">' + U.brandMark() + '<span class="chip on">Nourish</span><div class="spacer"></div>' + U.navBar() +
        '<button class="btn sm ghost focusable who" data-go="profiles" title="Switch person" aria-label="Switch person">' + U.avatar(s) + '<span class="who-name" translate="no">' + esc(s.name) + '</span></button></div>' +
        (isToday ? '' : '<div class="hint nr-back">Viewing ' + esc(d) + ' <button class="chip focusable" data-nday="' + ymd() + '">Back to today</button></div>') +
        setup + hero + dayChip + copy + gap + rec + wRow + meals + wkHtml + nuHtml + sup +
        '<div class="hint">Targets are estimates from your profile, not medical advice. Food supplements are not a substitute for a varied, balanced diet and a healthy lifestyle.</div></div>';
      bind();
    };

    // after 15:00 with a real protein gap: one calm suggestion (food first, the shake as an option)
    function proteinGap(t, tot) {
      var left = t.p - tot.p, h = new Date().getHours();
      if (left < 20 || h < 15) return '';
      var pr = window.Products && Products.ITEMS.filter(function (x) { return x.id === 'protein'; })[0], g = pr && /(\d+) g/.exec(pr.claim || '');
      return '<div class="panel nr-gap"><b>🥩 ' + left + ' g protein still open today</b><small>Skyr, cottage cheese, eggs, tofu or chicken close it easily.</small>' +
        (pr && g ? '<button class="btn sm focusable" data-go="product" data-p=\'{"id":"protein","src":"nourish"}\'>Or a scoop of ' + esc(pr.name) + ' · ' + g[1] + ' g</button>' : '') + '</div>';
    }
    function bind() {
      $$('[data-ncopy]').forEach(function (b) { b.onclick = function () { var n = N.copyDay(st(), ymd(new Date(Date.now() - 864e5)), ymd()); App.save(); App.toast('Copied ' + n + ' items from yesterday'); App.refresh(); }; });
      $$('[data-nw]').forEach(function (b) { b.onclick = function () { N.addWater(st(), ds(), +b.getAttribute('data-nw')); App.save(); App.refresh(); }; });
      $$('[data-nday]').forEach(function (b) { b.onclick = function () { viewDate = b.getAttribute('data-nday') === ymd() ? null : b.getAttribute('data-nday'); App.refresh(); }; });
      $$('[data-ndel]').forEach(function (b) { b.onclick = function () { N.remove(st(), ds(), b.getAttribute('data-ndel')); App.save(); App.refresh(); }; });
      $$('[data-nsave]').forEach(function (b) { b.onclick = function () {
        var meal = b.getAttribute('data-nsave'), m = N.saveMeal(st(), '', N.entries(st(), ds()).filter(function (e) { return e.meal === meal; }));
        if (m) { App.save(); App.toast('Saved to My meals'); } }; });
      $$('[data-ncm]').forEach(function (b) { b.onclick = function () { var n = N.copyMeal(st(), ymd(new Date(Date.now() - 864e5)), ymd(), b.getAttribute('data-ncm')); App.save(); App.toast('Copied ' + n + ' items from yesterday'); App.refresh(); }; });
      $$('[data-nadd]').forEach(function (b) { b.onclick = function () { openAdd(b.getAttribute('data-nadd')); }; });
    }

    // add flow: bottom sheet with search + recents + custom entry
    function closeAdd() { var x = document.querySelector('.sheet-wrap.nr-sheet'); if (x) x.remove(); }
    function openAdd(meal) {
      closeAdd();
      var w = document.createElement('div'); w.className = 'sheet-wrap nr-sheet';
      w.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"></div>';
      w.addEventListener('click', function (e) { if (e.target === w) closeAdd(); });
      document.body.appendChild(w);
      var sh = w.querySelector('.sheet'), mealName = N.MEALS.filter(function (m) { return m.k === meal; })[0].name, qty = 1, custom = false;
      function row(x, i, src) {
        var fv = N.isFav(st(), x.name);
        return '<div class="nr-frow"><button class="nr-food focusable" data-nf="' + src + ':' + i + '"><span><b>' + esc(x.name) + '</b><small>' + (x.serving ? esc(x.serving) + ' · ' : '') + x.kcal + ' kcal · ' + x.p + ' g protein</small></span><i>＋</i></button>' +
          '<button class="nr-star focusable' + (fv ? ' on' : '') + '" data-nstar="' + src + ':' + i + '" aria-label="' + (fv ? 'Remove from favourites' : 'Add to favourites') + '">' + (fv ? '★' : '☆') + '</button></div>';
      }
      var shown = [];
      function render(q) {
        var fav = q ? [] : N.favs(st()).slice(0, 8), mm = q ? [] : N.myMeals(st()).slice(0, 6), rec = q ? [] : N.recents(st(), 6), res = N.search(q); shown = { r: rec, s: res, f: fav };
        sh.innerHTML = '<div class="sh-grab"></div><h3>' + esc(mealName) + '</h3>' +
          (custom ? '<div class="nr-custom"><input class="field focusable" id="ncName" maxlength="40" placeholder="What did you eat?"><div class="opt-row"><input class="field focusable" id="ncKcal" inputmode="decimal" placeholder="kcal"><input class="field focusable" id="ncP" inputmode="decimal" placeholder="protein g"><input class="field focusable" id="ncC" inputmode="decimal" placeholder="carbs g"><input class="field focusable" id="ncF" inputmode="decimal" placeholder="fat g"></div>' +
            '<div class="actions"><button class="btn primary focusable" id="ncSave">Add</button><button class="btn ghost focusable" id="ncBack">Back</button></div></div>' :
            '<input class="field focusable" id="nq" placeholder="Search foods…" value="' + esc(q || '') + '" autocomplete="off">' +
            '<div class="opt-row nr-qty">' + [0.5, 1, 1.5, 2].map(function (v) { return '<button class="chip focusable' + (qty === v ? ' on' : '') + '" data-nq="' + v + '">' + (v === 0.5 ? '½' : v) + ' ×</button>'; }).join('') + '<button class="chip focusable" id="ncScan">📷 Scan barcode</button><button class="chip focusable" id="ncOpen">✎ Custom</button></div>' +
            (mm.length ? '<div class="section-title"><h2>My meals</h2></div>' + mm.map(function (x) { var t0 = N.total(x.items); return '<div class="nr-frow"><button class="nr-food focusable" data-nmeal="' + x.id + '"><span><b>' + esc(x.name) + '</b><small>' + x.items.length + ' items · ' + t0.kcal + ' kcal · ' + t0.p + ' g protein</small></span><i>＋</i></button><button class="nr-star focusable" data-nmdel="' + x.id + '" aria-label="Delete my meal">✕</button></div>'; }).join('') : '') +
            (fav.length ? '<div class="section-title"><h2>Favourites</h2></div>' + fav.map(function (x, i) { return row(x, i, 'f'); }).join('') : '') +
            (rec.length ? '<div class="section-title"><h2>Recent</h2></div>' + rec.map(function (x, i) { return row(x, i, 'r'); }).join('') : '') +
            '<div class="section-title"><h2>' + (q ? 'Results' : 'Common foods') + '</h2></div>' + (res.map(function (x, i) { return row(x, i, 's'); }).join('') || '<div class="hint">Nothing found – add it with ✎ Custom.</div>'));
        var qi = sh.querySelector('#nq');
        if (qi) { qi.oninput = function () { var v = qi.value; render(v); var n2 = sh.querySelector('#nq'); n2.focus(); n2.setSelectionRange(v.length, v.length); }; }
        $$('[data-nq]', sh).forEach(function (b) { b.onclick = function () { qty = +b.getAttribute('data-nq'); render(qi ? qi.value : ''); }; });
        $$('[data-nf]', sh).forEach(function (b) {
          b.onclick = function () {
            var k = b.getAttribute('data-nf').split(':'), it = shown[k[0]][+k[1]];
            N.add(st(), ds(), meal, it, qty); App.save(); closeAdd(); App.toast('Added ' + it.name); App.refresh();
          };
        });
        $$('[data-nstar]', sh).forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-nstar').split(':'), it = shown[k[0]][+k[1]]; N.toggleFav(st(), it); App.save(); render(qi ? qi.value : ''); }; });
        $$('[data-nmeal]', sh).forEach(function (b) { b.onclick = function () { var n = N.logMeal(st(), ds(), meal, b.getAttribute('data-nmeal')); App.save(); closeAdd(); App.toast('Added ' + n + ' items'); App.refresh(); }; });
        $$('[data-nmdel]', sh).forEach(function (b) { b.onclick = function () { N.delMeal(st(), b.getAttribute('data-nmdel')); App.save(); render(qi ? qi.value : ''); }; });
        var sc = sh.querySelector('#ncScan'); if (sc) sc.onclick = function () { closeAdd(); App.go('scan', { food: meal }); };
        var o = sh.querySelector('#ncOpen'); if (o) o.onclick = function () { custom = true; render(''); };
        var bk = sh.querySelector('#ncBack'); if (bk) bk.onclick = function () { custom = false; render(''); };
        var sv = sh.querySelector('#ncSave');
        if (sv) sv.onclick = function () {
          var nm = sh.querySelector('#ncName').value.trim(), kc = sh.querySelector('#ncKcal').value;
          if (!nm) { App.toast('Enter a name'); return; }
          if (!(parseFloat(String(kc).replace(',', '.')) >= 0) || kc === '') { App.toast('Enter the calories'); return; }
          N.add(st(), ds(), meal, { name: nm, kcal: kc, p: sh.querySelector('#ncP').value, c: sh.querySelector('#ncC').value, f: sh.querySelector('#ncF').value }, 1);
          App.save(); closeAdd(); App.toast('Added ' + nm); App.refresh();
        };
        var f = sh.querySelector('#nq') || sh.querySelector('#ncName'); if (f && !App.TOUCH) f.focus();
      }
      render('');
    }
    // barcode result: product from Open Food Facts → pick grams and meal
    App.SCREENS.foodItem = function (p) {
      var meal = p.meal || 'snack';
      App.$('#app').innerHTML = '<div class="screen"><div class="topbar"><h1>Barcode ' + esc(p.code) + '</h1></div><div class="panel" id="fiBody"><div class="hint">Looking it up…</div></div></div>';
      N.lookup(p.code).then(function (it) { render(it); }, function () { render(null); });
      function render(it) {
        var b = $('#fiBody'); if (!b) return;
        if (!it) { b.innerHTML = '<h3>Not found</h3><p class="hint">This barcode is not in the open food database (or you are offline). Add it by hand instead.</p><div class="actions"><button class="btn primary focusable" id="fiManual">✎ Add by hand</button><button class="btn ghost focusable" data-back>Back</button></div>'; $('#fiManual').onclick = function () { App.back(); }; return; }
        var g = it.servingG || 100, chips = [it.servingG ? [it.servingG, 'serving ' + it.servingG + ' g'] : null, [50, '50 g'], [100, '100 g'], [150, '150 g'], [200, '200 g']].filter(Boolean), m = meal;
        function draw() {
          var v = N.scale(it.per100, g);
          b.innerHTML = '<h3>' + esc((it.brand ? it.brand + ' · ' : '') + it.name) + '</h3><div class="hint">per 100 g: ' + it.per100.kcal + ' kcal · ' + it.per100.p + ' g protein · ' + it.per100.c + ' g carbs · ' + it.per100.f + ' g fat</div>' +
            '<div class="opt-row">' + chips.map(function (c) { return '<button class="chip focusable' + (g === c[0] ? ' on' : '') + '" data-fg="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '<input class="field focusable" id="fiG" inputmode="decimal" value="' + g + '" aria-label="grams" style="max-width:6rem"> g</div>' +
            '<div class="panel nr-fi-total"><b>' + v.kcal + ' kcal</b> · ' + v.p + ' g protein · ' + v.c + ' g carbs · ' + v.f + ' g fat</div>' +
            '<div class="opt-row">' + N.MEALS.map(function (x) { return '<button class="chip focusable' + (m === x.k ? ' on' : '') + '" data-fm="' + x.k + '">' + x.ico + ' ' + x.name + '</button>'; }).join('') + '</div>' +
            '<div class="actions"><button class="btn primary focusable" id="fiAdd">Add</button><button class="btn ghost focusable" data-back>Cancel</button></div>';
          $$('[data-fg]', b).forEach(function (x) { x.onclick = function () { g = +x.getAttribute('data-fg'); draw(); }; });
          $$('[data-fm]', b).forEach(function (x) { x.onclick = function () { m = x.getAttribute('data-fm'); draw(); }; });
          $('#fiG').onchange = function () { var n = parseFloat(String(this.value).replace(',', '.')); if (n > 0 && n <= 2000) g = n; draw(); };
          $('#fiAdd').onclick = function () {
            var n = parseFloat(String($('#fiG').value).replace(',', '.')); if (!(n > 0 && n <= 2000)) { App.toast('Enter the grams'); return; }
            var vv = N.scale(it.per100, n);
            N.add(st(), ymd(), m, { name: (it.brand ? it.brand + ' ' : '') + it.name, serving: Math.round(n) + ' g', kcal: vv.kcal, p: vv.p, c: vv.c, f: vv.f }, 1);
            App.save(); App.toast('Added ' + it.name); App.back();
          };
        }
        draw();
      }
    };
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('.nr-sheet') && App.isKey(e.keyCode, 'BACK') && !/INPUT/.test((document.activeElement || {}).tagName)) { e.stopPropagation(); e.preventDefault(); closeAdd(); }
    }, true);
  });
})(typeof window !== 'undefined' ? window : global);
