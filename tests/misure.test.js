const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers');

const close = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} non è vicino a ${b}`);

test('media mobile su 7 giorni', () => {
  const { val } = loadApp();
  const avg = val(`movingAverage([
    { date: '2026-12-01', value: 72 }, { date: '2026-12-03', value: 71 }, { date: '2026-12-07', value: 70 }, { date: '2026-12-08', value: 69 }])`);
  assert.equal(avg[0].value, 72);
  close(avg[1].value, 71.5);
  close(avg[2].value, 71);              // 1, 3 e 7 dicembre
  close(avg[3].value, (71 + 70 + 69) / 3); // l'1 dicembre è fuori dalla finestra
});

test('ritmo del peso in kg a settimana', () => {
  const { run } = loadApp();
  // −0,1 kg al giorno = −0,7 kg a settimana
  const pts = Array.from({ length: 15 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, value: 75 - i * 0.1 }));
  close(run(`weightRate(${JSON.stringify(pts)})`), -0.7);
  assert.equal(run(`weightRate(${JSON.stringify(pts.slice(0, 2))})`), null, 'servono almeno 3 pesate');
  assert.equal(run(`weightRate(${JSON.stringify(pts.slice(0, 4))})`), null, 'servono almeno 7 giorni');
});

test('quando si arriva al peso obiettivo', () => {
  const { val } = loadApp();
  close(val('goalEta(70, 65, -0.5)').weeks, 10);
  assert.equal(val('goalEta(70, 65, 0.2)'), null, 'se si sta ingrassando non c\'è una data');
  assert.equal(val('goalEta(70, 65, 0)'), null);
  assert.equal(val('goalEta(65, 65, -0.5)').weeks, 0);
  close(val('goalEta(60, 65, 0.5)').weeks, 10); // funziona anche per un obiettivo di aumento
});

test('fasce dei chetoni', () => {
  const { val } = loadApp();
  assert.equal(val('ketoneZone(0.3)').cls, '');
  assert.equal(val('ketoneZone(1.2)').cls, 'ok');
  assert.equal(val('ketoneZone(3)').cls, 'ok');
  assert.equal(val('ketoneZone(4.5)').cls, 'bad');
  assert.equal(val('ketoneZone(null)'), null);
});

// Prepara 3 settimane di diario e pesate per il consiglio sugli obiettivi
function setupWeeks(run, { kcal, weights }) {
  run(`for (let i = 1; i <= 21; i++) { const d = addDays('2026-12-22', -i); S.entries.push({ ...makeEntry(d, 'Pranzo', getFood('olio_evo'), 10), kcal: ${kcal} }); }`);
  weights.forEach(([date, w]) => run(`S.measurements.push({ id: '${date}', date: '${date}', peso: ${w} })`));
}

test('peso fermo e obiettivo rispettato: propone −100 kcal', () => {
  const { run, val } = loadApp('2026-12-22T10:00:00');
  run('S.settings.goalWeight = 65');
  setupWeeks(run, { kcal: 1400, weights: [['2026-12-02', 70.2], ['2026-12-08', 70.0], ['2026-12-14', 70.3], ['2026-12-21', 70.1]] });
  const adv = val('targetAdvice()');
  assert.equal(adv.newKcal, 1350);
});

test('se si sfora spesso non tocca l\'obiettivo', () => {
  const { run } = loadApp('2026-12-22T10:00:00');
  run('S.settings.goalWeight = 65');
  setupWeeks(run, { kcal: 1700, weights: [['2026-12-02', 70.2], ['2026-12-08', 70.0], ['2026-12-14', 70.3], ['2026-12-21', 70.1]] });
  assert.equal(run('targetAdvice()'), null);
});

test('peso in calo regolare: nessun consiglio', () => {
  const { run } = loadApp('2026-12-22T10:00:00');
  run('S.settings.goalWeight = 65');
  setupWeeks(run, { kcal: 1400, weights: [['2026-12-02', 71.5], ['2026-12-08', 71.0], ['2026-12-14', 70.6], ['2026-12-21', 70.0]] });
  assert.equal(run('targetAdvice()'), null);
});

test('calo troppo veloce: propone +100 kcal', () => {
  const { run, val } = loadApp('2026-12-22T10:00:00');
  setupWeeks(run, { kcal: 1400, weights: [['2026-12-02', 74], ['2026-12-08', 72.8], ['2026-12-14', 71.5], ['2026-12-21', 70.2]] });
  assert.equal(val('targetAdvice()').newKcal, 1550);
});

test('non scende mai sotto le 1200 kcal', () => {
  const { run, val } = loadApp('2026-12-22T10:00:00');
  run('S.settings.goalWeight = 65; S.settings.kcal = 1250');
  setupWeeks(run, { kcal: 1200, weights: [['2026-12-02', 70.2], ['2026-12-08', 70.0], ['2026-12-14', 70.3], ['2026-12-21', 70.1]] });
  const adv = val('targetAdvice()');
  assert.equal(adv.newKcal, undefined);
  assert.match(adv.text, /parlane con chi ti segue/);
});

test('dopo un cambio aspetta 14 giorni prima di proporne un altro', () => {
  const { run } = loadApp('2026-12-22T10:00:00');
  run("S.settings.goalWeight = 65; S.kv.targetChangedAt = '2026-12-15'");
  setupWeeks(run, { kcal: 1400, weights: [['2026-12-02', 70.2], ['2026-12-08', 70.0], ['2026-12-14', 70.3], ['2026-12-21', 70.1]] });
  assert.equal(run('targetAdvice()'), null);
});

test('se si mangia già molto meno dell\'obiettivo non propone di abbassarlo', () => {
  const { run } = loadApp('2026-12-22T10:00:00');
  run('S.settings.goalWeight = 65');
  setupWeeks(run, { kcal: 1050, weights: [['2026-12-02', 70.2], ['2026-12-08', 70.0], ['2026-12-14', 70.3], ['2026-12-21', 70.1]] });
  assert.equal(run('targetAdvice()'), null);
});

test('troppi pochi dati: nessun consiglio', () => {
  const { run } = loadApp('2026-12-22T10:00:00');
  run('S.settings.goalWeight = 65');
  setupWeeks(run, { kcal: 1400, weights: [['2026-12-14', 70.3], ['2026-12-21', 70.1]] });
  assert.equal(run('targetAdvice()'), null);
});
