const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers');

const H = 3600000;

test('registrare un alimento di oggi chiude il digiuno, e "Annulla" lo riapre', async () => {
  const { run } = loadApp('2026-12-14T12:00:00');
  const now = run('Date.now()');
  run(`S.fasting = { start: ${now - 16.5 * H} }`);
  await run(`addEntries([makeEntry('2026-12-14', 'Pranzo', getFood('polletto'), 100)], 'ok')`);
  assert.equal(run('S.fasting'), null);
  assert.equal(run('S.fasts.length'), 1);
  assert.equal(run('S.fasts[0].end - S.fasts[0].start'), 16.5 * H);
  assert.match(run('__toast.msg'), /digiuno chiuso: 16h 30m/);
  await run('__toast.fn()');
  assert.equal(run('S.fasting.start'), now - 16.5 * H);
  assert.equal(run('S.fasts.length'), 0);
  assert.equal(run('S.entries.length'), 0);
});

test('un alimento di un altro giorno, o caffè e tè, non chiudono il digiuno', async () => {
  const { run } = loadApp('2026-12-14T12:00:00');
  run(`S.fasting = { start: Date.now() - 10 * ${H} }`);
  await run(`addEntries([makeEntry('2026-12-13', 'Cena', getFood('polletto'), 100)], 'ok')`);
  await run(`addEntries([makeEntry('2026-12-14', 'Bevande / Extra', getFood('k_te'), 250)], 'ok')`);
  assert.ok(run('S.fasting'));
});

test('"Dall\'ultimo pasto" parte dall\'ora dell\'ultimo alimento registrato', async () => {
  const { run } = loadApp('2026-12-14T09:00:00');
  const now = run('Date.now()');
  run(`S.entries.push({ ...makeEntry('2026-12-13', 'Cena', getFood('polletto'), 100), createdAt: ${now - 13 * H} })`);
  await run('startFast(true)');
  assert.equal(run('S.fasting.start'), now - 13 * H);
});

test('statistiche dei digiuni', () => {
  const { run, val } = loadApp('2026-12-14T09:00:00');
  const base = new Date('2026-12-10T08:00:00').getTime();
  run(`S.fasts = [{ start: ${base - 16 * H}, end: ${base} }, { start: ${base + 24 * H - 12 * H}, end: ${base + 24 * H} }]`);
  const st = val("fastStats('2026-12-08', '2026-12-14')");
  assert.equal(st.count, 2);
  assert.equal(st.reached, 1);
  assert.equal(st.avgHours, 14);
  assert.equal(run('fmtDuration(16.5 * 3600000)'), '16h 30m');
  assert.equal(run('fmtDuration(45 * 60000)'), '45m');
});
