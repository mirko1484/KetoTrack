const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers');

const add = (run, date, meal, id, qty) => run(`S.entries.push(makeEntry('${date}', '${meal}', getFood('${id}'), ${qty}))`);

test('di mattina con la giornata vuota propone tutti i pasti e resta nei carboidrati', () => {
  const { run, val } = loadApp('2026-12-14T08:00:00');
  const plan = val("buildDayPlan('2026-12-14')");
  assert.deepEqual(plan.meals.map(m => m.meal), ['Colazione', 'Pranzo', 'Spuntino', 'Cena']);
  const s = run('S.settings');
  assert.ok(plan.end.carb <= s.carb + 0.5, `carboidrati a fine giornata ${plan.end.carb} > ${s.carb}`);
  assert.ok(plan.end.kcal <= s.kcal * 1.15, `calorie a fine giornata ${plan.end.kcal} troppo sopra ${s.kcal}`);
  assert.ok(plan.end.kcal >= s.kcal * 0.6, `calorie a fine giornata ${plan.end.kcal} troppo sotto ${s.kcal}`);
});

test('dopo le 19 propone solo la cena', () => {
  const { run, val } = loadApp('2026-12-14T19:30:00');
  const plan = val("buildDayPlan('2026-12-14')");
  assert.deepEqual(plan.meals.map(m => m.meal), ['Cena']);
});

test('non propone uova se sono già state mangiate', () => {
  const { run, val } = loadApp('2026-12-14T12:00:00');
  add(run, '2026-12-14', 'Colazione', 'uova', 120);
  const plan = val("buildDayPlan('2026-12-14')");
  const secs = plan.meals.flatMap(m => m.items.map(it => run(`secOf(getFood('${it.foodId}'))`)));
  assert.ok(!secs.includes('uova'));
});

test('con le calorie già superate non propone altro cibo', () => {
  const { run, val } = loadApp('2026-12-14T13:00:00');
  add(run, '2026-12-14', 'Colazione', 'olio_evo', 180); // 1620 kcal
  const plan = val("buildDayPlan('2026-12-14')");
  assert.equal(plan.meals.length, 0);
  assert.ok(plan.rem.kcal < 0);
});

test('un giorno passato non ha piano', () => {
  const { run, val } = loadApp('2026-12-14T10:00:00');
  const plan = val("buildDayPlan('2026-12-10')");
  assert.equal(plan.past, true);
  assert.equal(plan.meals.length, 0);
});

test('"Cambia" propone un piatto diverso per quel pasto', () => {
  const { run, val } = loadApp('2026-12-14T17:00:00');
  const before = val("buildDayPlan('2026-12-14')").meals[0];
  run(`planRounds['${before.meal}'] = 1`);
  const after = val("buildDayPlan('2026-12-14')").meals[0];
  assert.equal(after.meal, before.meal);
  const first = JSON.stringify(before.items), second = JSON.stringify(after.items);
  assert.notEqual(first, second);
});
