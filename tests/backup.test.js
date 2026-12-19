const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers');

test('un backup di KetoTrack esportato si reimporta uguale (digiuno e promemoria compresi)', () => {
  const { run } = loadApp();
  run(`S.entries.push(makeEntry('2026-12-13', 'Pranzo', getFood('polletto'), 150));
       S.measurements.push({ id: 'm1', date: '2026-12-13', peso: 70.4, chetoni: 1.1, glicemia: 85 });
       S.daily['2026-12-13'] = { date: '2026-12-13', water: 6, elec: { sale: true } };
       S.fasts = [{ start: 1000, end: 60000000 }];
       S.fasting = { start: 1765700000000 };
       S.kv.reminders = { nudges: false, items: { pranzo: { on: true, time: '13:15' } } };`);
  const back = run('convertImport(JSON.parse(JSON.stringify(exportData())))');
  assert.equal(back.entries.length, 1);
  assert.equal(back.entries[0].name, run('S.entries[0].name'));
  assert.deepEqual(JSON.parse(JSON.stringify(back.measurements)), [{ id: 'm1', date: '2026-12-13', peso: 70.4, chetoni: 1.1, glicemia: 85 }]);
  assert.equal(back.daily[0].water, 6);
  assert.equal(back.fasts.length, 1);
  assert.equal(back.fasting.start, 1765700000000);
  assert.equal(back.reminders.items.pranzo.time, '13:15');
  assert.equal(back.settings.kcal, run('S.settings.kcal'));
});

test('un backup vecchio (senza digiuno né promemoria) si importa lo stesso', () => {
  const { run } = loadApp();
  const old = { app: 'ketotrack', schema: 2, settings: { kcal: 1500 }, foods: [], entries: [{ id: 'e', date: '2026-01-01', meal: 'Pranzo', name: 'X', kcal: 100 }], measurements: [], meals: [], daily: [] };
  const conv = run(`convertImport(${JSON.stringify(old)})`);
  assert.equal(conv.settings.kcal, 1500);
  assert.equal(conv.settings.carb, 25, 'i campi mancanti prendono i valori predefiniti');
  assert.equal(conv.settings.fastTarget, 16);
  assert.deepEqual(JSON.parse(JSON.stringify(conv.fasts)), []);
  assert.equal(conv.fasting, null);
  assert.equal(conv.reminders, null);
});

test('scarta i digiuni rovinati', () => {
  const { run } = loadApp();
  const conv = run(`convertImport({ app: 'ketotrack', fasts: [{ start: 10, end: 5 }, null, { start: 1, end: 2 }], fasting: { start: 'x' } })`);
  assert.equal(conv.fasts.length, 1);
  assert.equal(conv.fasting, null);
});

test('converte i backup di Coach Keto', () => {
  const { run } = loadApp();
  const coach = {
    settings: { kcal: 1400 },
    logs: { '2026-11-02': [{ name: 'Uova', meal: 'Colazione', qty: 120, kcal: 172, carb: 0.8, prot: 15, fat: 11 }, { name: 'Boh', meal: 'Merenda', qty: '50', kcal: '90' }] },
    measurements: [{ date: '2026-11-02', peso: 72 }, { peso: 71 }],
    foods: [{ id: 'f1', name: 'Bresaola', cat: 'strana' }]
  };
  const conv = run(`convertImport(${JSON.stringify(coach)})`);
  assert.equal(conv.entries.length, 2);
  assert.equal(conv.entries[0].date, '2026-11-02');
  assert.equal(conv.entries[1].meal, 'Bevande / Extra', 'un pasto sconosciuto finisce in Extra');
  assert.equal(conv.entries[1].kcal, 90, 'i numeri scritti come testo diventano numeri');
  assert.equal(conv.measurements.length, 1, 'le misure senza data si scartano');
  assert.equal(conv.foods[0].cat, 'altro');
  assert.ok(conv.meals.length > 0, 'arrivano i pasti salvati di partenza');
});

test('un file che non è un backup viene rifiutato', () => {
  const { run } = loadApp();
  assert.throws(() => run('convertImport(null)'), /File vuoto/);
  assert.throws(() => run("convertImport({ hello: 1 })"), /Formato non riconosciuto/);
});
