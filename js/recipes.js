/*
 * Recipes for Nourish – healthy, quick, high-protein dishes that log in one tap.
 *
 * Macros are COMPUTED from the ingredient list (per 100 g values below), so the numbers on a recipe always
 * match what the nutrition log stores. Optional ingredients (opt: true) are shown but not counted.
 *
 * settings.recipeFav = [ids]            favourites
 * settings.shop      = { r: { id: servings }, done: { 'ingredient:id': true } }   shopping list
 * The engine (Recipes.*) has no DOM and is unit-tested in Node (tools/recipes.cjs).
 */
(function (global) {
  'use strict';
  function r1(n) { return Math.round(n * 10) / 10; }

  // per 100 g: [kcal, protein, carbs, fat]; cat = shopping aisle; d = 'vegan' | 'veg' | '' (meat, fish)
  var CATS = [['produce', 'Fruit & vegetables'], ['protein', 'Meat, fish & tofu'], ['dairy', 'Dairy & eggs'], ['grain', 'Grains, bread & pasta'], ['pantry', 'Pantry']];
  var ING = {
    oats: { n: 'Rolled oats', v: [370, 13, 60, 7], c: 'grain', d: 'vegan' },
    chia: { n: 'Chia seeds', v: [486, 17, 42, 31], c: 'pantry', d: 'vegan' },
    milk: { n: 'Milk', v: [50, 3.4, 5, 1.9], c: 'dairy', d: 'veg', liquid: true },
    soymilk: { n: 'Unsweetened soy milk', v: [33, 3.3, 0.5, 1.8], c: 'dairy', d: 'vegan', liquid: true },
    skyr: { n: 'Skyr', v: [63, 11, 4, 0.2], c: 'dairy', d: 'veg' },
    yogurt: { n: 'Greek yogurt', v: [73, 10, 4, 2], c: 'dairy', d: 'veg' },
    cottage: { n: 'Cottage cheese', v: [98, 11, 3.4, 4.3], c: 'dairy', d: 'veg' },
    feta: { n: 'Feta', v: [264, 14, 4, 21], c: 'dairy', d: 'veg' },
    parmesan: { n: 'Parmesan', v: [431, 38, 4, 29], c: 'dairy', d: '' },
    egg: { n: 'Egg', v: [143, 12.6, 0.7, 9.5], c: 'dairy', d: 'veg', unit: [55, 'egg', 'eggs'] },
    berries: { n: 'Mixed berries', v: [45, 0.8, 10, 0.4], c: 'produce', d: 'vegan' },
    strawberry: { n: 'Strawberries', v: [32, 0.7, 7.7, 0.3], c: 'produce', d: 'vegan' },
    banana: { n: 'Banana', v: [89, 1.1, 23, 0.3], c: 'produce', d: 'vegan', unit: [120, 'banana', 'bananas'] },
    apple: { n: 'Apple', v: [52, 0.3, 14, 0.2], c: 'produce', d: 'vegan', unit: [150, 'apple', 'apples'] },
    avocado: { n: 'Avocado', v: [160, 2, 9, 15], c: 'produce', d: 'vegan' },
    tomato: { n: 'Tomatoes', v: [18, 0.9, 3.9, 0.2], c: 'produce', d: 'vegan' },
    cucumber: { n: 'Cucumber', v: [15, 0.7, 3.6, 0.1], c: 'produce', d: 'vegan' },
    pepper: { n: 'Bell pepper', v: [31, 1, 6, 0.3], c: 'produce', d: 'vegan' },
    carrot: { n: 'Carrots', v: [41, 0.9, 10, 0.2], c: 'produce', d: 'vegan' },
    onion: { n: 'Onion', v: [40, 1.1, 9.3, 0.1], c: 'produce', d: 'vegan' },
    redcabbage: { n: 'Red cabbage', v: [31, 1.4, 7, 0.2], c: 'produce', d: 'vegan' },
    broccoli: { n: 'Broccoli', v: [34, 2.8, 7, 0.4], c: 'produce', d: 'vegan' },
    spinach: { n: 'Spinach', v: [23, 2.9, 3.6, 0.4], c: 'produce', d: 'vegan' },
    potato: { n: 'Potatoes', v: [77, 2, 17, 0.1], c: 'produce', d: 'vegan' },
    sweetpotato: { n: 'Sweet potato', v: [86, 1.6, 20, 0.1], c: 'produce', d: 'vegan' },
    lemon: { n: 'Lemon', v: [29, 1.1, 9, 0.3], c: 'produce', d: 'vegan' },
    garlic: { n: 'Garlic', v: [149, 6.4, 33, 0.5], c: 'produce', d: 'vegan' },
    ginger: { n: 'Fresh ginger', v: [80, 1.8, 18, 0.8], c: 'produce', d: 'vegan' },
    parsley: { n: 'Fresh herbs', v: [36, 3, 6, 0.8], c: 'produce', d: 'vegan' },
    olives: { n: 'Olives', v: [115, 0.8, 6, 11], c: 'pantry', d: 'vegan' },
    chicken: { n: 'Chicken breast', v: [120, 22.5, 0, 2.6], c: 'protein', d: '' },
    turkey: { n: 'Turkey mince', v: [130, 20, 0, 5], c: 'protein', d: '' },
    salmon: { n: 'Salmon fillet', v: [208, 20, 0, 13], c: 'protein', d: '' },
    tuna: { n: 'Tuna in water, drained', v: [116, 26, 0, 1], c: 'protein', d: '' },
    tofu: { n: 'Firm tofu', v: [120, 13, 2.5, 7], c: 'protein', d: 'vegan' },
    chickpeas: { n: 'Chickpeas, cooked', v: [164, 9, 27, 2.6], c: 'pantry', d: 'vegan' },
    lentils: { n: 'Lentils, cooked', v: [116, 9, 20, 0.4], c: 'pantry', d: 'vegan' },
    redlentils: { n: 'Red lentils, dry', v: [340, 25, 60, 1.1], c: 'pantry', d: 'vegan' },
    beans: { n: 'Kidney or black beans, cooked', v: [127, 8.7, 23, 0.5], c: 'pantry', d: 'vegan' },
    corn: { n: 'Sweetcorn', v: [85, 3, 17, 1.3], c: 'pantry', d: 'vegan' },
    quinoa: { n: 'Quinoa, dry', v: [368, 14, 64, 6], c: 'grain', d: 'vegan' },
    rice: { n: 'Rice, dry', v: [355, 8, 78, 0.9], c: 'grain', d: 'vegan' },
    pasta: { n: 'Whole-grain pasta, dry', v: [350, 13, 66, 2.5], c: 'grain', d: 'vegan' },
    bread: { n: 'Whole-grain bread', v: [250, 10, 41, 3.5], c: 'grain', d: 'vegan', unit: [35, 'slice', 'slices'] },
    wrap: { n: 'Whole-wheat wraps', v: [300, 9, 50, 7], c: 'grain', d: 'vegan', unit: [60, 'wrap', 'wraps'] },
    hummus: { n: 'Hummus', v: [166, 8, 14, 10], c: 'pantry', d: 'vegan' },
    coconut: { n: 'Light coconut milk', v: [90, 0.9, 2, 9], c: 'pantry', d: 'vegan', liquid: true },
    tomatoes: { n: 'Chopped tomatoes (can)', v: [21, 1.2, 4, 0.2], c: 'pantry', d: 'vegan' },
    passata: { n: 'Tomato passata', v: [32, 1.5, 6, 0.2], c: 'pantry', d: 'vegan' },
    stock: { n: 'Vegetable stock', v: [5, 0.2, 0.9, 0.1], c: 'pantry', d: 'vegan', liquid: true },
    oil: { n: 'Olive oil', v: [884, 0, 0, 100], c: 'pantry', d: 'vegan', liquid: true },
    soy: { n: 'Soy sauce', v: [53, 8, 5, 0.6], c: 'pantry', d: 'vegan', liquid: true },
    curry: { n: 'Curry powder', v: [325, 14, 56, 14], c: 'pantry', d: 'vegan' },
    honey: { n: 'Honey', v: [304, 0.3, 82, 0], c: 'pantry', d: 'veg' },
    maple: { n: 'Maple syrup', v: [260, 0, 67, 0.1], c: 'pantry', d: 'vegan' },
    almonds: { n: 'Almonds', v: [579, 21, 22, 50], c: 'pantry', d: 'vegan' },
    walnuts: { n: 'Walnuts', v: [654, 15, 14, 65], c: 'pantry', d: 'vegan' },
    spices: { n: 'Salt, pepper and spices', v: [0, 0, 0, 0], c: 'pantry', d: 'vegan', free: true },
    cinnamon: { n: 'Cinnamon', v: [0, 0, 0, 0], c: 'pantry', d: 'vegan', free: true }
  };

  // Recipe: id, name, meal, min, servings, emoji, ing: [[ingredientId, grams, optional?]], steps, tip, prep (meal-prep friendly), nocook, boost (protein powder fits)
  var LIST = [
    { id: 'overnight_oats', name: 'Overnight oats with berries', meal: 'breakfast', min: 5, servings: 1, emoji: '🫐', nocook: true, prep: true, boost: true,
      ing: [['oats', 50], ['chia', 10], ['milk', 150], ['yogurt', 80], ['berries', 80], ['honey', 7]],
      steps: ['Stir the oats, chia seeds, milk and yogurt in a jar.', 'Close the jar and leave it in the fridge overnight, or at least 4 hours.', 'Top with berries and a drizzle of honey and enjoy cold.'],
      tip: 'Make 3 jars at once – they keep 3 days in the fridge. Plant milk works too.' },
    { id: 'veggie_omelette', name: 'Veggie omelette with toast', meal: 'breakfast', min: 10, servings: 1, emoji: '🍳',
      ing: [['egg', 165], ['spinach', 40], ['tomato', 60], ['pepper', 40], ['feta', 20], ['oil', 5], ['bread', 70], ['spices', 0]],
      steps: ['Chop the pepper and tomato and roughly chop the spinach.', 'Whisk the eggs with a pinch of salt and pepper.', 'Soften the pepper in the oil for 2 minutes, add the spinach and tomato for 1 minute.', 'Pour in the eggs, cook on medium heat for 3 minutes, crumble the feta over and fold.', 'Serve with the toasted bread.'],
      tip: 'Ready in 10 minutes – a solid start with about 30 g of protein.' },
    { id: 'skyr_berry_bowl', name: 'Skyr bowl with berries and almonds', meal: 'breakfast', min: 5, servings: 1, emoji: '🥣', nocook: true,
      ing: [['skyr', 250], ['berries', 80], ['almonds', 15], ['oats', 20], ['honey', 7]],
      steps: ['Spoon the skyr into a bowl.', 'Top with the berries, chopped almonds and oats.', 'Finish with a drizzle of honey.'],
      tip: 'The fastest high-protein breakfast: no cooking, no dishes.' },
    { id: 'banana_oat_pancakes', name: 'Banana oat pancakes', meal: 'breakfast', min: 20, servings: 2, emoji: '🥞', prep: true, boost: true,
      ing: [['oats', 100], ['banana', 120], ['egg', 110], ['milk', 80], ['oil', 5], ['yogurt', 100], ['berries', 100], ['maple', 20]],
      steps: ['Blend the oats, banana, eggs and milk into a smooth batter. Let it rest for 5 minutes.', 'Heat a non-stick pan with a little oil on medium heat.', 'Pour small pancakes and cook 2–3 minutes per side until golden.', 'Serve with the yogurt, berries and a little maple syrup.'],
      tip: 'Batter without sugar – the banana sweetens it. Freeze leftovers.' },
    { id: 'avocado_egg_toast', name: 'Avocado egg toast', meal: 'breakfast', min: 10, servings: 1, emoji: '🥑',
      ing: [['bread', 70], ['avocado', 70], ['egg', 110], ['tomato', 40], ['lemon', 5], ['spices', 0]],
      steps: ['Boil the eggs for 6½ minutes, then cool them in cold water and peel.', 'Toast the bread and mash the avocado with a squeeze of lemon, salt and pepper.', 'Spread the avocado on the toast, top with tomato slices and the halved eggs.'],
      tip: 'Add chili flakes or fresh herbs for a little kick.' },
    { id: 'tofu_scramble', name: 'Turmeric tofu scramble', meal: 'breakfast', min: 15, servings: 2, emoji: '🍳', prep: true,
      ing: [['tofu', 300], ['spinach', 100], ['tomato', 150], ['onion', 60], ['oil', 10], ['bread', 100], ['spices', 0]],
      steps: ['Dice the onion and tomatoes and crumble the tofu with a fork.', 'Soften the onion in the oil for 3 minutes.', 'Add the tofu with a teaspoon of turmeric, salt and pepper and cook 4 minutes.', 'Stir in the spinach and tomatoes for 2 minutes and serve with toast.'],
      tip: 'A plant-based breakfast with about 25 g of protein per portion.' },

    { id: 'chicken_quinoa_bowl', name: 'Chicken quinoa bowl', meal: 'lunch', min: 25, servings: 2, emoji: '🥗', prep: true,
      ing: [['chicken', 300], ['quinoa', 80], ['cucumber', 150], ['tomato', 150], ['avocado', 100], ['redcabbage', 80], ['oil', 10], ['lemon', 20], ['spices', 0]],
      steps: ['Cook the quinoa according to the pack, about 12 minutes, then let it cool a little.', 'Season the chicken with salt, pepper and paprika and cook in a pan with the oil for 6 minutes per side. Rest 5 minutes and slice.', 'Dice the cucumber and tomatoes and shred the cabbage.', 'Build the bowls with quinoa, vegetables, chicken and sliced avocado. Finish with lemon juice.'],
      tip: 'Cook a double batch of chicken and quinoa for tomorrow.' },
    { id: 'tuna_chickpea_salad', name: 'Tuna chickpea salad', meal: 'lunch', min: 10, servings: 2, emoji: '🥗', nocook: true,
      ing: [['tuna', 240], ['chickpeas', 240], ['cucumber', 120], ['onion', 40], ['parsley', 15], ['oil', 15], ['lemon', 30], ['spices', 0]],
      steps: ['Drain the tuna and chickpeas.', 'Dice the cucumber and thinly slice the onion.', 'Mix everything in a bowl with chopped herbs, olive oil, lemon juice, salt and pepper.'],
      tip: 'No cooking, and about 40 g of protein per bowl.' },
    { id: 'lentil_soup', name: 'Red lentil vegetable soup', meal: 'lunch', min: 30, servings: 3, emoji: '🍲', prep: true,
      ing: [['redlentils', 180], ['carrot', 150], ['onion', 100], ['passata', 200], ['garlic', 10], ['stock', 600], ['oil', 15], ['lemon', 20], ['bread', 105], ['spices', 0]],
      steps: ['Dice the onion and carrots and mince the garlic.', 'Soften them in the oil for 5 minutes.', 'Add the rinsed lentils, passata and stock with cumin, salt and pepper. Simmer 20 minutes.', 'Blend part of the soup for a creamy texture and finish with lemon juice. Serve with bread.'],
      tip: 'Keeps 4 days in the fridge and freezes well – perfect for meal prep.' },
    { id: 'greek_chicken_salad', name: 'Greek chicken salad', meal: 'lunch', min: 20, servings: 2, emoji: '🥙',
      ing: [['chicken', 300], ['cucumber', 200], ['tomato', 250], ['onion', 50], ['olives', 50], ['feta', 80], ['oil', 15], ['lemon', 20], ['spices', 0]],
      steps: ['Season the chicken with oregano, salt and pepper and cook in a hot pan for 5–6 minutes per side. Rest and slice.', 'Chop the cucumber, tomatoes and onion into chunky pieces.', 'Toss with the olives, oil and lemon juice, top with the chicken and crumbled feta.'],
      tip: 'Dress it just before eating so it stays crisp.' },
    { id: 'hummus_veggie_wrap', name: 'Hummus veggie wrap', meal: 'lunch', min: 10, servings: 2, emoji: '🌯', nocook: true,
      ing: [['wrap', 120], ['hummus', 120], ['chickpeas', 100], ['carrot', 100], ['cucumber', 100], ['spinach', 60], ['pepper', 80]],
      steps: ['Grate the carrot and slice the cucumber and pepper.', 'Spread the hummus over the wraps and add the spinach, vegetables and chickpeas.', 'Roll tightly, cut in half and serve.'],
      tip: 'Pack it for work – it holds up for hours.' },
    { id: 'turkey_sweet_potato_bowl', name: 'Turkey and sweet potato bowl', meal: 'lunch', min: 30, servings: 2, emoji: '🍠', prep: true,
      ing: [['turkey', 300], ['sweetpotato', 300], ['broccoli', 200], ['beans', 150], ['oil', 10], ['lemon', 20], ['spices', 0]],
      steps: ['Cut the sweet potato into cubes and roast at 200 °C for 25 minutes with half of the oil.', 'Steam the broccoli for 5 minutes.', 'Brown the turkey in the remaining oil for 8 minutes with paprika, cumin, salt and pepper.', 'Serve everything with the beans and a squeeze of lemon.'],
      tip: 'Roast the sweet potatoes while the rest cooks – it all finishes together.' },

    { id: 'baked_salmon_veg', name: 'Baked salmon with broccoli and potatoes', meal: 'dinner', min: 30, servings: 2, emoji: '🐟',
      ing: [['salmon', 300], ['potato', 400], ['broccoli', 250], ['oil', 15], ['lemon', 40], ['parsley', 10], ['spices', 0]],
      steps: ['Heat the oven to 200 °C. Cut the potatoes into wedges, toss with half of the oil and roast for 15 minutes.', 'Add the salmon and broccoli to the tray with the remaining oil, salt, pepper and lemon slices.', 'Roast for 12–15 minutes until the salmon flakes easily. Finish with herbs.'],
      tip: 'One tray, 10 minutes of work.' },
    { id: 'chicken_stir_fry', name: 'Chicken and vegetable stir-fry', meal: 'dinner', min: 25, servings: 2, emoji: '🥘',
      ing: [['chicken', 300], ['rice', 120], ['pepper', 150], ['broccoli', 150], ['carrot', 100], ['soy', 30], ['ginger', 10], ['garlic', 10], ['oil', 10]],
      steps: ['Cook the rice according to the pack.', 'Slice the chicken and vegetables thinly and grate the ginger and garlic.', 'Stir-fry the chicken in the oil on high heat for 5 minutes, then add the vegetables for 4 minutes.', 'Add the soy sauce, ginger and garlic, toss 1 minute and serve over the rice.'],
      tip: 'Keep the heat high and the pieces small – it cooks in minutes.' },
    { id: 'bean_chili', name: 'Bean and lentil chili', meal: 'dinner', min: 35, servings: 3, emoji: '🌶️', prep: true,
      ing: [['beans', 400], ['lentils', 200], ['tomatoes', 400], ['corn', 100], ['onion', 120], ['pepper', 150], ['garlic', 10], ['oil', 15], ['yogurt', 90], ['spices', 0]],
      steps: ['Dice the onion and pepper and mince the garlic.', 'Soften them in the oil for 5 minutes with chili, cumin and paprika.', 'Add the tomatoes, beans, lentils and corn. Simmer 20 minutes.', 'Serve with a spoonful of yogurt.'],
      tip: 'Even better the next day. Skip the yogurt for a fully vegan meal.' },
    { id: 'tofu_veg_curry', name: 'Tofu and chickpea curry', meal: 'dinner', min: 30, servings: 2, emoji: '🍛',
      ing: [['tofu', 300], ['chickpeas', 200], ['spinach', 150], ['coconut', 150], ['tomatoes', 200], ['onion', 100], ['curry', 10], ['ginger', 10], ['garlic', 10], ['rice', 80], ['oil', 10]],
      steps: ['Cook the rice. Dice the tofu and onion and mince the ginger and garlic.', 'Brown the tofu in the oil for 5 minutes, remove and set aside.', 'Soften the onion, ginger and garlic with the curry powder for 3 minutes.', 'Add the tomatoes, coconut milk and chickpeas and simmer 10 minutes. Return the tofu, stir in the spinach and serve over the rice.'],
      tip: 'Plant-based, around 35 g of protein per portion.' },
    { id: 'turkey_bolognese_pasta', name: 'Turkey bolognese with whole-grain pasta', meal: 'dinner', min: 30, servings: 2, emoji: '🍝', prep: true,
      ing: [['pasta', 140], ['turkey', 250], ['tomatoes', 400], ['onion', 100], ['carrot', 80], ['garlic', 10], ['oil', 10], ['parmesan', 20], ['spices', 0]],
      steps: ['Dice the onion and carrot finely and mince the garlic.', 'Brown the turkey in the oil for 6 minutes, add the vegetables and cook 5 minutes.', 'Add the tomatoes with oregano, salt and pepper and simmer 15 minutes.', 'Cook the pasta, toss with the sauce and finish with a little parmesan.'],
      tip: 'The sauce freezes well in single portions.' },
    { id: 'stuffed_peppers', name: 'Lentil stuffed peppers', meal: 'dinner', min: 45, servings: 2, emoji: '🫑', prep: true,
      ing: [['pepper', 400], ['lentils', 200], ['rice', 50], ['onion', 60], ['tomatoes', 150], ['feta', 40], ['oil', 10], ['parsley', 10], ['spices', 0]],
      steps: ['Heat the oven to 190 °C. Halve the peppers and remove the seeds.', 'Cook the rice. Soften the diced onion in the oil, then mix with the rice, lentils, tomatoes, herbs, salt and pepper.', 'Fill the pepper halves, top with crumbled feta and bake 25 minutes.'],
      tip: 'Leave out the feta for a vegan version.' },

    { id: 'berry_protein_smoothie', name: 'Berry protein smoothie', meal: 'snack', min: 5, servings: 1, emoji: '🥤', nocook: true, boost: true,
      ing: [['skyr', 200], ['berries', 150], ['banana', 100], ['soymilk', 150], ['oats', 20]],
      steps: ['Add everything to a blender.', 'Blend for 40 seconds until smooth and drink right away.'],
      tip: 'A scoop of plant protein turns it into a post-workout shake.' },
    { id: 'cottage_apple_walnut', name: 'Cottage cheese with apple and walnuts', meal: 'snack', min: 5, servings: 1, emoji: '🍎', nocook: true,
      ing: [['cottage', 150], ['apple', 120], ['walnuts', 15], ['honey', 5], ['cinnamon', 0]],
      steps: ['Spoon the cottage cheese into a bowl.', 'Top with diced apple and chopped walnuts.', 'Finish with a little honey and cinnamon.'],
      tip: 'A light snack with about 20 g of protein.' }
  ];

  var BY = {}; LIST.forEach(function (x) { BY[x.id] = x; });

  // per-serving macros for a recipe (optional ingredients are not counted)
  function macros(r, scale) {
    var t = [0, 0, 0, 0], k = scale || 1;
    r.ing.forEach(function (i) {
      var d = ING[i[0]]; if (!d || i[2] === true) return;
      for (var j = 0; j < 4; j++) t[j] += d.v[j] * i[1] / 100;
    });
    var s = r.servings || 1;
    return { kcal: Math.round(t[0] / s * k), p: Math.round(t[1] / s * k), c: Math.round(t[2] / s * k), f: Math.round(t[3] / s * k) };
  }
  // diet tags from the ingredients: vegan > vegetarian; everything else has meat or fish
  function diet(r) {
    var vegan = true, veg = true;
    r.ing.forEach(function (i) { var d = ING[i[0]]; if (!d) return; if (d.d !== 'vegan') vegan = false; if (d.d === '') veg = false; });
    return vegan ? 'vegan' : veg ? 'vegetarian' : '';
  }
  function tags(r) {
    var m = macros(r), t = [], dt = diet(r);
    if (m.p >= 30) t.push('protein'); if (r.min <= 15) t.push('quick'); if (r.nocook) t.push('nocook');
    if (r.prep) t.push('prep'); if (dt === 'vegan') t.push('vegan', 'vegetarian'); else if (dt) t.push('vegetarian');
    return t;
  }
  var FILTERS = [['protein', 'High protein'], ['quick', '15 min or less'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'], ['prep', 'Meal prep'], ['nocook', 'No cooking']];

  function find(opt) {
    opt = opt || {};
    var q = String(opt.q || '').trim().toLowerCase();
    return LIST.filter(function (r) {
      if (opt.meal && r.meal !== opt.meal) return false;
      if (opt.tag && tags(r).indexOf(opt.tag) < 0) return false;
      if (opt.fav && (opt.fav.indexOf(r.id) < 0)) return false;
      if (q && (r.name + ' ' + r.ing.map(function (i) { return ING[i[0]].n; }).join(' ')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  // best matches for the protein still missing, in the meal that fits the hour
  function suggest(left, hour, n) {
    var meal = hour < 10 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 20 ? 'dinner' : 'snack';
    return LIST.map(function (r) { var m = macros(r); return { r: r, score: (r.meal === meal ? 100 : r.meal === 'snack' ? 40 : 0) - Math.abs(m.p - Math.max(15, left)) }; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, n || 4).map(function (x) { return x.r; });
  }

  // how much of an ingredient to show: "3 eggs (165 g)" / "150 ml" / "80 g"
  function amount(id, grams, scale) {
    var d = ING[id], g = grams * (scale || 1);
    if (!g) return d.free ? 'to taste' : '';
    if (d.unit) { var n = Math.round(g / d.unit[0] * 2) / 2; if (n > 0) return (n === 1 ? '1 ' + d.unit[1] : n + ' ' + d.unit[2]) + ' (' + Math.round(g) + ' g)'; }
    return Math.round(g / 5) * 5 + (d.liquid ? ' ml' : ' g');
  }

  // shopping list from { recipeId: servings } → [{ cat, items: [{ id, n, grams, text }] }]
  function shopping(sel) {
    var sum = {};
    Object.keys(sel || {}).forEach(function (id) {
      var r = BY[id]; if (!r || !(sel[id] > 0)) return;
      var k = sel[id] / (r.servings || 1);
      r.ing.forEach(function (i) { sum[i[0]] = (sum[i[0]] || 0) + i[1] * k; });
    });
    return CATS.map(function (c) {
      var items = Object.keys(sum).filter(function (id) { return ING[id].c === c[0]; })
        .sort(function (a, b) { return ING[a].n < ING[b].n ? -1 : 1; })
        .map(function (id) { return { id: id, n: ING[id].n, grams: sum[id], text: amount(id, sum[id]) }; });
      return { cat: c[0], name: c[1], items: items };
    }).filter(function (c) { return c.items.length; });
  }

  global.Recipes = { ING: ING, LIST: LIST, BY: BY, CATS: CATS, FILTERS: FILTERS, macros: macros, tags: tags, diet: diet, find: find, suggest: suggest, amount: amount, shopping: shopping, r1: r1 };
})(typeof window !== 'undefined' ? window : global);
