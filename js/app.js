// KetoTrack — tema, novità, navigazione, avvio
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= TEMA =================
function currentThemePref() { try { return localStorage.getItem('ketotrack_theme') || 'light'; } catch (e) { return 'light'; } }
function applyTheme() {
  const pref = currentThemePref();
  const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  document.getElementById('metaTheme').setAttribute('content', dark ? '#181B20' : '#FFFFFF');
  document.querySelectorAll('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.themeOpt === pref));
}
function setTheme(t) {
  try { localStorage.setItem('ketotrack_theme', t); } catch (e) {}
  kvSet('theme', t);
  applyTheme();
}
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// ================= NOVITÀ =================
const NEWS = {
  '1.6.0': [
    '<b>Chetoni e glicemia</b> in Misure, con grafico e fascia della chetosi (0,5–3 mmol/L)',
    '<b>Peso più chiaro</b>: media dei 7 giorni, ritmo in kg a settimana e quando arrivi all’obiettivo',
    '<b>Digiuno intermittente</b> nel Diario: si chiude da solo quando registri il primo alimento',
    '<b>Riepilogo della settimana</b> nello Storico',
    '<b>Fibre</b>: nel bilancio del giorno, negli alimenti e nei prodotti scansionati (con la casella per le etichette USA)',
    '<b>Promemoria</b> nel calendario del telefono (Altro → Promemoria) e piccoli avvisi dentro l’app',
    'Il coach propone di <b>adattare le calorie</b> se il peso è fermo da settimane',
    'Lo <b>scanner</b> ora funziona anche su iPhone e senza internet si apre lo stesso',
    '“Annulla” anche dopo aver modificato una voce, gli obiettivi o le misure'
  ],
  '1.5.0': [
    '<b>Coach automatico</b>: nella scheda Coach trovi il piano per chiudere la giornata, con i pasti che mancano e le grammature per arrivare in pari con i macro',
    'Il piano <b>si ricalcola da solo</b> a ogni alimento aggiunto; “Cambia” propone un altro piatto, “Aggiungi” lo mette nel diario',
    'Nel Diario, sotto il bilancio, una riga ti dice <b>cosa manca per chiudere</b> la giornata',
    '<b>Note del coach</b>: com’è andata negli ultimi 7 giorni (carboidrati, proteine, calorie, acqua)'
  ],
  '1.4.0': [
    '<b>Tema chiaro</b> (si cambia in Altro → Aspetto)',
    '<b>I miei pasti</b>: salva un pasto del diario e lo riaggiungi con un tocco',
    '<b>Copia dal giorno prima</b> anche solo un singolo pasto',
    '<b>Scansiona il codice a barre</b> delle confezioni (dati Open Food Facts)',
    '<b>Ricette</b>: metti insieme gli ingredienti e l’app calcola i valori',
    '<b>Acqua ed elettroliti</b> nel riepilogo del giorno',
    '<b>Grafico degli ultimi 14 giorni</b> nello Storico, con ⧉ per copiare un giorno su oggi',
    '<b>Peso obiettivo</b> e grafici anche per vita, fianchi e le altre misure',
    '<b>Coach</b> che pesca dal catalogo e da quello che mangi di più',
    '<b>Copie automatiche</b> giornaliere sul telefono e promemoria del backup'
  ]
};

function showNews(force) {
  const items = NEWS[APP_VERSION];
  if (!items) return false;
  if (!force && S.kv.lastSeenVersion === APP_VERSION) return false;
  document.getElementById('newsTitle').textContent = `Novità della versione ${APP_VERSION}`;
  document.getElementById('newsBody').innerHTML = `<ul class="news-list">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
  document.getElementById('newsActions').innerHTML = '<button class="btn-block" onclick="closeNews()">Ok, ho capito</button>';
  openModal('newsModal');
  return true;
}
function closeNews() {
  closeModal('newsModal');
  if (S.kv.lastSeenVersion !== APP_VERSION) { S.kv.lastSeenVersion = APP_VERSION; kvSet('lastSeenVersion', APP_VERSION); }
}

function jumpToCard(id) { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

// ================= NAVIGAZIONE =================
function switchTab(tab) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById('summaryCard').style.display = (tab === 'diario' || tab === 'coach') ? '' : 'none';
  if (tab === 'storico') renderHistory();
  if (tab === 'misure') renderMeasurements();
  if (tab === 'coach') { renderPlan(); renderCoachNotes(); }
  if (tab === 'altro') { renderSnapshots(); renderReminders(); }
  window.scrollTo({ top: 0 });
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
document.querySelectorAll('.modal-backdrop').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); }));

function renderAll() {
  renderSummary();
  renderWater();
  renderFast();
  renderNudges();
  renderPlanHint();
  if (document.getElementById('tab-coach').classList.contains('active')) { renderPlan(); renderCoachNotes(); }
  renderLog();
  renderCopyMealRow();
  renderHistory();
  renderBackupInfo();
}

function fillSelect(id, values, labels) {
  const sel = document.getElementById(id);
  sel.innerHTML = values.map((v, i) => `<option value="${esc(v)}">${esc(labels ? labels[i] : v)}</option>`).join('');
}

// Se l'app resta aperta oltre la mezzanotte, passa al nuovo giorno
let lastSeenToday = todayStr();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  applySeason();
  const t = todayStr();
  if (t !== lastSeenToday) {
    if (curDate() === lastSeenToday) document.getElementById('currentDate').value = t;
    lastSeenToday = t;
    document.getElementById('mealType').value = defaultMealForNow();
    renderAll();
  }
});

async function init() {
  fillSelect('mealType', MEALS);
  fillSelect('editLogMeal', MEALS);
  fillSelect('cfCat', Object.keys(SEC_LABELS), Object.values(SEC_LABELS));
  fillSelect('sheetMeal', MEALS);
  fillSelect('mmMeal', MEALS);
  applyTheme();
  document.getElementById('sheetMeal').addEventListener('change', updateSheet);
  document.getElementById('addSheet').addEventListener('click', e => { if (e.target.id === 'addSheet') closeSheet(); });
  document.getElementById('mealType').value = defaultMealForNow();
  document.getElementById('appVersion').textContent = 'v' + APP_VERSION;

  const dInput = document.getElementById('currentDate');
  dInput.value = todayStr();
  dInput.addEventListener('change', renderAll);
  document.getElementById('mDate').value = todayStr();

  try {
    db = await openDB();
    await loadAll();
  } catch (e) {
    alert('Impossibile aprire il database del telefono: ' + (e && e.message ? e.message : e) + '\nSe sei in navigazione privata, aprila in modalità normale.');
    return;
  }

  fillSettingsForm();
  renderFoods();
  renderSavedMeals();
  renderAll();
  renderMeasurements();
  renderReminders();
  checkPersistence();
  await autoSnapshot().catch(() => {});
  renderSnapshots();
  // prima le novità (una volta per versione), altrimenti il promemoria backup
  const isNewUser = !hasAnyData() && !S.kv.lastSeenVersion;
  if (isNewUser) { S.kv.lastSeenVersion = APP_VERSION; kvSet('lastSeenVersion', APP_VERSION); }
  else if (!showNews(false)) maybeNagBackup();
}

// ================= AGGIORNAMENTI APP =================
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js?v=' + encodeURIComponent(APP_VERSION), { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {});
}

// ================= STRISCIA SCORREVOLE =================
// Modifica qui l'elenco: ogni voce appare barrata
const TICKER_FOODS = [
  'Pasta', 'Riso', 'Pane', 'Pizza', 'Birra', 'Patate', 'Patatine', 'Gnocchi', 'Focaccia', 'Piadina',
  'Cracker', 'Grissini', 'Fette biscottate', 'Biscotti', 'Cereali', 'Polenta', 'Couscous', 'Farro', 'Orzo',
  'Mais', 'Fagioli', 'Ceci', 'Lenticchie', 'Zucchero', 'Miele', 'Marmellata', 'Nutella', 'Dolci', 'Torte',
  'Gelato', 'Cioccolato al latte', 'Banane', 'Uva', 'Fichi', 'Castagne', 'Succhi di frutta', 'Coca-Cola',
  'Bibite zuccherate', 'Spritz', 'Cocktail zuccherati', 'Latte'
];
const TICKER_SPEED = 45; // pixel al secondo: velocità media, leggibile

function buildTicker() {
  const track = document.getElementById('tickerTrack');
  if (!track) return;
  const one = TICKER_FOODS.map(f => `<span class="ticker-item">${esc(f)}</span><span class="ticker-sep"></span>`).join('');
  track.innerHTML = one + one; // doppio, per un giro continuo senza stacchi
  requestAnimationFrame(() => {
    const half = track.scrollWidth / 2;
    track.style.animationDuration = Math.max(10, half / TICKER_SPEED) + 's';
  });
}
buildTicker();

init();
