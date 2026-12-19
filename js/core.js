// KetoTrack — costanti, database locale, stato in memoria e utilità
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

const MEALS = ['Colazione', 'Pranzo', 'Spuntino', 'Cena', 'Bevande / Extra'];
const CATS = {
  proteina: 'Carne / Pesce / Affettati',
  latticini: 'Formaggi / Latticini',
  uova: 'Uova',
  verdura: 'Verdura',
  grassi: 'Olio / Frutta secca / Grassi',
  bevanda: 'Bevande / Alcol',
  altro: 'Altro'
};
const DEFAULT_SETTINGS = { kcal: 1450, carb: 25, prot: 95, fat: 100, goalWeight: null, waterTarget: 8, fastTarget: 16, showFasting: true };

const DEFAULT_FOODS = [
  { id: 'uova', name: 'Uova intere (1 uovo ≈ 60g)', cat: 'uova', kcal: 143, carb: 0.7, prot: 12.6, fat: 9.5, defQty: 120, quick: true },
  { id: 'cotto_nat', name: 'Prosciutto cotto naturale', cat: 'proteina', kcal: 140, carb: 0.6, prot: 21.0, fat: 4.6, defQty: 50, quick: true },
  { id: 'crudo', name: 'Prosciutto crudo San Daniele/Praga', cat: 'proteina', kcal: 278, carb: 0.0, prot: 26.7, fat: 17.8, defQty: 18, quick: true },
  { id: 'mozz_sl', name: 'Mozzarella senza lattosio', cat: 'latticini', kcal: 250, carb: 0.6, prot: 18.1, fat: 18.8, defQty: 80, quick: true },
  { id: 'polletto', name: 'Polletto / Petto di pollo cotto', cat: 'proteina', kcal: 180, carb: 0.0, prot: 27.0, fat: 8.0, defQty: 100, quick: true },
  { id: 'roastbeef', name: 'Roast-beef Black Angus', cat: 'proteina', kcal: 125, carb: 0.0, prot: 24.0, fat: 3.0, defQty: 120 },
  { id: 'salmone', name: 'Salmone fresco / affumicato', cat: 'proteina', kcal: 208, carb: 0.0, prot: 20.0, fat: 13.0, defQty: 120 },
  { id: 'tonno_nat', name: 'Tonno al naturale sgocciolato', cat: 'proteina', kcal: 105, carb: 0.0, prot: 24.0, fat: 0.8, defQty: 100 },
  { id: 'kebab', name: 'Carne kebab solo carne', cat: 'proteina', kcal: 215, carb: 1.5, prot: 21.0, fat: 13.5, defQty: 150 },
  { id: 'grana', name: 'Grana / Parmigiano', cat: 'latticini', kcal: 392, carb: 0.0, prot: 33.0, fat: 28.0, defQty: 25 },
  { id: 'philadelphia', name: 'Philadelphia', cat: 'latticini', kcal: 250, carb: 3.8, prot: 6.2, fat: 23.5, defQty: 40 },
  { id: 'rucola', name: 'Rucola', cat: 'verdura', kcal: 25, carb: 1.5, prot: 2.6, fat: 0.7, defQty: 60, quick: true },
  { id: 'iceberg', name: 'Insalata Iceberg', cat: 'verdura', kcal: 14, carb: 1.9, prot: 0.9, fat: 0.1, defQty: 75, quick: true },
  { id: 'valeriana', name: 'Valerianella', cat: 'verdura', kcal: 21, carb: 1.4, prot: 2.0, fat: 0.4, defQty: 100 },
  { id: 'olio_evo', name: 'Olio EVO (1 cucchiaio ≈ 10g)', cat: 'grassi', kcal: 900, carb: 0.0, prot: 0.0, fat: 100.0, defQty: 10, quick: true },
  { id: 'mandorle', name: 'Mandorle', cat: 'grassi', kcal: 579, carb: 4.5, prot: 21.0, fat: 50.0, defQty: 20 },
  { id: 'cioccolatino', name: 'Cioccolatino fondente (1 pezzo ≈ 10g)', cat: 'grassi', kcal: 540, carb: 2.5, prot: 0.8, fat: 34.0, defQty: 10, quick: true },
  { id: 'olive', name: 'Olive verdi/nere denocciolate', cat: 'grassi', kcal: 145, carb: 1.0, prot: 1.0, fat: 15.0, defQty: 25 },
  { id: 'vino', name: 'Vino rosso/bianco (1 calice ≈ 110ml)', cat: 'bevanda', kcal: 77, carb: 1.6, prot: 0.1, fat: 0.0, defQty: 110, quick: true },
  { id: 'vodka_tonica', name: 'Vodka + Tonica Zero (1 bicchiere ≈ 200ml)', cat: 'bevanda', kcal: 46, carb: 0.0, prot: 0.0, fat: 0.0, defQty: 200, quick: true },
  { id: 'caffe_grappa', name: 'Caffè corretto grappa', cat: 'bevanda', kcal: 65, carb: 0.2, prot: 0.1, fat: 0.0, defQty: 50 }
];

// ================= DATABASE LOCALE (IndexedDB) =================
const DB_NAME = 'ketotrack';
const DB_VERSION = 2;
let db = null;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains('entries')) d.createObjectStore('entries', { keyPath: 'id' }).createIndex('date', 'date');
      if (!d.objectStoreNames.contains('foods')) d.createObjectStore('foods', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('measurements')) d.createObjectStore('measurements', { keyPath: 'id' }).createIndex('date', 'date');
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv', { keyPath: 'key' });
      // v2: pasti salvati, dati giornalieri (acqua, elettroliti), copie automatiche
      if (!d.objectStoreNames.contains('meals')) d.createObjectStore('meals', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('daily')) d.createObjectStore('daily', { keyPath: 'date' });
      if (!d.objectStoreNames.contains('snapshots')) d.createObjectStore('snapshots', { keyPath: 'id' });
    };
    req.onsuccess = () => {
      const d = req.result;
      d.onversionchange = () => { d.close(); location.reload(); };
      resolve(d);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => showToast('Chiudi le altre finestre di KetoTrack per completare l\u2019aggiornamento.');
  });
}

function idbGetAll(store) {
  return new Promise((resolve, reject) => {
    const r = db.transaction(store).objectStore(store).getAll();
    r.onsuccess = () => resolve(r.result || []);
    r.onerror = () => reject(r.error);
  });
}

function idbWrite(store, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, 'readwrite');
    fn(t.objectStore(store));
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const dbPut = (store, val) => idbWrite(store, s => s.put(val)).catch(onDbError);
const dbPutMany = (store, vals) => idbWrite(store, s => vals.forEach(v => s.put(v))).catch(onDbError);
const dbDel = (store, key) => idbWrite(store, s => s.delete(key)).catch(onDbError);
const kvSet = (key, value) => dbPut('kv', { key, value });

function dbReplaceAll(data) {
  return new Promise((resolve, reject) => {
    const stores = ['entries', 'foods', 'measurements', 'kv', 'meals', 'daily'];
    const t = db.transaction(stores, 'readwrite');
    stores.forEach(s => t.objectStore(s).clear());
    data.entries.forEach(e => t.objectStore('entries').put(e));
    data.foods.forEach(f => t.objectStore('foods').put(f));
    data.measurements.forEach(m => t.objectStore('measurements').put(m));
    (data.meals || []).forEach(m => t.objectStore('meals').put(m));
    (data.daily || []).forEach(d => t.objectStore('daily').put(d));
    t.objectStore('kv').put({ key: 'settings', value: data.settings });
    t.objectStore('kv').put({ key: 'fasts', value: data.fasts || [] });
    t.objectStore('kv').put({ key: 'fasting', value: data.fasting || null });
    // promemoria: quelli del backup, altrimenti si tengono quelli attuali
    const rem = data.reminders || (S.kv && S.kv.reminders);
    if (rem) t.objectStore('kv').put({ key: 'reminders', value: rem });
    t.objectStore('kv').put({ key: 'lastBackup', value: S.lastBackup || 0 });
    t.objectStore('kv').put({ key: 'mealsSeeded', value: true });
    t.objectStore('kv').put({ key: 'lastSeenVersion', value: APP_VERSION });
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

function onDbError(err) {
  console.error(err);
  showToast('⚠️ Errore nel salvataggio: ' + (err && err.message ? err.message : err));
}

// Dati in memoria (copia del database)
const S = { settings: { ...DEFAULT_SETTINGS }, foods: [], entries: [], measurements: [], meals: [], daily: {}, fasts: [], fasting: null, lastBackup: 0, kv: {} };

async function loadAll() {
  const [entries, foods, measurements, kv, meals, daily] = await Promise.all([
    idbGetAll('entries'), idbGetAll('foods'), idbGetAll('measurements'), idbGetAll('kv'), idbGetAll('meals'), idbGetAll('daily')
  ]);
  S.entries = entries;
  S.measurements = measurements;
  const kvMap = Object.fromEntries(kv.map(x => [x.key, x.value]));
  S.kv = kvMap;
  S.settings = { ...DEFAULT_SETTINGS, ...(kvMap.settings || {}) };
  S.lastBackup = kvMap.lastBackup || 0;
  S.fasts = Array.isArray(kvMap.fasts) ? kvMap.fasts : [];
  S.fasting = kvMap.fasting || null;
  S.meals = meals;
  S.daily = Object.fromEntries(daily.map(d => [d.date, d]));

  // Aggiunge gli alimenti predefiniti mancanti (non tocca quelli modificati o nascosti)
  const missing = DEFAULT_FOODS.filter(df => !foods.some(f => f.id === df.id));
  if (missing.length) {
    await dbPutMany('foods', missing);
    foods.push(...missing);
  }
  S.foods = foods;
  rebuildFoodIndex();

  // Prima volta con i pasti salvati: le vecchie combo diventano pasti modificabili
  if (!kvMap.mealsSeeded) {
    const seeded = seedMealsFromCombos();
    if (seeded.length) await dbPutMany('meals', seeded);
    S.meals.push(...seeded);
    await kvSet('mealsSeeded', true);
  }
}

// ================= UTILITY =================
function uid() {
  return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// Data LOCALE (non UTC): così i pasti dopo mezzanotte finiscono nel giorno giusto
function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function todayStr() { return localDateStr(); }
function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return localDateStr(new Date(y, m - 1, d + n));
}
function fmtDate(dateStr, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('it-IT', opts);
}
function curDate() { return document.getElementById('currentDate').value || todayStr(); }
function shortName(name) { return String(name).split('(')[0].trim(); }
function r1(n) { return Math.round(n * 10) / 10; }
// Alimenti = catalogo integrato (alimenti.js) + quelli salvati nel database (personali o modificati)
const CAT_TO_SEC = { proteina: 'carne', latticini: 'formaggi', uova: 'uova', verdura: 'verdura', grassi: 'grassi', bevanda: 'bevanda', altro: 'altro' };
const HAS_CATALOG = typeof CATALOG !== 'undefined';
const SEC_LABELS = typeof SECTIONS !== 'undefined' ? SECTIONS : { altro: 'Altro' };
let FOOD_INDEX = new Map();
function secOf(f) {
  if (f.sec && SEC_LABELS[f.sec]) return f.sec;
  if (typeof BASE_FOOD_SEC !== 'undefined' && BASE_FOOD_SEC[f.id]) return BASE_FOOD_SEC[f.id];
  if (SEC_LABELS[f.cat]) return f.cat;
  return CAT_TO_SEC[f.cat] || 'altro';
}
function rebuildFoodIndex() {
  const m = new Map();
  if (HAS_CATALOG) CATALOG.forEach(c => m.set(c.id, { ...c, cat: c.sec, builtin: true }));
  S.foods.forEach(f => m.set(f.id, { ...(m.get(f.id) || {}), ...f }));
  // fibre del catalogo (alimenti.js → FIBER) dove l'alimento non ha già un valore suo
  const fib = typeof FIBER !== 'undefined' ? FIBER : {};
  m.forEach((f, id) => { if (f.fiber == null && fib[id] != null) m.set(id, { ...f, fiber: fib[id] }); });
  FOOD_INDEX = m;
}
function getFood(id) { return FOOD_INDEX.get(id) || null; }
function allFoods() { return [...FOOD_INDEX.values()]; }
function storableFood(f) { const { builtin, ...rest } = f; return rest; }
async function upsertFood(f) {
  const clean = storableFood(f);
  S.foods = S.foods.filter(x => x.id !== clean.id).concat(clean);
  rebuildFoodIndex();
  await dbPut('foods', clean);
}
function num(id) { const v = parseFloat(document.getElementById(id).value); return isNaN(v) ? null : v; }

// carb = carboidrati NETTI; fiber (fibre) solo se l'alimento ha il valore
function macrosFor(food, qty) {
  const r = qty / 100;
  const m = { kcal: Math.round(food.kcal * r), carb: r1(food.carb * r), prot: r1(food.prot * r), fat: r1(food.fat * r) };
  if (food.fiber != null && food.fiber !== '') m.fiber = r1(food.fiber * r);
  return m;
}

// Etichette USA/Canada: i carboidrati sono TOTALI (fibre comprese). In Europa sono già netti.
function netCarbsFromLabel(carb, fiber, labelIncludesFiber) {
  if (carb == null) return carb;
  if (!labelIncludesFiber || !fiber) return carb;
  return Math.max(0, r1(carb - fiber));
}

function makeEntry(date, meal, food, qty) {
  return { id: uid(), date, meal, foodId: food.id, name: shortName(food.name), cat: food.cat, qty, ...macrosFor(food, qty), createdAt: Date.now() };
}

function entriesFor(date) {
  return S.entries
    .filter(e => e.date === date)
    .sort((a, b) => (MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal)) || ((a.createdAt || 0) - (b.createdAt || 0)));
}

function totalsFor(date) {
  return entriesFor(date).reduce((acc, x) => {
    acc.kcal += x.kcal || 0; acc.carb += x.carb || 0; acc.prot += x.prot || 0; acc.fat += x.fat || 0;
    if (x.fiber != null) { acc.fiber += x.fiber; acc.fiberItems++; }
    if (x.cat === 'uova' || String(x.name).toLowerCase().includes('uov')) acc.hasEggs = true;
    acc.usedFoods.add(x.foodId);
    acc.count++;
    return acc;
  }, { kcal: 0, carb: 0, prot: 0, fat: 0, fiber: 0, fiberItems: 0, hasEggs: false, usedFoods: new Set(), count: 0 });
}

function defaultMealForNow() {
  const h = new Date().getHours();
  if (h < 11) return 'Colazione';
  if (h < 15) return 'Pranzo';
  if (h < 18.5) return 'Spuntino';
  return 'Cena';
}

let toastTimer = null;
function showToast(msg, actionLabel, actionFn, ms = 4000) {
  const t = document.getElementById('toast');
  const b = document.getElementById('toastBtn');
  document.getElementById('toastMsg').textContent = msg;
  if (actionLabel) {
    b.textContent = actionLabel;
    b.style.display = '';
    b.onclick = () => { t.classList.remove('show'); actionFn(); };
  } else {
    b.style.display = 'none';
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
