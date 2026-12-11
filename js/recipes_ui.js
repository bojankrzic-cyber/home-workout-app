/*
 * Recipes UI (Nourish): browse → cook → log in one tap → shopping list.
 * Screens: recipes (list + filters), recipe (detail), shopping.
 */
(window.FS_MODULES = window.FS_MODULES || []).push(function (App) {
  'use strict';
  var R = window.Recipes, N = window.Nutrition, esc = App.esc, $ = App.$, $$ = App.$$, U = App.ui;
  function st() { return App.state(); }
  function ymd() { return N.ymd(); }
  var MEAL = { breakfast: ['Breakfast', '🍳'], lunch: ['Lunch', '🥗'], dinner: ['Dinner', '🍲'], snack: ['Snacks', '🍎'] };
  var view = { meal: '', tag: '', q: '', fav: false };
  var DIET_ICO = { vegan: '🌱', vegetarian: '🥚', pescatarian: '🐟', keto: '🥑', lowcarb: '🥦', med: '🫒', gf: '🌾', df: '🥛' };
  function isDiet(k) { return R.DIETS.some(function (d) { return d[0] === k; }); }

  function favs() { var s = st().settings; return s.recipeFav = s.recipeFav || []; }
  function isFav(id) { return favs().indexOf(id) >= 0; }
  function toggleFav(id) { var f = favs(), i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.push(id); App.save(); }
  function shop() { var s = st().settings; s.shop = s.shop || { r: {}, done: {} }; s.shop.r = s.shop.r || {}; s.shop.done = s.shop.done || {}; return s.shop; }
  function shopCount() { return Object.keys(shop().r).length; }
  function img(r, cls) { return '<div class="rc-img ' + (cls || '') + '"><span class="rc-emoji" aria-hidden="true">' + r.emoji + '</span><img src="img/recipes/' + r.id + '.webp" alt="" loading="lazy" decoding="async" onload="this.classList.add(\'in\')" onerror="this.remove()"></div>'; }
  function heart(id) { return '<button class="rc-heart focusable' + (isFav(id) ? ' on' : '') + '" data-rfav="' + id + '" aria-label="Favourite" aria-pressed="' + isFav(id) + '">' + (isFav(id) ? '♥' : '♡') + '</button>'; }

  function card(r) {
    var m = R.macros(r);
    return '<div class="rc-card focusable" tabindex="0" data-go="recipe" data-p=\'{"id":"' + r.id + '"}\' data-fid="rc-' + r.id + '">' + img(r) + heart(r.id) +
      '<div class="rc-body"><b>' + esc(r.name) + '</b><div class="rc-meta"><span>⏱ ' + r.min + ' min</span><span>' + m.kcal + ' kcal</span></div>' +
      '<span class="rc-pill' + (m.p >= 30 ? ' hi' : '') + '">' + m.p + ' g protein</span></div></div>';
  }

  // ------------------------------------------------------------------ list
  App.SCREENS.recipes = function (p) {
    if (p && p.tag != null && !p.used) { p.used = true; view.tag = p.tag; view.meal = ''; view.q = ''; view.fav = false; }
    var s = st(), t = N.targets(s.settings), tot = N.total(N.entries(s, ymd())), left = t ? t.p - tot.p : 0;
    var list = R.find({ meal: view.meal, tag: view.tag, q: view.q, fav: view.fav ? favs() : null });
    var chip = function (on, attr, label) { return '<button class="chip focusable' + (on ? ' on' : '') + '" ' + attr + '>' + label + '</button>'; };
    var forYou = !view.meal && !view.tag && !view.q && !view.fav ? R.suggest(left, new Date().getHours(), 4) : [];
    App.$('#app').innerHTML = '<div class="screen rc-screen">' +
      '<div class="topbar"><h1>Recipes</h1><div class="spacer"></div><button class="btn sm focusable" data-go="shopping">🛒 Shopping list' + (shopCount() ? ' · ' + shopCount() : '') + '</button></div>' +
      '<input class="field focusable rc-search" id="rcQ" type="search" placeholder="Search recipes or ingredients…" value="' + esc(view.q) + '" autocomplete="off">' +
      '<div class="rc-chips">' + chip(!view.meal && !view.fav, 'data-rm=""', 'All') + Object.keys(MEAL).map(function (k) { return chip(view.meal === k, 'data-rm="' + k + '"', MEAL[k][1] + ' ' + MEAL[k][0]); }).join('') + chip(view.fav, 'data-rfavf="1"', '♥ Favourites') + '</div>' +
      '<div class="rc-chips">' + R.FILTERS.filter(function (f) { return !isDiet(f[0]); }).map(function (f) { return chip(view.tag === f[0], 'data-rt="' + f[0] + '"', f[1]); }).join('') + '</div>' +
      '<div class="rc-diet-h">Diets &amp; preferences</div><div class="rc-chips">' + R.DIETS.filter(function (f) { return R.find({ tag: f[0] }).length; }).map(function (f) { return chip(view.tag === f[0], 'data-rt="' + f[0] + '"', DIET_ICO[f[0]] + ' ' + f[1]); }).join('') + '</div>' +
      (window.NutriGuide ? '<button class="panel rc-guide focusable" data-go="guide"><b>📖 Nutrition guide &amp; GI table</b><small>Everyday basics, tips for your goal, glycaemic index of common foods</small></button>' : '') +
      (forYou.length ? '<div class="section-title"><h2>' + (t && left >= 20 ? left + ' g protein to go – try these' : 'Good for right now') + '</h2></div><div class="rc-strip">' + forYou.map(card).join('') + '</div>' : '') +
      '<div class="section-title"><h2>' + (forYou.length ? 'All recipes' : list.length + (list.length === 1 ? ' recipe' : ' recipes')) + '</h2></div>' +
      (list.length ? '<div class="rc-grid">' + list.map(card).join('') + '</div>' : '<div class="empty-state"><div class="es-ico">🍽️</div><h2>Nothing matches</h2><p>' + (view.fav ? 'Tap ♡ on a recipe to keep it here.' : 'Try another filter or search word.') + '</p></div>') +
      '<div class="hint">Nutrition values are calculated from the ingredients and are estimates. Cooking times are approximate.</div></div>';
    $$('[data-rm]').forEach(function (b) { b.onclick = function () { view.meal = b.getAttribute('data-rm'); view.fav = false; App.refresh(); }; });
    $$('[data-rt]').forEach(function (b) { b.onclick = function () { view.tag = view.tag === b.getAttribute('data-rt') ? '' : b.getAttribute('data-rt'); App.refresh(); }; });
    $$('[data-rfavf]').forEach(function (b) { b.onclick = function () { view.fav = !view.fav; view.meal = ''; App.refresh(); }; });
    var q = $('#rcQ'); if (q) q.oninput = function () { view.q = q.value; var v = q.value; App.refresh(); var q2 = $('#rcQ'); q2.focus(); q2.setSelectionRange(v.length, v.length); };
    bindHearts();
  };
  function bindHearts() {
    $$('[data-rfav]').forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); e.preventDefault(); toggleFav(b.getAttribute('data-rfav')); var on = isFav(b.getAttribute('data-rfav')); b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡'; b.setAttribute('aria-pressed', on); if (view.fav && !on) App.refresh(); };
    });
  }

  // ------------------------------------------------------------------ detail
  var cookServ = {}, ticked = {};
  App.SCREENS.recipe = function (p) {
    var r = R.BY[p.id]; if (!r) { App.back(); return; }
    var sv = cookServ[r.id] || r.servings, k = sv / r.servings, m = R.macros(r), dt = R.diet(r), tg = R.tags(r), gi = R.gi(r);
    var tk = ticked[r.id] = ticked[r.id] || {};
    var prod = window.Products && Products.ITEMS.filter(function (x) { return x.id === 'protein'; })[0], g = prod && /(\d+) g/.exec(prod.claim || '');
    var macro = function (v, l, c) { return '<div class="rc-mac"><b>' + v + '</b><span>' + l + '</span></div>'; };
    App.$('#app').innerHTML = '<div class="screen rc-detail">' +
      '<div class="rc-hero">' + img(r, 'big') + heart(r.id) + '</div>' +
      '<div class="rc-head"><h1>' + esc(r.name) + '</h1>' +
      '<div class="rc-tags"><span class="rc-tag">⏱ ' + r.min + ' min</span>' + (dt ? '<span class="rc-tag green">' + (dt === 'vegan' ? '🌱 Vegan' : '🥚 Vegetarian') + '</span>' : '') +
      (tg.indexOf('protein') >= 0 ? '<span class="rc-tag hi">High protein</span>' : '') + (r.prep ? '<span class="rc-tag">Meal prep</span>' : '') + (r.nocook ? '<span class="rc-tag">No cooking</span>' : '') +
        R.DIETS.filter(function (d) { return d[0] !== 'vegan' && d[0] !== 'vegetarian' && tg.indexOf(d[0]) >= 0; }).map(function (d) { return '<span class="rc-tag green">' + DIET_ICO[d[0]] + ' ' + d[1] + '</span>'; }).join('') +
        (gi != null ? '<span class="rc-tag">GI ≈ ' + gi + ' · ' + { low: 'low', med: 'medium', high: 'high' }[R.giBand(gi)] + '</span>' : '') + '</div></div>' +
      '<div class="panel rc-macros"><div class="rc-mac-h">Per serving</div><div class="rc-mac-row">' + macro(m.kcal, 'kcal') + macro(m.p + ' g', 'protein') + macro(m.c + ' g', 'carbs') + macro(m.f + ' g', 'fat') + '</div></div>' +
      '<div class="panel"><div class="rc-sec-h"><h2>Ingredients</h2><div class="rc-step"><button class="btn sm ghost focusable" data-sv="-1" aria-label="Fewer servings">−</button><span>' + sv + (sv === 1 ? ' serving' : ' servings') + '</span><button class="btn sm ghost focusable" data-sv="1" aria-label="More servings">＋</button></div></div>' +
      '<ul class="rc-ing">' + r.ing.map(function (i, n) {
        var d = R.ING[i[0]], a = R.amount(i[0], i[1], k);
        return '<li><button class="rc-ing-b focusable' + (tk[n] ? ' done' : '') + '" data-tk="' + n + '"><i>' + (tk[n] ? '✓' : '') + '</i><span class="rc-ing-n">' + esc(d.n) + '</span><span class="rc-ing-a">' + esc(a) + '</span></button></li>';
      }).join('') + '</ul></div>' +
      '<div class="panel"><div class="rc-sec-h"><h2>Method</h2></div><ol class="rc-steps">' + r.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>' +
      (r.tip ? '<div class="panel rc-tip">💡 ' + esc(r.tip) + '</div>' : '') +
      (r.boost && prod && g ? '<button class="panel rc-boost focusable" data-go="product" data-p=\'{"id":"protein","src":"recipe"}\'><b>Add a scoop for more protein</b><small>' + esc(prod.name) + ' · ' + g[1] + ' g protein per serving</small></button>' : '') +
      '<div class="hint">Nutrition values are calculated from the ingredients and are estimates.</div>' +
      '<div class="rc-bar"><button class="btn primary focusable" id="rcLog" data-autofocus>＋ Log this meal</button><button class="btn focusable" id="rcShop">' + (shop().r[r.id] ? '✓ On shopping list' : '🛒 Add to list') + '</button></div></div>';
    $$('[data-sv]').forEach(function (b) { b.onclick = function () { cookServ[r.id] = Math.max(1, Math.min(12, sv + +b.getAttribute('data-sv'))); App.refresh(); }; });
    $$('[data-tk]').forEach(function (b) { b.onclick = function () { var n = b.getAttribute('data-tk'); tk[n] = !tk[n]; b.classList.toggle('done', !!tk[n]); b.querySelector('i').textContent = tk[n] ? '✓' : ''; }; });
    bindHearts();
    $('#rcShop').onclick = function () {
      var sh = shop(); if (sh.r[r.id]) { delete sh.r[r.id]; App.toast('Removed from your shopping list'); } else { sh.r[r.id] = sv; App.toast('Added to your shopping list'); }
      App.save(); App.refresh();
    };
    $('#rcLog').onclick = function () { logSheet(r); };
  };

  function logSheet(r) {
    var m = R.macros(r), meal = r.meal, qty = 1, w = document.createElement('div');
    w.className = 'sheet-wrap rc-sheet'; w.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"></div>';
    w.addEventListener('click', function (e) { if (e.target === w) w.remove(); });
    document.body.appendChild(w);
    var sh = w.querySelector('.sheet');
    function draw() {
      var t = { kcal: Math.round(m.kcal * qty), p: Math.round(m.p * qty), c: Math.round(m.c * qty), f: Math.round(m.f * qty) };
      sh.innerHTML = '<div class="sh-grab"></div><h3>' + esc(r.name) + '</h3>' +
        '<div class="opt-row">' + Object.keys(MEAL).map(function (k) { return '<button class="chip focusable' + (meal === k ? ' on' : '') + '" data-lm="' + k + '">' + MEAL[k][1] + ' ' + MEAL[k][0] + '</button>'; }).join('') + '</div>' +
        '<div class="opt-row">' + [0.5, 1, 1.5, 2].map(function (v) { return '<button class="chip focusable' + (qty === v ? ' on' : '') + '" data-lq="' + v + '">' + (v === 0.5 ? '½' : v) + ' ×</button>'; }).join('') + '</div>' +
        '<div class="panel nr-fi-total"><b>' + t.kcal + ' kcal</b> · ' + t.p + ' g protein · ' + t.c + ' g carbs · ' + t.f + ' g fat</div>' +
        '<div class="actions"><button class="btn primary focusable" id="lgAdd" data-autofocus>Add to today</button><button class="btn ghost focusable" id="lgX">Cancel</button></div>';
      $$('[data-lm]', sh).forEach(function (b) { b.onclick = function () { meal = b.getAttribute('data-lm'); draw(); }; });
      $$('[data-lq]', sh).forEach(function (b) { b.onclick = function () { qty = +b.getAttribute('data-lq'); draw(); }; });
      sh.querySelector('#lgX').onclick = function () { w.remove(); };
      sh.querySelector('#lgAdd').onclick = function () {
        N.add(st(), ymd(), meal, { name: r.name, serving: '1 serving', kcal: m.kcal, p: m.p, c: m.c, f: m.f }, qty);
        App.save(); w.remove(); App.toast('Logged ' + r.name); App.go('nutrition', {}, true);
      };
    }
    draw();
  }

  // ------------------------------------------------------------------ shopping list
  App.SCREENS.shopping = function () {
    var sh = shop(), ids = Object.keys(sh.r).filter(function (id) { return R.BY[id]; }), groups = R.shopping(sh.r);
    var total = 0, done = 0; groups.forEach(function (g) { g.items.forEach(function (i) { total++; if (sh.done[i.id]) done++; }); });
    App.$('#app').innerHTML = '<div class="screen rc-screen"><div class="topbar"><h1>Shopping list</h1><div class="spacer"></div>' + (total ? '<button class="btn sm ghost focusable" id="shCopy">Copy</button>' : '') + '</div>' +
      (ids.length ? '<div class="rc-chips">' + ids.map(function (id) { return '<span class="rc-tag">' + R.BY[id].emoji + ' ' + esc(R.BY[id].name) + ' · ' + sh.r[id] + '× <button class="rc-x focusable" data-shx="' + id + '" aria-label="Remove">✕</button></span>'; }).join('') + '</div>' +
        '<div class="hint">' + done + ' of ' + total + ' items ticked' + (done ? ' · <button class="chip focusable" id="shClear">Clear ticked</button>' : '') + '</div>' +
        groups.map(function (g) { return '<div class="panel"><div class="rc-sec-h"><h2>' + esc(g.name) + '</h2></div><ul class="rc-ing">' + g.items.map(function (i) {
          return '<li><button class="rc-ing-b focusable' + (sh.done[i.id] ? ' done' : '') + '" data-sd="' + i.id + '"><i>' + (sh.done[i.id] ? '✓' : '') + '</i><span class="rc-ing-n">' + esc(i.n) + '</span><span class="rc-ing-a">' + esc(i.text) + '</span></button></li>'; }).join('') + '</ul></div>'; }).join('') +
        '<div class="actions"><button class="btn focusable" data-go="recipes">＋ Add more recipes</button></div>'
        : '<div class="empty-state"><div class="es-ico">🛒</div><h2>Your list is empty</h2><p>Open a recipe and tap “Add to list” – the ingredients of all your recipes are combined here.</p><button class="btn primary focusable" data-go="recipes" data-autofocus>Browse recipes</button></div>') + '</div>';
    $$('[data-sd]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-sd'); sh.done[id] = !sh.done[id]; App.save(); App.refresh(); }; });
    $$('[data-shx]').forEach(function (b) { b.onclick = function () { delete sh.r[b.getAttribute('data-shx')]; App.save(); App.refresh(); }; });
    var cl = $('#shClear'); if (cl) cl.onclick = function () { sh.done = {}; App.save(); App.refresh(); };
    var cp = $('#shCopy'); if (cp) cp.onclick = function () {
      var txt = groups.map(function (g) { return g.name + '\n' + g.items.filter(function (i) { return !sh.done[i.id]; }).map(function (i) { return '☐ ' + i.n + (i.text ? ' – ' + i.text : ''); }).join('\n'); }).join('\n\n');
      if (navigator.share) navigator.share({ text: txt }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { App.toast('List copied'); }, function () { App.toast('Could not copy'); });
    };
  };

  // entry card used on the Nourish screen
  window.RecipesUI = {
    entry: function (left) {
      var picks = R.suggest(left, new Date().getHours(), 3);
      return '<button class="panel rc-entry focusable" data-go="recipes" data-p=\'{"tag":"' + (left >= 20 ? 'protein' : '') + '"}\'><div class="rc-entry-t"><b>🍽️ Healthy recipes</b><small>' + (left >= 20 ? 'High-protein ideas for what’s left today' : 'Quick, balanced and easy to log') + '</small></div>' +
        '<div class="rc-thumbs">' + picks.map(function (r) { return img(r, 'sm'); }).join('') + '</div></button>';
    }
  };
});
