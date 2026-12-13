// node tools/recipes_snippet_check.cjs tools/recipes_new/<file>.js   – validates a snippet of recipe objects (comma-separated, no wrapping array)
global.window = global;
require('../js/recipes.js');
const fs = require('fs'), R = global.Recipes;
const src = fs.readFileSync(process.argv[2], 'utf8');
const list = eval('[' + src + ']');
let bad = 0;
const seen = new Set(R.LIST.map(r => r.id)), names = new Set(R.LIST.map(r => r.name.toLowerCase()));
const err = (id, m) => { bad++; console.log('✗', id, m); };
list.forEach(r => {
  if (seen.has(r.id)) err(r.id, 'duplicate id'); seen.add(r.id);
  if (names.has(r.name.toLowerCase())) err(r.id, 'duplicate name'); names.add(r.name.toLowerCase());
  if (!/^[a-z0-9_]+$/.test(r.id)) err(r.id, 'bad id');
  if (!['breakfast', 'lunch', 'dinner', 'snack'].includes(r.meal)) err(r.id, 'meal');
  if (!(r.min > 0) || !(r.servings >= 1) || !r.emoji) err(r.id, 'min/servings/emoji');
  if (!Array.isArray(r.steps) || r.steps.length < 3 || r.steps.length > 5) err(r.id, 'steps must be 3-5');
  if (!r.tip || r.tip.length > 110) err(r.id, 'tip missing or > 110 chars');
  r.ing.forEach(i => { if (!R.ING[i[0]] || !(i[1] >= 0)) err(r.id, 'ingredient ' + i[0]); });
  const m = R.macros(r);
  if (m.kcal < 250 || m.kcal > 750) err(r.id, 'kcal ' + m.kcal);
  if (m.p < 12) err(r.id, 'protein ' + m.p);
  if (Math.abs(m.p * 4 + m.c * 4 + m.f * 9 - m.kcal) >= m.kcal * 0.12) err(r.id, 'macros inconsistent ' + JSON.stringify(m));
  console.log(r.id.padEnd(30), r.meal.padEnd(9), JSON.stringify(m), R.diet(r) || '-', 'GI', R.gi(r));
});
console.log(list.length + ' recipes, ' + bad + ' problems');
process.exit(bad ? 1 : 0);
