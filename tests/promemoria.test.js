const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers');

test('il file calendario contiene un evento ricorrente per ogni promemoria scelto', () => {
  const { run } = loadApp('2026-12-16T10:00:00'); // mercoledì
  const ics = run('buildIcs(reminderPrefs().items)');
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(ics), 'tutte le righe finiscono con CRLF');
  const events = ics.split('BEGIN:VEVENT').length - 1;
  assert.equal(events, 4, 'predefiniti: pranzo, cena, peso, backup');
  assert.match(ics, /DTSTART:20261216T140000\r\nDURATION:PT5M\r\nRRULE:FREQ=DAILY/);
  assert.match(ics, /DTSTART:20261221T073000\r\nDURATION:PT5M\r\nRRULE:FREQ=WEEKLY;BYDAY=MO/, 'il peso parte dal primo lunedì');
  assert.match(ics, /DTSTART:20261220T210000\r\nDURATION:PT5M\r\nRRULE:FREQ=WEEKLY;BYDAY=SU/);
  assert.equal(ics.split('BEGIN:VALARM').length - 1, 4, 'ogni evento suona');
});

test('l\'acqua crea 6 eventi al giorno', () => {
  const { run } = loadApp('2026-12-16T10:00:00');
  const ics = run("buildIcs(reminderPrefs().items.map(i => ({ ...i, on: i.id === 'acqua' })))");
  assert.equal(ics.split('BEGIN:VEVENT').length - 1, 6);
});

test('le righe lunghe vengono spezzate a 75 byte', () => {
  const { run } = loadApp();
  const line = 'SUMMARY:' + 'à'.repeat(60);
  const folded = run(`icsFold(${JSON.stringify(line)})`);
  folded.split('\r\n').forEach(l => assert.ok(Buffer.byteLength(l) <= 75));
  assert.equal(folded.replace(/\r\n /g, ''), line);
});

test('gli orari scelti dall\'utente sono rispettati', () => {
  const { run } = loadApp('2026-12-16T10:00:00');
  run("S.kv.reminders = { nudges: true, items: { pranzo: { on: true, time: '13:15' }, cena: { on: false }, peso: { on: true, day: 'FR', time: '06:45' }, backup: { on: false } } }");
  const ics = run('buildIcs(reminderPrefs().items)');
  assert.match(ics, /DTSTART:20261216T131500/);
  assert.match(ics, /DTSTART:20261218T064500\r\nDURATION:PT5M\r\nRRULE:FREQ=WEEKLY;BYDAY=FR/);
  assert.equal(ics.split('BEGIN:VEVENT').length - 1, 2);
});

test('avvisi dentro l\'app', () => {
  const { run, val } = loadApp('2026-12-16T16:00:00');
  run("S.measurements.push({ id: 'a', date: '2026-12-05', peso: 70 })");
  const ids = val('computeNudges()').map(n => n.id).sort();
  assert.deepEqual(ids, ['acqua', 'peso', 'vuoto']);
  run("S.daily['2026-12-16'] = { date: '2026-12-16', water: 4 }; S.entries.push(makeEntry('2026-12-16', 'Pranzo', getFood('polletto'), 100)); S.measurements.push({ id: 'b', date: '2026-12-15', peso: 69.8 })");
  assert.deepEqual(val('computeNudges()'), []);
});
