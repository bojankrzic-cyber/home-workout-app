/*
 * Nutrition guide (Nourish): everyday basics, tips matched to the profile goal, and a glycaemic-index table.
 * Screen: guide. Static content, no network. Wording stays neutral: general information, no medical or weight-loss
 * claims, no promises. Supplements are mentioned only as an addition to a varied diet.
 *
 * GI values are rounded from published tables (glucose = 100) and vary with ripeness, cooking and processing.
 */
(window.FS_MODULES = window.FS_MODULES || []).push(function (App) {
  'use strict';
  var esc = App.esc, $ = App.$, $$ = App.$$;
  function st() { return App.state(); }

  // ---------------------------------------------------------------- tips for the profile goal
  var GOALS = [
    { k: 'general', ico: '🌿', name: 'Stay fit & healthy' },
    { k: 'muscle', ico: '💪', name: 'Build muscle' },
    { k: 'strength', ico: '🏋️', name: 'Get stronger' },
    { k: 'fatloss', ico: '🔥', name: 'Lose fat' },
    { k: 'endurance', ico: '🚴', name: 'Endurance' },
    { k: 'hyrox', ico: '🏁', name: 'Fitness race' }
  ];
  var BY_GOAL = {
    general: [
      ['Build the plate', 'Half vegetables and fruit, a quarter protein (fish, eggs, poultry, tofu, legumes), a quarter whole grains or potatoes. A splash of olive oil or a handful of nuts on top.'],
      ['Aim for variety', 'Eat many different colours across the week. Different plants bring different fibres and nutrients, so repeating the same five foods is the real gap.'],
      ['Protein at every meal', 'A palm-sized portion of protein per meal keeps you full and supports muscle you train for. Your daily target is in Nourish.'],
      ['Fish twice a week', 'Oily fish such as salmon, sardines or mackerel once or twice a week is a simple way to get omega-3 fats.'],
      ['Supplements are a top-up', 'Supplements can complement a varied diet, they do not replace it. Take them as the label says and keep your routine in the Routine tab.']
    ],
    muscle: [
      ['Protein spread through the day', 'Aim for roughly 1.6–2.2 g per kg of body weight, split over 3–5 meals of about 25–40 g each. Your target in Nourish already follows this.'],
      ['A small surplus, not a feast', 'Gaining slowly (about 0.25–0.5 kg per month for most people) keeps the gain mostly lean. If the scale is flat for 3–4 weeks, add around 100 kcal.'],
      ['Carbs fuel the hard sets', 'Include carbs in the meal 2–3 hours before training – rice, oats, potatoes, fruit – so your sets stay strong.'],
      ['Eat after training', 'A meal with protein and carbs within a couple of hours of the session is plenty. No need to rush a shake.'],
      ['Sleep is part of the plan', '7–9 hours helps recovery as much as any food. Late heavy meals and alcohol can cost you sleep quality.']
    ],
    strength: [
      ['Eat enough overall', 'Heavy lifting needs energy. Under-eating shows up first as stalled lifts, not only as weight on the scale.'],
      ['Carbs before heavy sessions', 'A carb-based meal or snack 2–3 hours before your main lifts, plus a banana or similar 30–60 minutes before if you feel flat.'],
      ['Protein around 1.6–1.8 g per kg', 'Enough to recover from heavy training. More than about 2.2 g per kg adds little for most people.'],
      ['Hydrate early', 'Even mild dehydration can make a heavy session feel harder. Sip water through the day, not just during training.'],
      ['Keep eating on deload weeks', 'Resting is when you adapt. Do not cut food just because the training load is lighter.']
    ],
    fatloss: [
      ['A moderate gap works best', 'A deficit of about 10–20 % below maintenance is easier to keep up than a crash diet and protects training quality. Your target in Nourish is set this way.'],
      ['Protein first', 'High protein helps you feel full and keeps muscle while you eat less. Build each meal around a protein, then add vegetables and a carb.'],
      ['Fill up on volume', 'Vegetables, soups, salads, fruit and legumes add volume and fibre for few calories. Start a meal with them.'],
      ['Watch liquid calories', 'Juice, sweet coffees, soft drinks and alcohol add up fast and do not fill you up. Water, tea and black coffee are your friends.'],
      ['Track the trend, not the day', 'Weight moves 1–2 kg from day to day with water and food in the gut. Look at the weekly average in Progress.'],
      ['Leave room for real life', 'Aim for good choices most of the time (around 80 %). One big meal does not undo a week, and strict rules rarely last.']
    ],
    endurance: [
      ['Carbs are the main fuel', 'Depending on volume, about 5–7 g per kg per day on heavy training days and less on easy days. Rice, pasta, potatoes, oats, bread and fruit are the staples.'],
      ['Fuel long sessions', 'For efforts longer than about 60–90 minutes, practise taking 30–60 g of carbs per hour (drink, gel, banana, dates). Try it in training, not on race day.'],
      ['Before: steady carbs, after: carbs + protein', 'Lower-GI carbs (oats, whole grains, legumes) suit the meal before a long effort. After it, faster carbs plus protein help refill energy stores – see the GI table.'],
      ['Drink to thirst, add salt when it is hot', 'Weigh yourself before and after a long session: every kilo lost is about a litre to replace over the next hours. Add sodium in heat or long sweaty efforts.'],
      ['Do not under-eat', 'Low energy availability makes you tired, ill and injured more often. If your training load goes up, your food has to as well.']
    ],
    hyrox: [
      ['Mix of strength and engine', 'Fitness racing needs carbs for the intervals and protein for the strength work. Aim for about 5–7 g per kg of carbs on heavy days and 1.6–1.8 g per kg of protein.'],
      ['Practise your race-day fuel', 'Test your pre-race meal, drinks and any gels in hard training sessions. Your gut can be trained, so nothing new on race day.'],
      ['Eat 2–3 hours before, top up 30–60 minutes before', 'A familiar carb-based meal early, then something light and easy (banana, dates, a gel) shortly before the start.'],
      ['Hydrate and add sodium', 'Sweat rates are high in a fitness race. Drink regularly in the days before and include some salt in the last meal if it is hot.'],
      ['Recover on purpose', 'Within a couple of hours after hard sessions: protein plus carbs and fluids, then sleep. That is what makes the next session good.']
    ]
  };

  // ---------------------------------------------------------------- everyday basics
  var BASICS = [
    ['🍽️', 'The plate method', 'Half the plate vegetables or fruit, a quarter protein, a quarter whole grains or potatoes. It works at home, at work and in restaurants without counting anything.'],
    ['🥩', 'Protein: a palm at every meal', 'Fish, eggs, poultry, lean meat, tofu, tempeh, legumes and dairy all count. Spreading protein across 3–4 meals works better than one huge portion.'],
    ['🍚', 'Carbs are not the enemy', 'Choose mostly whole, minimally processed carbs (oats, legumes, whole grains, fruit, potatoes) and time more of them around training. The GI table below helps you compare.'],
    ['🥑', 'Fats: mostly unsaturated', 'Olive oil, nuts, seeds, avocado and oily fish should be your usual fats. Keep fried food, pastries and processed meats occasional.'],
    ['🥦', 'Fibre: 25–30 g a day', 'Vegetables, fruit, legumes, whole grains, nuts and seeds. Raise it slowly and drink water so your gut can adapt.'],
    ['💧', 'Drink regularly', 'Roughly 30–35 ml per kg of body weight per day, more on training days and in heat. Pale yellow urine is a simple check.'],
    ['⏰', 'Regular meals, not perfect meals', 'Three main meals and one or two planned snacks stop the “starving then overeating” cycle. Do not skip breakfast if it helps you train well.'],
    ['🧂', 'Read labels, not slogans', 'Check protein, sugar and the ingredient list. A short list of recognisable ingredients is usually a better sign than front-of-pack claims.'],
    ['🥗', 'Eating out', 'Pick a protein plus a vegetable side, ask for sauces on the side and drink water. You do not have to be perfect to stay on track.'],
    ['🛒', 'Shop with a list', 'Plan 3–4 dinners, shop once and cook double portions. The shopping list in Recipes combines the ingredients for you.'],
    ['😴', 'Sleep and stress count', 'Short sleep makes you hungrier and cravings stronger. A regular bedtime does more for appetite than any single food rule.'],
    ['🍷', 'Alcohol: less is better', 'It adds calories, hurts sleep and slows recovery. If you drink, keep it occasional and eat and drink water alongside.']
  ];

  // ---------------------------------------------------------------- GI table
  // [food, group, GI (glucose = 100), typical serving, carbs g per serving]
  var GI = [
    ['White bread', 'grains', 75, '1 slice (30 g)', 14], ['Wholemeal bread', 'grains', 74, '1 slice (30 g)', 13], ['Whole-grain seeded bread', 'grains', 51, '1 slice (35 g)', 14],
    ['Sourdough rye bread', 'grains', 48, '1 slice (35 g)', 14], ['Oat porridge (rolled oats)', 'grains', 55, '1 bowl (250 g)', 21], ['Instant oat porridge', 'grains', 79, '1 bowl (250 g)', 21],
    ['Muesli, no added sugar', 'grains', 57, '50 g', 30], ['Cornflakes', 'grains', 81, '30 g', 26], ['White rice', 'grains', 73, '150 g cooked', 42], ['Brown rice', 'grains', 68, '150 g cooked', 35],
    ['Basmati rice', 'grains', 58, '150 g cooked', 38], ['Quinoa', 'grains', 53, '150 g cooked', 32], ['Pearl barley', 'grains', 28, '150 g cooked', 40], ['Whole-grain pasta', 'grains', 48, '150 g cooked', 36],
    ['White pasta', 'grains', 49, '150 g cooked', 38], ['Couscous', 'grains', 65, '150 g cooked', 35], ['Rice cakes', 'grains', 82, '25 g', 20], ['Popcorn', 'grains', 65, '20 g', 15],
    ['Apple', 'fruit', 36, '1 medium (150 g)', 21], ['Orange', 'fruit', 43, '1 medium (150 g)', 18], ['Banana, ripe', 'fruit', 51, '1 medium (120 g)', 27], ['Strawberries', 'fruit', 40, '150 g', 11],
    ['Grapes', 'fruit', 59, '120 g', 22], ['Watermelon', 'fruit', 76, '150 g', 11], ['Mango', 'fruit', 51, '120 g', 18], ['Pineapple', 'fruit', 59, '120 g', 16], ['Kiwi', 'fruit', 53, '1 (75 g)', 11],
    ['Dates (Medjool)', 'fruit', 42, '2 dates (48 g)', 36], ['Raisins', 'fruit', 64, '30 g', 22],
    ['Carrots, boiled', 'veg', 39, '80 g', 7], ['Potato, boiled', 'veg', 78, '150 g', 26], ['Mashed potato', 'veg', 87, '150 g', 22], ['Sweet potato, boiled', 'veg', 63, '150 g', 27],
    ['Pumpkin', 'veg', 75, '80 g', 5], ['Beetroot', 'veg', 64, '80 g', 8], ['Sweetcorn', 'veg', 52, '80 g', 15], ['Tomato', 'veg', 15, '100 g', 4],
    ['Broccoli, spinach, courgette, salad', 'veg', 15, '80 g', 3],
    ['Lentils', 'legumes', 32, '150 g cooked', 30], ['Chickpeas', 'legumes', 28, '150 g cooked', 41], ['Kidney beans', 'legumes', 24, '150 g cooked', 34], ['Baked beans', 'legumes', 40, '150 g', 21],
    ['Green peas', 'legumes', 51, '80 g', 11], ['Hummus', 'legumes', 6, '50 g', 7],
    ['Milk', 'dairy', 31, '250 ml', 12], ['Plain yogurt', 'dairy', 35, '150 g', 8], ['Soy drink, unsweetened', 'dairy', 34, '250 ml', 4], ['Ice cream', 'dairy', 51, '60 g', 14],
    ['Dark chocolate (70 %)', 'treats', 23, '25 g', 8], ['Milk chocolate', 'treats', 43, '25 g', 14], ['Honey', 'treats', 61, '1 tbsp (20 g)', 16], ['Table sugar', 'treats', 65, '1 tsp (5 g)', 5],
    ['Maple syrup', 'treats', 54, '1 tbsp (20 g)', 13], ['Potato crisps', 'treats', 56, '30 g', 15], ['Almonds, walnuts', 'treats', 15, '30 g', 5],
    ['Orange juice', 'drinks', 50, '250 ml', 22], ['Cola', 'drinks', 63, '330 ml', 35], ['Sports drink', 'drinks', 78, '500 ml', 30], ['Glucose (the reference)', 'drinks', 100, '20 g', 20]
  ];
  var GROUPS = [['', 'All'], ['grains', '🌾 Grains & bread'], ['fruit', '🍎 Fruit'], ['veg', '🥕 Vegetables'], ['legumes', '🫘 Legumes'], ['dairy', '🥛 Dairy'], ['treats', '🍫 Sweets & snacks'], ['drinks', '🥤 Drinks']];
  function band(g) { return g <= 55 ? 'low' : g <= 69 ? 'med' : 'high'; }
  function gl(row) { return Math.round(row[2] * row[4] / 100); }
  function glBand(n) { return n <= 10 ? 'low' : n <= 19 ? 'med' : 'high'; }
  var BAND_NAME = { low: 'Low', med: 'Medium', high: 'High' };

  var view = { goal: '', group: '', band: '', q: '', sort: 'group' };

  App.SCREENS.guide = function () {
    var s = st().settings, goalKey = view.goal || (BY_GOAL[s.goal] ? s.goal : 'general');
    var chip = function (on, attr, label) { return '<button class="chip focusable' + (on ? ' on' : '') + '" ' + attr + '>' + label + '</button>'; };
    var q = view.q.trim().toLowerCase();
    var rows = GI.filter(function (r) {
      return (!view.group || r[1] === view.group) && (!view.band || band(r[2]) === view.band) && (!q || (r[0] + ' ' + r[3]).toLowerCase().indexOf(q) >= 0);
    });
    if (view.sort === 'gi') rows = rows.slice().sort(function (a, b) { return a[2] - b[2]; });
    else if (view.sort === 'gl') rows = rows.slice().sort(function (a, b) { return gl(a) - gl(b); });
    var goal = GOALS.filter(function (g) { return g.k === goalKey; })[0];
    App.$('#app').innerHTML = '<div class="screen ng-screen">' +
      '<div class="topbar"><h1>Nutrition guide</h1><div class="spacer"></div></div>' +
      '<div class="section-title"><h2>Tips for your goal</h2></div>' +
      '<div class="rc-chips">' + GOALS.map(function (g) { return chip(goalKey === g.k, 'data-ng-goal="' + g.k + '"', g.ico + ' ' + g.name); }).join('') + '</div>' +
      '<div class="ng-tips">' + BY_GOAL[goalKey].map(function (t, i) { return '<div class="panel ng-tip"><b><i class="ng-n">' + (i + 1) + '</i>' + t[0] + '</b><p>' + t[1] + '</p></div>'; }).join('') + '</div>' +
      '<div class="section-title"><h2>Everyday basics</h2></div>' +
      '<div class="ng-basics">' + BASICS.map(function (b) { return '<div class="panel ng-basic"><i>' + b[0] + '</i><div><b>' + b[1] + '</b><p>' + b[2] + '</p></div></div>'; }).join('') + '</div>' +
      '<div class="section-title"><h2>Glycaemic index (GI)</h2></div>' +
      '<div class="panel ng-gi-h"><p>The GI ranks carbohydrate foods from 0 to 100 by how quickly they raise blood glucose (glucose = 100). <b>Low ≤ 55 · medium 56–69 · high ≥ 70.</b> The glycaemic load (GL) also counts the portion: <b>low ≤ 10 · medium 11–19 · high ≥ 20.</b></p>' +
      '<ul><li>Pair carbs with protein, fat or fibre – the meal’s effect is usually lower than the food on its own.</li><li>Whole, intact grains, legumes and most fruit sit lower. Fine flours, instant products and very ripe fruit sit higher.</li><li>Cooking longer raises GI; cooked and then cooled potatoes, rice and pasta rise a little less.</li><li>A low GI does not make a food healthy (chocolate is low) and a high GI is not “bad”: after a long hard session, faster carbs help refill energy.</li></ul></div>' +
      '<input class="field focusable rc-search" id="ngQ" type="search" placeholder="Search foods…" value="' + esc(view.q) + '" autocomplete="off">' +
      '<div class="rc-chips">' + GROUPS.map(function (g) { return chip(view.group === g[0], 'data-ng-group="' + g[0] + '"', g[1]); }).join('') + '</div>' +
      '<div class="rc-chips">' + chip(!view.band, 'data-ng-band=""', 'Any GI') + ['low', 'med', 'high'].map(function (b) { return chip(view.band === b, 'data-ng-band="' + b + '"', '<i class="ng-dot ' + b + '"></i> ' + BAND_NAME[b] + ' GI'); }).join('') +
      '<span class="ng-sep"></span>' + [['group', 'Sort: groups'], ['gi', 'Sort: GI ↑'], ['gl', 'Sort: GL ↑']].map(function (x) { return chip(view.sort === x[0], 'data-ng-sort="' + x[0] + '"', x[1]); }).join('') + '</div>' +
      (rows.length ? '<div class="panel ng-table-wrap"><table class="ng-table"><thead><tr><th>Food</th><th>Serving</th><th>Carbs</th><th>GI</th><th>GL</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var g = gl(r);
          return '<tr><td>' + r[0] + '</td><td>' + r[3] + '</td><td>' + r[4] + ' g</td><td><span class="ng-b ' + band(r[2]) + '">' + r[2] + '</span></td><td><span class="ng-b ' + glBand(g) + '">' + g + '</span></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty-state"><div class="es-ico">🔎</div><h2>Nothing matches</h2><p>Try another word or clear the filters.</p></div>') +
      '<div class="hint">GI values are rounded from published tables and vary with variety, ripeness, cooking and processing; the effect of a real meal differs from a single food. This is general information, not medical advice. If you have diabetes or another condition, follow your doctor’s or dietitian’s guidance.</div>' +
      '<div class="hint">Nutrition tips are general information for healthy adults – not a diet plan or medical advice. If you are pregnant, under 18, or have a health condition, talk to a professional before changing how you eat.</div></div>';
    $$('[data-ng-goal]').forEach(function (b) { b.onclick = function () { view.goal = b.getAttribute('data-ng-goal'); App.refresh(); }; });
    $$('[data-ng-group]').forEach(function (b) { b.onclick = function () { view.group = b.getAttribute('data-ng-group'); App.refresh(); }; });
    $$('[data-ng-band]').forEach(function (b) { b.onclick = function () { view.band = b.getAttribute('data-ng-band'); App.refresh(); }; });
    $$('[data-ng-sort]').forEach(function (b) { b.onclick = function () { view.sort = b.getAttribute('data-ng-sort'); App.refresh(); }; });
    var qi = $('#ngQ'); if (qi) qi.oninput = function () { view.q = qi.value; var v = qi.value; App.refresh(); var q2 = $('#ngQ'); q2.focus(); q2.setSelectionRange(v.length, v.length); };
  };

  window.NutriGuide = {
    GI: GI, GOALS: GOALS, BY_GOAL: BY_GOAL, BASICS: BASICS, band: band, gl: gl,
    entry: function () {
      return '<button class="panel rc-entry focusable ng-entry" data-go="guide"><div class="rc-entry-t"><b>📖 Nutrition guide</b><small>Tips for your goal, everyday basics and a glycaemic-index (GI) table</small></div></button>';
    }
  };
});
