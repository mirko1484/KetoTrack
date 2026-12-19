const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers');

test('la settimana inizia il lunedì', () => {
  const { run } = loadApp();
  assert.equal(run("weekStart('2026-12-16')"), '2026-12-14'); // mercoledì
  assert.equal(run("weekStart('2026-12-14')"), '2026-12-14'); // lunedì
  assert.equal(run("weekStart('2026-12-20')"), '2026-12-14'); // domenica
  assert.equal(run("weekStart('2027-01-01')"), '2026-12-28');
});

test('riepilogo settimanale', () => {
  const { run, val } = loadApp('2026-12-20T20:00:00');
  run(`
    S.entries.push(makeEntry('2026-12-14', 'Pranzo', getFood('polletto'), 200));
    S.entries.push(makeEntry('2026-12-15', 'Pranzo', getFood('polletto'), 200), makeEntry('2026-12-15', 'Pranzo', getFood('k_spinaci'), 200));
    S.entries.push({ ...makeEntry('2026-12-16', 'Pranzo', getFood('polletto'), 100), carb: 40 });
    S.entries.push(makeEntry('2026-12-21', 'Pranzo', getFood('polletto'), 100)); // settimana dopo: non conta
    S.daily['2026-12-14'] = { date: '2026-12-14', water: 6 }; S.daily['2026-12-15'] = { date: '2026-12-15', water: 8 };
    S.measurements.push({ id: 'p1', date: '2026-12-09', peso: 71 }, { id: 'p2', date: '2026-12-15', peso: 70.4, chetoni: 1.0 }, { id: 'p3', date: '2026-12-19', peso: 70.2, chetoni: 1.4 });
  `);
  const w = val("weekSummary('2026-12-14')");
  assert.equal(w.end, '2026-12-20');
  assert.equal(w.logged, 3);
  assert.equal(w.carbOk, 2);
  assert.equal(w.kcalOk, 3);
  assert.equal(Math.round(w.kcal), Math.round((360 + 406 + 180) / 3));
  assert.equal(w.fiber, 4.4, 'media solo sui giorni con il dato');
  assert.equal(w.water, 7);
  assert.equal(Math.round(w.weight * 10) / 10, 70.3);
  assert.equal(Math.round(w.weightDelta * 10) / 10, -0.7);
  assert.equal(Math.round(w.ketones * 10) / 10, 1.2);
});
