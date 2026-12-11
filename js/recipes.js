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
    oats: { n: 'Rolled oats', v: [370, 13, 60, 7], c: 'grain', d: 'vegan', g: true, gi: 55 },
    chia: { n: 'Chia seeds', v: [486, 17, 42, 31], c: 'pantry', d: 'vegan', gi: 1 },
    milk: { n: 'Milk', v: [50, 3.4, 5, 1.9], c: 'dairy', d: 'veg', liquid: true, dy: true, gi: 31 },
    soymilk: { n: 'Unsweetened soy milk', v: [33, 3.3, 0.5, 1.8], c: 'dairy', d: 'vegan', liquid: true, gi: 34 },
    skyr: { n: 'Skyr', v: [63, 11, 4, 0.2], c: 'dairy', d: 'veg', dy: true, gi: 30 },
    yogurt: { n: 'Greek yogurt', v: [73, 10, 4, 2], c: 'dairy', d: 'veg', dy: true, gi: 35 },
    cottage: { n: 'Cottage cheese', v: [98, 11, 3.4, 4.3], c: 'dairy', d: 'veg', dy: true, gi: 30 },
    feta: { n: 'Feta', v: [264, 14, 4, 21], c: 'dairy', d: 'veg', dy: true, gi: 15 },
    parmesan: { n: 'Parmesan', v: [431, 38, 4, 29], c: 'dairy', d: '', dy: true },
    egg: { n: 'Egg', v: [143, 12.6, 0.7, 9.5], c: 'dairy', d: 'veg', unit: [55, 'egg', 'eggs'], gi: 0 },
    berries: { n: 'Mixed berries', v: [45, 0.8, 10, 0.4], c: 'produce', d: 'vegan', gi: 40 },
    strawberry: { n: 'Strawberries', v: [32, 0.7, 7.7, 0.3], c: 'produce', d: 'vegan', gi: 40 },
    banana: { n: 'Banana', v: [89, 1.1, 23, 0.3], c: 'produce', d: 'vegan', unit: [120, 'banana', 'bananas'], gi: 51 },
    apple: { n: 'Apple', v: [52, 0.3, 14, 0.2], c: 'produce', d: 'vegan', unit: [150, 'apple', 'apples'], gi: 36 },
    avocado: { n: 'Avocado', v: [160, 2, 9, 15], c: 'produce', d: 'vegan' },
    tomato: { n: 'Tomatoes', v: [18, 0.9, 3.9, 0.2], c: 'produce', d: 'vegan', gi: 15 },
    cucumber: { n: 'Cucumber', v: [15, 0.7, 3.6, 0.1], c: 'produce', d: 'vegan', gi: 15 },
    pepper: { n: 'Bell pepper', v: [31, 1, 6, 0.3], c: 'produce', d: 'vegan', gi: 15 },
    carrot: { n: 'Carrots', v: [41, 0.9, 10, 0.2], c: 'produce', d: 'vegan', gi: 39 },
    onion: { n: 'Onion', v: [40, 1.1, 9.3, 0.1], c: 'produce', d: 'vegan', gi: 10 },
    redcabbage: { n: 'Red cabbage', v: [31, 1.4, 7, 0.2], c: 'produce', d: 'vegan', gi: 10 },
    broccoli: { n: 'Broccoli', v: [34, 2.8, 7, 0.4], c: 'produce', d: 'vegan', gi: 10 },
    spinach: { n: 'Spinach', v: [23, 2.9, 3.6, 0.4], c: 'produce', d: 'vegan', gi: 15 },
    potato: { n: 'Potatoes', v: [77, 2, 17, 0.1], c: 'produce', d: 'vegan', gi: 78 },
    sweetpotato: { n: 'Sweet potato', v: [86, 1.6, 20, 0.1], c: 'produce', d: 'vegan', gi: 63 },
    lemon: { n: 'Lemon', v: [29, 1.1, 9, 0.3], c: 'produce', d: 'vegan', gi: 20 },
    garlic: { n: 'Garlic', v: [149, 6.4, 33, 0.5], c: 'produce', d: 'vegan', gi: 10 },
    ginger: { n: 'Fresh ginger', v: [80, 1.8, 18, 0.8], c: 'produce', d: 'vegan', gi: 10 },
    parsley: { n: 'Fresh herbs', v: [36, 3, 6, 0.8], c: 'produce', d: 'vegan', gi: 10 },
    olives: { n: 'Olives', v: [115, 0.8, 6, 11], c: 'pantry', d: 'vegan', gi: 15 },
    chicken: { n: 'Chicken breast', v: [120, 22.5, 0, 2.6], c: 'protein', d: '', meat: true },
    turkey: { n: 'Turkey mince', v: [130, 20, 0, 5], c: 'protein', d: '', meat: true },
    salmon: { n: 'Salmon fillet', v: [208, 20, 0, 13], c: 'protein', d: '' },
    tuna: { n: 'Tuna in water, drained', v: [116, 26, 0, 1], c: 'protein', d: '' },
    tofu: { n: 'Firm tofu', v: [120, 13, 2.5, 7], c: 'protein', d: 'vegan', gi: 15 },
    chickpeas: { n: 'Chickpeas, cooked', v: [164, 9, 27, 2.6], c: 'pantry', d: 'vegan', gi: 28 },
    lentils: { n: 'Lentils, cooked', v: [116, 9, 20, 0.4], c: 'pantry', d: 'vegan', gi: 32 },
    redlentils: { n: 'Red lentils, dry', v: [340, 25, 60, 1.1], c: 'pantry', d: 'vegan', gi: 26 },
    beans: { n: 'Kidney or black beans, cooked', v: [127, 8.7, 23, 0.5], c: 'pantry', d: 'vegan', gi: 24 },
    corn: { n: 'Sweetcorn', v: [85, 3, 17, 1.3], c: 'pantry', d: 'vegan', gi: 52 },
    quinoa: { n: 'Quinoa, dry', v: [368, 14, 64, 6], c: 'grain', d: 'vegan', gi: 53 },
    rice: { n: 'Rice, dry', v: [355, 8, 78, 0.9], c: 'grain', d: 'vegan', gi: 73 },
    pasta: { n: 'Whole-grain pasta, dry', v: [350, 13, 66, 2.5], c: 'grain', d: 'vegan', g: true, gi: 48 },
    bread: { n: 'Whole-grain bread', v: [250, 10, 41, 3.5], c: 'grain', d: 'vegan', unit: [35, 'slice', 'slices'], g: true, gi: 51 },
    wrap: { n: 'Whole-wheat wraps', v: [300, 9, 50, 7], c: 'grain', d: 'vegan', unit: [60, 'wrap', 'wraps'], g: true, gi: 52 },
    hummus: { n: 'Hummus', v: [166, 8, 14, 10], c: 'pantry', d: 'vegan', gi: 6 },
    coconut: { n: 'Light coconut milk', v: [90, 0.9, 2, 9], c: 'pantry', d: 'vegan', liquid: true, gi: 40 },
    tomatoes: { n: 'Chopped tomatoes (can)', v: [21, 1.2, 4, 0.2], c: 'pantry', d: 'vegan', gi: 30 },
    passata: { n: 'Tomato passata', v: [32, 1.5, 6, 0.2], c: 'pantry', d: 'vegan', gi: 30 },
    stock: { n: 'Vegetable stock', v: [5, 0.2, 0.9, 0.1], c: 'pantry', d: 'vegan', liquid: true, gi: 10 },
    oil: { n: 'Olive oil', v: [884, 0, 0, 100], c: 'pantry', d: 'vegan', liquid: true },
    soy: { n: 'Soy sauce', v: [53, 8, 5, 0.6], c: 'pantry', d: 'vegan', liquid: true, g: true },
    curry: { n: 'Curry powder', v: [325, 14, 56, 14], c: 'pantry', d: 'vegan', gi: 10 },
    honey: { n: 'Honey', v: [304, 0.3, 82, 0], c: 'pantry', d: 'veg', gi: 61 },
    maple: { n: 'Maple syrup', v: [260, 0, 67, 0.1], c: 'pantry', d: 'vegan', gi: 54 },
    almonds: { n: 'Almonds', v: [579, 21, 22, 50], c: 'pantry', d: 'vegan', gi: 15 },
    walnuts: { n: 'Walnuts', v: [654, 15, 14, 65], c: 'pantry', d: 'vegan', gi: 15 },
    cauliflower: { n: 'Cauliflower', v: [25, 1.9, 5, 0.3], c: 'produce', d: 'vegan', gi: 15 },
    zucchini: { n: 'Zucchini', v: [17, 1.2, 3.1, 0.3], c: 'produce', d: 'vegan', gi: 15 },
    eggplant: { n: 'Aubergine', v: [25, 1, 6, 0.2], c: 'produce', d: 'vegan', gi: 15 },
    mushrooms: { n: 'Mushrooms', v: [22, 3.1, 3.3, 0.3], c: 'produce', d: 'vegan', gi: 10 },
    lettuce: { n: 'Lettuce leaves', v: [15, 1.4, 2.9, 0.2], c: 'produce', d: 'vegan', gi: 15 },
    mozzarella: { n: 'Mozzarella', v: [250, 18, 3, 19], c: 'dairy', d: 'veg', dy: true, gi: 15 },
    smoked: { n: 'Smoked salmon', v: [180, 18, 0, 12], c: 'protein', d: '' },
    shrimp: { n: 'Prawns', v: [85, 18, 0.2, 1], c: 'protein', d: '' },
    cod: { n: 'Cod fillet', v: [82, 18, 0, 0.7], c: 'protein', d: '' },
    beef: { n: 'Lean beef mince', v: [170, 21, 0, 9], c: 'protein', d: '', meat: true },
    tahini: { n: 'Tahini', v: [595, 17, 21, 54], c: 'pantry', d: 'vegan', gi: 15 },
    peanutbutter: { n: 'Peanut butter (100 % nuts)', v: [600, 25, 20, 50], c: 'pantry', d: 'vegan', gi: 14 },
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
    { id: 'tuna_chickpea_salad', med: true, name: 'Tuna chickpea salad', meal: 'lunch', min: 10, servings: 2, emoji: '🥗', nocook: true,
      ing: [['tuna', 240], ['chickpeas', 240], ['cucumber', 120], ['onion', 40], ['parsley', 15], ['oil', 15], ['lemon', 30], ['spices', 0]],
      steps: ['Drain the tuna and chickpeas.', 'Dice the cucumber and thinly slice the onion.', 'Mix everything in a bowl with chopped herbs, olive oil, lemon juice, salt and pepper.'],
      tip: 'No cooking, and about 40 g of protein per bowl.' },
    { id: 'lentil_soup', med: true, name: 'Red lentil vegetable soup', meal: 'lunch', min: 30, servings: 3, emoji: '🍲', prep: true,
      ing: [['redlentils', 180], ['carrot', 150], ['onion', 100], ['passata', 200], ['garlic', 10], ['stock', 600], ['oil', 15], ['lemon', 20], ['bread', 105], ['spices', 0]],
      steps: ['Dice the onion and carrots and mince the garlic.', 'Soften them in the oil for 5 minutes.', 'Add the rinsed lentils, passata and stock with cumin, salt and pepper. Simmer 20 minutes.', 'Blend part of the soup for a creamy texture and finish with lemon juice. Serve with bread.'],
      tip: 'Keeps 4 days in the fridge and freezes well – perfect for meal prep.' },
    { id: 'greek_chicken_salad', med: true, name: 'Greek chicken salad', meal: 'lunch', min: 20, servings: 2, emoji: '🥙',
      ing: [['chicken', 300], ['cucumber', 200], ['tomato', 250], ['onion', 50], ['olives', 50], ['feta', 80], ['oil', 15], ['lemon', 20], ['spices', 0]],
      steps: ['Season the chicken with oregano, salt and pepper and cook in a hot pan for 5–6 minutes per side. Rest and slice.', 'Chop the cucumber, tomatoes and onion into chunky pieces.', 'Toss with the olives, oil and lemon juice, top with the chicken and crumbled feta.'],
      tip: 'Dress it just before eating so it stays crisp.' },
    { id: 'hummus_veggie_wrap', med: true, name: 'Hummus veggie wrap', meal: 'lunch', min: 10, servings: 2, emoji: '🌯', nocook: true,
      ing: [['wrap', 120], ['hummus', 120], ['chickpeas', 100], ['carrot', 100], ['cucumber', 100], ['spinach', 60], ['pepper', 80]],
      steps: ['Grate the carrot and slice the cucumber and pepper.', 'Spread the hummus over the wraps and add the spinach, vegetables and chickpeas.', 'Roll tightly, cut in half and serve.'],
      tip: 'Pack it for work – it holds up for hours.' },
    { id: 'turkey_sweet_potato_bowl', name: 'Turkey and sweet potato bowl', meal: 'lunch', min: 30, servings: 2, emoji: '🍠', prep: true,
      ing: [['turkey', 300], ['sweetpotato', 300], ['broccoli', 200], ['beans', 150], ['oil', 10], ['lemon', 20], ['spices', 0]],
      steps: ['Cut the sweet potato into cubes and roast at 200 °C for 25 minutes with half of the oil.', 'Steam the broccoli for 5 minutes.', 'Brown the turkey in the remaining oil for 8 minutes with paprika, cumin, salt and pepper.', 'Serve everything with the beans and a squeeze of lemon.'],
      tip: 'Roast the sweet potatoes while the rest cooks – it all finishes together.' },

    { id: 'baked_salmon_veg', med: true, name: 'Baked salmon with broccoli and potatoes', meal: 'dinner', min: 30, servings: 2, emoji: '🐟',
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
    { id: 'stuffed_peppers', med: true, name: 'Lentil stuffed peppers', meal: 'dinner', min: 45, servings: 2, emoji: '🫑', prep: true,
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
      tip: 'A light snack with about 20 g of protein.' },

    { id: 'chia_coconut_pudding', name: 'Chia coconut pudding with berries', meal: 'breakfast', min: 5, servings: 1, emoji: '🥥', nocook: true, prep: true,
      ing: [['chia', 40], ['coconut', 120], ['soymilk', 100], ['berries', 100], ['maple', 10], ['almonds', 10]],
      steps: ['Whisk the chia seeds with the coconut milk, soy milk and maple syrup in a jar.', 'Leave in the fridge for at least 4 hours or overnight, stirring once after 10 minutes.', 'Top with berries and chopped almonds.'],
      tip: 'Make 3 jars on Sunday – fully plant-based and ready for the week.' },
    { id: 'keto_egg_muffins', name: 'Spinach feta egg muffins', meal: 'breakfast', min: 25, servings: 2, emoji: '🧁', prep: true,
      ing: [['egg', 330], ['spinach', 80], ['pepper', 60], ['feta', 50], ['oil', 5], ['spices', 0]],
      steps: ['Heat the oven to 180 °C and grease a 6-hole muffin tin with the oil.', 'Chop the spinach and pepper and divide them between the holes with the crumbled feta.', 'Whisk the eggs with salt and pepper, pour over the vegetables and bake for 18 minutes until set.'],
      tip: 'About 3 muffins per portion. Keeps 4 days in the fridge – reheat 30 seconds.' },
    { id: 'shakshuka', name: 'Shakshuka with feta', meal: 'breakfast', min: 25, servings: 2, emoji: '🍳', med: true,
      ing: [['egg', 220], ['tomatoes', 400], ['pepper', 120], ['onion', 80], ['garlic', 10], ['feta', 40], ['oil', 10], ['bread', 70], ['parsley', 10], ['spices', 0]],
      steps: ['Soften the diced onion and pepper in the oil for 5 minutes, add the garlic, cumin and paprika for 1 minute.', 'Add the tomatoes with salt and pepper and simmer 10 minutes until thick.', 'Make 4 wells, crack in the eggs, cover and cook 5–6 minutes.', 'Top with feta and herbs and serve with the bread.'],
      tip: 'One pan, 25 minutes – a classic Mediterranean brunch.' },
    { id: 'pb_banana_porridge', name: 'Peanut butter banana porridge', meal: 'breakfast', min: 10, servings: 1, emoji: '🍌', boost: true,
      ing: [['oats', 60], ['soymilk', 250], ['banana', 100], ['peanutbutter', 15], ['chia', 8], ['cinnamon', 0]],
      steps: ['Simmer the oats in the soy milk for 5 minutes, stirring.', 'Slice the banana and stir half of it in with the chia seeds and cinnamon.', 'Top with the remaining banana and the peanut butter.'],
      tip: 'Fully plant-based. A scoop of plant protein stirred in makes it a power breakfast.' },
    { id: 'salmon_avocado_plate', name: 'Smoked salmon, egg and avocado plate', meal: 'breakfast', min: 10, servings: 1, emoji: '🥑',
      ing: [['smoked', 90], ['avocado', 100], ['egg', 110], ['cucumber', 80], ['lemon', 10], ['spices', 0]],
      steps: ['Boil the eggs for 7 minutes, cool in cold water and peel.', 'Slice the avocado and cucumber and arrange with the salmon and halved eggs.', 'Squeeze over the lemon and season with pepper.'],
      tip: 'Low in carbs and high in healthy fats – no bread needed.' },
    { id: 'cauli_fried_rice', name: 'Chicken cauliflower fried rice', meal: 'lunch', min: 20, servings: 2, emoji: '🍚',
      ing: [['chicken', 250], ['cauliflower', 400], ['egg', 110], ['carrot', 60], ['onion', 40], ['soy', 20], ['ginger', 10], ['garlic', 10], ['oil', 15]],
      steps: ['Grate or pulse the cauliflower into rice-sized pieces.', 'Dice the chicken and stir-fry in half of the oil for 5 minutes, then set aside.', 'Fry the vegetables with ginger and garlic for 3 minutes, push aside and scramble the eggs.', 'Add the cauliflower rice, chicken and soy sauce and toss on high heat for 4 minutes.'],
      tip: 'All the comfort of fried rice with a fraction of the carbs.' },
    { id: 'med_quinoa_chickpea', name: 'Mediterranean quinoa chickpea salad', meal: 'lunch', min: 25, servings: 2, emoji: '🥗', med: true, prep: true,
      ing: [['quinoa', 90], ['chickpeas', 240], ['cucumber', 150], ['tomato', 150], ['olives', 40], ['parsley', 15], ['oil', 20], ['lemon', 30], ['spices', 0]],
      steps: ['Cook the quinoa for 12 minutes and let it cool.', 'Dice the cucumber and tomatoes and halve the olives.', 'Mix everything with the chickpeas, herbs, olive oil, lemon juice, salt and pepper.'],
      tip: 'Fully vegan and keeps 3 days – it tastes better on day two.' },
    { id: 'garlic_prawn_zoodles', name: 'Garlic prawns with zucchini noodles', meal: 'lunch', min: 15, servings: 2, emoji: '🍤',
      ing: [['shrimp', 300], ['zucchini', 450], ['tomato', 150], ['garlic', 10], ['oil', 20], ['almonds', 15], ['lemon', 20], ['parsley', 10], ['spices', 0]],
      steps: ['Cut the zucchini into noodles with a spiralizer or peeler.', 'Sizzle the garlic in the oil for 30 seconds, add the prawns and cook 3 minutes.', 'Add the halved tomatoes and zucchini noodles for 2 minutes, finish with lemon and herbs.'],
      tip: 'Don’t overcook the zucchini – 2 minutes keeps it crisp.' },
    { id: 'tofu_buddha_bowl', name: 'Tofu tahini buddha bowl', meal: 'lunch', min: 30, servings: 2, emoji: '🥙', prep: true,
      ing: [['tofu', 280], ['rice', 100], ['broccoli', 200], ['carrot', 100], ['redcabbage', 80], ['avocado', 100], ['tahini', 30], ['lemon', 20], ['soy', 15], ['oil', 10]],
      steps: ['Cook the rice. Cube the tofu and fry in the oil with the soy sauce for 8 minutes until golden.', 'Steam the broccoli for 4 minutes and grate the carrot and cabbage.', 'Whisk the tahini with lemon juice and a few spoons of water.', 'Build the bowls and drizzle with the dressing.'],
      tip: 'Plant-based with about 30 g of protein per bowl.' },
    { id: 'greek_lentil_salad', name: 'Greek-style lentil salad', meal: 'lunch', min: 10, servings: 2, emoji: '🥗', med: true, nocook: true, prep: true,
      ing: [['lentils', 400], ['cucumber', 150], ['tomato', 150], ['onion', 40], ['olives', 40], ['parsley', 15], ['oil', 20], ['lemon', 30], ['spices', 0]],
      steps: ['Drain and rinse the lentils.', 'Dice the cucumber and tomatoes and slice the onion thinly.', 'Toss with the olives, herbs, olive oil, lemon, oregano, salt and pepper.'],
      tip: 'Use a ready-cooked pouch of lentils for a 10-minute lunch.' },
    { id: 'tuna_lettuce_wraps', name: 'Tuna avocado lettuce wraps', meal: 'lunch', min: 10, servings: 2, emoji: '🥬', nocook: true,
      ing: [['tuna', 240], ['avocado', 150], ['lettuce', 80], ['cucumber', 100], ['tomato', 100], ['lemon', 20], ['spices', 0]],
      steps: ['Drain the tuna and mash with the avocado, lemon juice, salt and pepper.', 'Dice the cucumber and tomato.', 'Spoon the tuna filling into the lettuce leaves and top with the vegetables.'],
      tip: 'Low-carb, no cooking, about 40 g of protein for two.' },
    { id: 'chicken_zucchini_bake', name: 'Chicken and zucchini mozzarella bake', meal: 'dinner', min: 35, servings: 2, emoji: '🍗',
      ing: [['chicken', 350], ['zucchini', 300], ['tomatoes', 200], ['mozzarella', 100], ['garlic', 10], ['oil', 10], ['spices', 0]],
      steps: ['Heat the oven to 200 °C. Slice the chicken breast in half horizontally and the zucchini into rounds.', 'Season the chicken, brown it 2 minutes per side in the oil with the garlic.', 'Layer in a dish with the zucchini and tomatoes, top with torn mozzarella and bake 20 minutes.'],
      tip: 'Low-carb and high-protein: about 50 g of protein per portion.' },
    { id: 'baked_cod_tomato', name: 'Baked cod with olives, tomatoes and potatoes', meal: 'dinner', min: 35, servings: 2, emoji: '🐟', med: true,
      ing: [['cod', 320], ['potato', 350], ['tomato', 300], ['olives', 40], ['garlic', 10], ['oil', 15], ['lemon', 30], ['parsley', 10], ['spices', 0]],
      steps: ['Heat the oven to 200 °C. Slice the potatoes thinly and roast with half of the oil for 15 minutes.', 'Add the halved tomatoes, olives, garlic and the cod, drizzle with the remaining oil and lemon.', 'Bake another 12–15 minutes until the fish flakes. Scatter with herbs.'],
      tip: 'Any white fish works – swap cod for hake or pollock.' },
    { id: 'mushroom_tofu_stirfry', name: 'Mushroom tofu stir-fry with rice', meal: 'dinner', min: 25, servings: 2, emoji: '🍄',
      ing: [['tofu', 300], ['mushrooms', 250], ['broccoli', 150], ['rice', 100], ['soy', 30], ['ginger', 10], ['garlic', 10], ['oil', 10]],
      steps: ['Cook the rice. Cube the tofu and slice the mushrooms.', 'Fry the tofu in the oil on high heat for 6 minutes until golden, add the mushrooms and broccoli for 5 minutes.', 'Add the grated ginger, garlic and soy sauce and toss for 1 minute.'],
      tip: 'Press the tofu for 10 minutes first for a firmer bite.' },
    { id: 'beef_pepper_skillet', name: 'Beef and pepper skillet', meal: 'dinner', min: 25, servings: 2, emoji: '🥩',
      ing: [['beef', 300], ['pepper', 200], ['zucchini', 200], ['tomatoes', 150], ['onion', 60], ['garlic', 10], ['oil', 10], ['parmesan', 20], ['spices', 0]],
      steps: ['Brown the beef in the oil for 6 minutes, breaking it up.', 'Add the diced onion, pepper, zucchini and garlic with paprika and cook 6 minutes.', 'Stir in the tomatoes and simmer 8 minutes. Finish with grated parmesan.'],
      tip: 'One pan, low in carbs – serve with a green salad.' },
    { id: 'eggplant_chickpea_stew', name: 'Aubergine chickpea stew', meal: 'dinner', min: 40, servings: 2, emoji: '🍆', med: true, prep: true,
      ing: [['eggplant', 400], ['chickpeas', 240], ['tomatoes', 400], ['onion', 100], ['garlic', 10], ['oil', 15], ['parsley', 10], ['spices', 0]],
      steps: ['Cube the aubergine and brown in the oil for 8 minutes.', 'Add the diced onion and garlic with cumin and paprika for 3 minutes.', 'Add the tomatoes and chickpeas, simmer 20 minutes and finish with herbs.'],
      tip: 'Vegan and freezer-friendly. Serve with bread or rice.' },
    { id: 'red_lentil_dahl', name: 'Coconut red lentil dahl', meal: 'dinner', min: 30, servings: 3, emoji: '🍛', prep: true,
      ing: [['redlentils', 180], ['coconut', 150], ['tomatoes', 200], ['spinach', 100], ['onion', 100], ['ginger', 10], ['garlic', 10], ['curry', 10], ['rice', 90], ['oil', 10]],
      steps: ['Soften the onion, ginger and garlic with the curry powder in the oil for 4 minutes.', 'Add the rinsed lentils, tomatoes, coconut milk and 300 ml water and simmer 20 minutes.', 'Stir in the spinach, season and serve over the rice.'],
      tip: 'Vegan, about 25 g of protein per portion.' },
    { id: 'turkey_meatballs_zucchini', name: 'Turkey meatballs in tomato sauce with zucchini', meal: 'dinner', min: 35, servings: 2, emoji: '🧆', prep: true,
      ing: [['turkey', 350], ['egg', 55], ['almonds', 30], ['tomatoes', 400], ['zucchini', 300], ['onion', 60], ['garlic', 10], ['oil', 10], ['spices', 0]],
      steps: ['Mix the turkey with the egg, ground almonds, grated onion, salt and pepper and roll into 12 balls.', 'Brown them in the oil for 5 minutes, add the garlic and tomatoes and simmer 12 minutes.', 'Add the sliced zucchini for the last 5 minutes.'],
      tip: 'Gluten-free and dairy-free – the almonds replace breadcrumbs.' },
    { id: 'greek_yogurt_honey_walnuts', name: 'Greek yogurt with honey and walnuts', meal: 'snack', min: 3, servings: 1, emoji: '🍯', med: true, nocook: true,
      ing: [['yogurt', 200], ['walnuts', 20], ['honey', 10], ['berries', 60], ['cinnamon', 0]],
      steps: ['Spoon the yogurt into a bowl.', 'Top with berries, chopped walnuts, honey and a pinch of cinnamon.'],
      tip: 'A Greek-style snack: about 20 g of protein in 3 minutes.' },
    { id: 'hummus_veggie_sticks', name: 'Hummus with veggie sticks', meal: 'snack', min: 5, servings: 1, emoji: '🥕', nocook: true,
      ing: [['hummus', 100], ['carrot', 100], ['cucumber', 100], ['pepper', 80], ['chickpeas', 60]],
      steps: ['Cut the carrot, cucumber and pepper into sticks.', 'Serve with the hummus and roasted chickpeas on the side.'],
      tip: 'Plant-based and portable for the office.' },
    { id: 'creamy_garlic_salmon', name: 'Creamy garlic salmon with spinach', meal: 'dinner', min: 20, servings: 2, emoji: '🍣', med: true,
      ing: [['salmon', 320], ['spinach', 200], ['coconut', 100], ['garlic', 10], ['oil', 10], ['lemon', 20], ['spices', 0]],
      steps: ['Season the salmon and pan-fry in the oil for 4 minutes per side, then set aside.', 'In the same pan, soften the garlic, add the coconut milk and simmer 3 minutes.', 'Stir in the spinach until wilted, return the salmon, finish with lemon juice.'],
      tip: 'Low in carbs, rich in omega-3 fats – ready in 20 minutes.' },
    { id: 'caprese_chicken', name: 'Caprese chicken', meal: 'dinner', min: 25, servings: 2, emoji: '🍅', med: true,
      ing: [['chicken', 350], ['mozzarella', 100], ['tomato', 200], ['oil', 15], ['parsley', 10], ['spices', 0]],
      steps: ['Season the chicken and sear in the oil for 5 minutes per side.', 'Top with sliced tomato and mozzarella, cover and cook 3 minutes until melted.', 'Scatter with fresh herbs and serve with a green salad.'],
      tip: 'About 50 g of protein per portion and almost no carbs.' },
    { id: 'avocado_egg_salad', name: 'Avocado egg salad boats', meal: 'lunch', min: 15, servings: 2, emoji: '🥚', nocook: true,
      ing: [['egg', 330], ['avocado', 200], ['lettuce', 80], ['tomato', 100], ['lemon', 20], ['oil', 10], ['spices', 0]],
      steps: ['Boil the eggs for 9 minutes, cool and chop.', 'Mash half of the avocado with the lemon juice, salt and pepper and fold in the eggs.', 'Spoon into the lettuce leaves and top with tomato and the rest of the avocado.'],
      tip: 'A keto-friendly lunch you can pack the night before.' }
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
  // glycaemic index of the whole dish: carb-weighted average of the ingredients (glucose = 100), null when it has almost no carbs
  function gi(r) {
    var c = 0, w = 0;
    r.ing.forEach(function (i) { var d = ING[i[0]]; if (!d || i[2] === true || d.gi == null) return; var cc = d.v[2] * i[1] / 100; c += cc; w += cc * d.gi; });
    return c >= 5 ? Math.round(w / c) : null;
  }
  function giBand(g) { return g == null ? '' : g <= 55 ? 'low' : g <= 69 ? 'med' : 'high'; }
  function hasFlag(r, f) { return r.ing.some(function (i) { var d = ING[i[0]]; return d && d[f] && i[2] !== true; }); }
  function tags(r) {
    var m = macros(r), t = [], dt = diet(r), fatShare = m.kcal ? m.f * 9 / m.kcal : 0;
    if (m.p >= 30) t.push('protein'); if (r.min <= 15) t.push('quick'); if (r.nocook) t.push('nocook');
    if (r.prep) t.push('prep'); if (dt === 'vegan') t.push('vegan', 'vegetarian'); else if (dt) t.push('vegetarian');
    if (!hasFlag(r, 'meat')) t.push('pescatarian');
    if (m.c <= 15 && fatShare >= 0.45) t.push('keto');
    if (m.c <= 30) t.push('lowcarb');
    if (r.med) t.push('med');
    if (!hasFlag(r, 'g')) t.push('gf');
    if (!hasFlag(r, 'dy')) t.push('df');
    return t;
  }
  // diet chips first, then convenience chips; a chip is only shown when at least one recipe matches
  var DIETS = [['vegan', 'Vegan'], ['vegetarian', 'Vegetarian'], ['pescatarian', 'Pescatarian'], ['keto', 'Keto'], ['lowcarb', 'Low-carb'], ['med', 'Mediterranean'], ['gf', 'Gluten-free'], ['df', 'Dairy-free']];
  var FILTERS = [['protein', 'High protein'], ['quick', '15 min or less'], ['prep', 'Meal prep'], ['nocook', 'No cooking']].concat(DIETS);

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

  global.Recipes = { ING: ING, LIST: LIST, BY: BY, CATS: CATS, FILTERS: FILTERS, macros: macros, tags: tags, diet: diet, gi: gi, giBand: giBand, DIETS: DIETS, find: find, suggest: suggest, amount: amount, shopping: shopping, r1: r1 };
})(typeof window !== 'undefined' ? window : global);
