// Carica gli script dell'app in un contesto isolato (senza browser) per provarne la logica.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
// Gli stessi file, nello stesso ordine, di index.html (tranne quelli che toccano solo la grafica)
const SCRIPTS = ['alimenti.js', 'js/version.js', 'js/core.js', 'js/diario.js', 'js/alimenti-ui.js', 'js/storico.js', 'js/coach.js',
  'js/misure.js', 'js/digiuno.js', 'js/promemoria.js', 'js/backup.js'];

// Elemento finto: accetta qualsiasi lettura/scrittura senza fare nulla
function fakeEl() {
  return new Proxy({ style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, value: '' }, {
    get: (t, k) => (k in t ? t[k] : () => fakeEl())
  });
}

/**
 * @param {string} now  data e ora "adesso", es. '2026-12-14T09:00:00'
 */
function loadApp(now = '2026-12-14T09:00:00') {
  const fixed = new Date(now).getTime();
  const ctx = {
    console, TextEncoder, URL, Map, Set, Promise, JSON, Math,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    crypto: { randomUUID: () => 'id-' + Math.random().toString(36).slice(2) },
    localStorage: { getItem: () => null, setItem() {} },
    navigator: {},
    document: { getElementById: () => null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, visibilityState: 'hidden', createElement: fakeEl, body: fakeEl() },
    window: { addEventListener() {} }
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  // orologio fermo: new Date() e Date.now() restituiscono sempre "now"
  vm.runInContext(`(() => {
    const Real = Date;
    class FixedDate extends Real {
      constructor(...a) { if (a.length) super(...a); else super(${fixed}); }
      static now() { return ${fixed}; }
    }
    globalThis.Date = FixedDate;
  })();`, ctx);
  for (const f of SCRIPTS) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  // senza database: le scritture non fanno nulla, i dati restano in S
  vm.runInContext(`
    db = null;
    idbWrite = async () => {};   // dbPut, dbDel, kvSet… passano tutti da qui
    idbGetAll = async () => [];
    renderAll = () => {}; renderFast = () => {}; renderMeasurements = () => {}; renderCoachNotes = () => {};
    showToast = (msg, label, fn) => { globalThis.__toast = { msg, label, fn }; };
    S.foods = DEFAULT_FOODS.map(f => ({ ...f }));
    rebuildFoodIndex();
  `, ctx);
  const run = code => vm.runInContext(code, ctx);
  // come run, ma restituisce una copia "normale" (gli oggetti del contesto isolato non si confrontano bene)
  const val = code => JSON.parse(JSON.stringify(run(code)));
  return { ctx, run, val };
}

module.exports = { loadApp, ROOT };
