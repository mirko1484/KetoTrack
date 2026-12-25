const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT } = require('./helpers');

// Esegue js/stagione.js come se oggi fosse `now` e dice se il tema delle feste è attivo
function seasonAt(now) {
  const attrs = {};
  const ctx = { document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: k => { delete attrs[k]; } } } };
  vm.createContext(ctx);
  vm.runInContext(`globalThis.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(${new Date(now).getTime()}); } };`, ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/stagione.js'), 'utf8'), ctx);
  return attrs['data-season'] || null;
}

test('il tema delle feste è attivo fino al 5 gennaio e il 6 gennaio torna normale', () => {
  assert.equal(seasonAt('2026-11-30T23:59:00'), null);
  assert.equal(seasonAt('2026-12-01T00:00:00'), 'feste');
  assert.equal(seasonAt('2026-12-25T10:00:00'), 'feste');
  assert.equal(seasonAt('2027-01-01T00:30:00'), 'feste');
  assert.equal(seasonAt('2027-01-05T23:59:00'), 'feste');
  assert.equal(seasonAt('2027-01-06T00:00:00'), null);
  assert.equal(seasonAt('2027-03-10T12:00:00'), null);
  assert.equal(seasonAt('2027-12-25T12:00:00'), null, 'il prossimo anno non si riaccende da solo');
});
