// KetoTrack — digiuno intermittente
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).
//
// S.fasting = { start } mentre il digiuno è in corso (null altrimenti)
// S.fasts   = digiuni conclusi [{ start, end }] (gli ultimi 90), salvati nel database e nel backup
// Quando si registra un alimento di oggi durante un digiuno, il digiuno si chiude da solo
// (non con caffè, tè o bibite zero).

const FASTS_KEEP = 90;
const HOUR = 3600000;

function fmtDuration(ms) {
  const min = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}
function fmtClock(ts) { return new Date(ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); }

// Momento dell'ultimo alimento registrato (oggi o ieri), per far partire il digiuno da lì
function lastFoodTime(now = Date.now()) {
  const today = localDateStr(new Date(now));
  const yesterday = addDays(today, -1);
  const ts = S.entries.filter(e => (e.date === today || e.date === yesterday) && e.createdAt > 1e12 && e.createdAt <= now).map(e => e.createdAt);
  return ts.length ? Math.max(...ts) : null;
}

// Statistiche dei digiuni conclusi in un intervallo di date (inizio compreso)
function fastStats(fromDate, toDate) {
  const list = S.fasts.filter(f => { const d = localDateStr(new Date(f.end)); return d >= fromDate && d <= toDate; });
  const target = (S.settings.fastTarget || 16) * HOUR;
  const hours = list.map(f => (f.end - f.start) / HOUR);
  return {
    count: list.length,
    reached: list.filter(f => f.end - f.start >= target).length,
    avgHours: hours.length ? hours.reduce((a, h) => a + h, 0) / hours.length : null
  };
}

async function saveFasting() {
  await kvSet('fasting', S.fasting);
  await kvSet('fasts', S.fasts);
}

async function startFast(fromLastFood) {
  const start = fromLastFood ? (lastFoodTime() || Date.now()) : Date.now();
  S.fasting = { start };
  await saveFasting();
  renderFast();
  showToast(`Digiuno iniziato alle ${fmtClock(start)}`, 'Annulla', async () => { S.fasting = null; await saveFasting(); renderFast(); });
}

// Chiude il digiuno in corso. Restituisce la funzione per annullare, oppure null.
async function stopFast(end = Date.now()) {
  if (!S.fasting) return null;
  const was = S.fasting;
  const done = { start: was.start, end: Math.max(end, was.start) };
  S.fasting = null;
  S.fasts = S.fasts.concat(done).sort((a, b) => a.end - b.end).slice(-FASTS_KEEP);
  await saveFasting();
  renderFast();
  return { done, undo: async () => { S.fasting = was; S.fasts = S.fasts.filter(f => f !== done); await saveFasting(); renderFast(); } };
}

async function stopFastButton() {
  const r = await stopFast();
  if (r) showToast(`Digiuno chiuso: ${fmtDuration(r.done.end - r.done.start)}`, 'Annulla', r.undo);
}

// Chiamata da addEntries: registrare cibo di oggi chiude il digiuno.
// Caffè, tè, tisane e bibite zero (meno di FAST_FREE_KCAL) non lo interrompono.
const FAST_FREE_KCAL = 10;
async function endFastOnFood(list) {
  if (!S.fasting || !list.some(e => e.date === todayStr() && (e.kcal || 0) >= FAST_FREE_KCAL)) return null;
  return stopFast();
}

function renderFast() {
  const el = document.getElementById('fastRow');
  if (!el) return;
  if (!S.settings.showFasting || curDate() !== todayStr()) { el.style.display = 'none'; return; }
  el.style.display = '';
  const target = (S.settings.fastTarget || 16) * HOUR;
  if (S.fasting) {
    const ms = Date.now() - S.fasting.start;
    const pct = Math.min(100, (ms / target) * 100);
    const done = ms >= target;
    el.innerHTML = `
      <div class="fast-head">
        <span class="lbl">Digiuno</span>
        <b class="${done ? 'ok' : ''}">${fmtDuration(ms)}</b>
        <span class="muted">/ ${S.settings.fastTarget || 16}h · dalle ${fmtClock(S.fasting.start)}${done ? ' · obiettivo raggiunto' : ` · mancano ${fmtDuration(target - ms)}`}</span>
        <button class="btn-secondary btn-small" onclick="stopFastButton()">Termina</button>
      </div>
      <div class="bar-bg"><div class="bar-fill" style="width:${pct}%; background:${done ? 'var(--ok)' : 'var(--prot)'};"></div></div>`;
    return;
  }
  const last = S.fasts[S.fasts.length - 1];
  const lastTxt = last ? `ultimo ${fmtDuration(last.end - last.start)}` : 'tocca per iniziare';
  const lf = lastFoodTime();
  const fromFood = lf && Date.now() - lf < 20 * HOUR ? `<button class="btn-secondary btn-small" onclick="startFast(true)">Dall'ultimo pasto (${fmtClock(lf)})</button>` : '';
  el.innerHTML = `
    <div class="fast-head">
      <span class="lbl">Digiuno</span>
      <span class="muted">${lastTxt}</span>
      <span class="fast-btns">${fromFood}<button class="btn-secondary btn-small" onclick="startFast(false)">Inizia ora</button></span>
    </div>`;
}

// aggiorna il contatore ogni 30 secondi mentre l'app è aperta
setInterval(() => { if (S.fasting && document.visibilityState === 'visible') renderFast(); }, 30000);
