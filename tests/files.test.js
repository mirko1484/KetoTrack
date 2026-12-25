// Controlli sui file: niente riferimenti rotti e versione scritta in un solo posto
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, ROOT } = require('./helpers');

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('ogni script e foglio di stile di index.html esiste', () => {
  const html = read('index.html');
  const refs = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map(m => m[1]).filter(r => !/^https?:/.test(r));
  assert.ok(refs.length > 10);
  refs.forEach(r => assert.ok(fs.existsSync(path.join(ROOT, r)), `manca ${r}`));
});

test('il service worker salva tutti i file dell\'app (e solo file che esistono)', () => {
  const sw = read('sw.js');
  const assets = [...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assets.filter(a => a !== './').forEach(a => assert.ok(fs.existsSync(path.join(ROOT, a)), `sw.js elenca ${a} che non esiste`));
  const html = read('index.html');
  [...html.matchAll(/<script src="([^"]+)"/g)].map(m => './' + m[1]).forEach(s => assert.ok(assets.includes(s), `sw.js non salva ${s}: offline non funzionerebbe`));
  assert.ok(assets.includes('./vendor/zxing.min.js'), 'lo scanner per iPhone deve funzionare anche offline');
  assert.ok(assets.includes('./css/style.css'));
});

test('il numero di versione è scritto solo in js/version.js', () => {
  const { run } = loadApp();
  const v = run('APP_VERSION');
  assert.match(v, /^\d+\.\d+\.\d+$/);
  assert.ok(!/\d+\.\d+\.\d+/.test(read('sw.js').replace(/\/\/.*$/gm, '')), 'sw.js non deve avere un numero di versione scritto a mano');
  assert.match(read('js/app.js'), /register\('\.\/sw\.js\?v=' \+ encodeURIComponent\(APP_VERSION\)/);
});

test('la versione attuale ha la sua voce nel CHANGELOG (e le novità, se non è una correzione x.y.Z)', () => {
  const { run } = loadApp();
  const v = run('APP_VERSION');
  assert.ok(read('CHANGELOG.md').includes(`## ${v}`), `CHANGELOG.md non ha la sezione ${v}`);
  if (!/\.0$/.test(v)) return; // versioni di correzione: la finestra delle novità è facoltativa
  assert.ok(new RegExp(`'${v.replace(/\./g, '\\.')}': \\[`).test(read('js/app.js')), `NEWS in js/app.js non ha la versione ${v}`);
});

test('nel catalogo gli id sono unici e i valori sensati', () => {
  const { val } = loadApp();
  const foods = val('CATALOG');
  const ids = new Set();
  foods.forEach(f => {
    assert.ok(!ids.has(f.id), `id doppio ${f.id}`); ids.add(f.id);
    ['kcal', 'carb', 'prot', 'fat'].forEach(k => assert.ok(f[k] >= 0, `${f.id}.${k}`));
    assert.ok(f.carb + f.prot + f.fat <= 100.5, `${f.id}: più di 100 g di macro su 100 g`);
  });
  Object.keys(val('FIBER')).forEach(id => assert.ok(ids.has(id) || val('DEFAULT_FOODS').some(f => f.id === id), `fibre per ${id} che non esiste`));
});
