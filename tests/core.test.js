const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers');

test('le fibre si calcolano solo se l\'alimento le ha', () => {
  const { val } = loadApp();
  assert.deepEqual(val("macrosFor(getFood('k_spinaci'), 200)"), { kcal: 46, carb: 2.8, prot: 5.8, fat: 0.8, fiber: 4.4 });
  assert.equal(val("macrosFor(getFood('polletto'), 100)").fiber, undefined);
});

test('etichetta USA: le fibre si tolgono dai carboidrati, etichetta europea no', () => {
  const { run } = loadApp();
  assert.equal(run('netCarbsFromLabel(12, 5, true)'), 7);
  assert.equal(run('netCarbsFromLabel(12, 5, false)'), 12);
  assert.equal(run('netCarbsFromLabel(3, 5, true)'), 0, 'mai sotto zero');
  assert.equal(run('netCarbsFromLabel(12, null, true)'), 12);
});

test('il totale del giorno somma le fibre e conta le voci che le hanno', () => {
  const { run } = loadApp();
  run(`S.entries.push(makeEntry('2026-12-14', 'Pranzo', getFood('k_spinaci'), 100), makeEntry('2026-12-14', 'Pranzo', getFood('k_avocado'), 100), makeEntry('2026-12-14', 'Pranzo', getFood('polletto'), 100))`);
  const t = run("totalsFor('2026-12-14')");
  assert.equal(Math.round(t.fiber * 10) / 10, 8.9);
  assert.equal(t.fiberItems, 2);
  assert.equal(t.count, 3);
});

test('un valore di fibre salvato dall\'utente vince su quello del catalogo', () => {
  const { run } = loadApp();
  run("S.foods.push({ ...getFood('k_spinaci'), builtin: undefined, fiber: 9 }); rebuildFoodIndex();");
  assert.equal(run("getFood('k_spinaci').fiber"), 9);
});

test('date locali: dopo mezzanotte è già il giorno dopo', () => {
  const { run } = loadApp('2026-12-14T00:30:00');
  assert.equal(run('todayStr()'), '2026-12-14');
  assert.equal(run("addDays('2026-12-31', 1)"), '2027-01-01');
  assert.equal(run("addDays('2027-03-01', -1)"), '2027-02-28');
});
