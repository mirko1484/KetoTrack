// KetoTrack — obiettivi, backup, copie automatiche
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= IMPOSTAZIONI =================
function fillSettingsForm() {
  document.getElementById('cfgKcal').value = S.settings.kcal;
  document.getElementById('cfgCarb').value = S.settings.carb;
  document.getElementById('cfgProt').value = S.settings.prot;
  document.getElementById('cfgFat').value = S.settings.fat;
  document.getElementById('cfgGoal').value = S.settings.goalWeight || '';
  document.getElementById('cfgWater').value = S.settings.waterTarget || 8;
  document.getElementById('cfgFast').value = S.settings.fastTarget || 16;
  document.getElementById('cfgShowFast').checked = S.settings.showFasting !== false;
}

async function saveSettingsForm() {
  const before = S.settings;
  S.settings = {
    ...S.settings,
    kcal: num('cfgKcal') || DEFAULT_SETTINGS.kcal,
    carb: num('cfgCarb') || DEFAULT_SETTINGS.carb,
    prot: num('cfgProt') || DEFAULT_SETTINGS.prot,
    fat: num('cfgFat') || DEFAULT_SETTINGS.fat,
    goalWeight: num('cfgGoal') || null,
    waterTarget: Math.max(1, Math.round(num('cfgWater') || DEFAULT_SETTINGS.waterTarget)),
    fastTarget: Math.min(72, Math.max(8, num('cfgFast') || DEFAULT_SETTINGS.fastTarget)),
    showFasting: document.getElementById('cfgShowFast').checked
  };
  await applySettings(S.settings);
  showToast('Obiettivi salvati', 'Annulla', () => applySettings(before));
}

async function applySettings(settings) {
  S.settings = settings;
  await kvSet('settings', S.settings);
  fillSettingsForm();
  renderAll();
  renderMeasurements();
}

// ================= BACKUP =================
function hasAnyData() { return S.entries.length > 0 || S.measurements.length > 0; }

async function markBackup() {
  S.lastBackup = Date.now();
  await kvSet('lastBackup', S.lastBackup);
  renderBackupInfo();
}

function exportData() {
  return {
    app: 'ketotrack', schema: 3, version: APP_VERSION, exportedAt: new Date().toISOString(),
    settings: S.settings, foods: S.foods, entries: S.entries, measurements: S.measurements,
    meals: S.meals, daily: Object.values(S.daily),
    fasts: S.fasts, fasting: S.fasting, reminders: S.kv.reminders || null
  };
}

async function exportBackup() {
  const data = exportData();
  const json = JSON.stringify(data, null, 2);
  const name = `ketotrack-backup-${todayStr()}.json`;
  const file = new File([json], name, { type: 'application/json' });

  // Sul telefono apre il menu di condivisione (Drive, WhatsApp, File…)
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Backup KetoTrack' });
      await markBackup();
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  await markBackup();
}

// Accetta sia i backup di KetoTrack sia quelli di Coach Keto
function convertImport(data) {
  if (!data || typeof data !== 'object') throw new Error('File vuoto');
  if (data.app === 'ketotrack') {
    return {
      settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
      foods: Array.isArray(data.foods) ? data.foods : [],
      entries: Array.isArray(data.entries) ? data.entries : [],
      measurements: Array.isArray(data.measurements) ? data.measurements : [],
      meals: Array.isArray(data.meals) ? data.meals : seedMealsFromCombos(),
      daily: Array.isArray(data.daily) ? data.daily.filter(d => d && d.date) : [],
      // dalla versione 1.6 (schema 3): digiuno e promemoria
      fasts: Array.isArray(data.fasts) ? data.fasts.filter(f => f && f.start > 0 && f.end >= f.start) : [],
      fasting: data.fasting && data.fasting.start > 0 ? { start: data.fasting.start } : null,
      reminders: data.reminders && typeof data.reminders === 'object' ? data.reminders : null
    };
  }
  if (data.logs || data.measurements || data.foods) {
    const entries = [];
    Object.entries(data.logs || {}).forEach(([date, list]) => {
      (list || []).forEach((e, i) => entries.push({
        ...e, id: uid(), date,
        name: e.name || '', meal: MEALS.includes(e.meal) ? e.meal : 'Bevande / Extra',
        qty: +e.qty || 0, kcal: +e.kcal || 0, carb: +e.carb || 0, prot: +e.prot || 0, fat: +e.fat || 0,
        createdAt: i
      }));
    });
    const measurements = (data.measurements || []).filter(m => m && m.date).map(m => ({ ...m, id: uid() }));
    return {
      settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
      foods: Array.isArray(data.foods) ? data.foods.map(f => ({ ...f, cat: CATS[f.cat] ? f.cat : 'altro' })) : [],
      entries,
      measurements,
      meals: seedMealsFromCombos(),
      daily: [],
      fasts: [],
      fasting: null,
      reminders: null
    };
  }
  throw new Error('Formato non riconosciuto');
}

async function applyImport(data, sourceLabel) {
  let conv;
  try { conv = convertImport(data); } catch (e) { alert('File di backup non valido: ' + e.message); return; }
  const summary = `${new Set(conv.entries.map(e => e.date)).size} giorni di diario e ${conv.measurements.length} misure`;
  if (hasAnyData() && !confirm(`Importare ${summary} da ${sourceLabel}?\n\nI dati attuali di KetoTrack verranno sostituiti.`)) return;
  // aggiunge gli alimenti predefiniti mancanti
  DEFAULT_FOODS.forEach(df => { if (!conv.foods.some(f => f.id === df.id)) conv.foods.push({ ...df }); });
  if (hasAnyData()) await takeSnapshot('prima di: ' + sourceLabel);
  try {
    await dbReplaceAll(conv);
  } catch (e) { onDbError(e); return; }
  await loadAll();
  fillSettingsForm();
  renderFoods();
  renderSavedMeals();
  renderAll();
  renderMeasurements();
  renderSnapshots();
  document.getElementById('importBanner').style.display = 'none';
  showToast(`Importati ${summary}`);
}

function importBackupFile(ev) {
  const file = ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    let data;
    try { data = JSON.parse(e.target.result); } catch (err) { alert('Il file non è un backup valido.'); return; }
    applyImport(data, 'file');
  };
  reader.readAsText(file);
}

// ---------- copie automatiche sul telefono ----------
const SNAPSHOT_KEEP = 7;

async function takeSnapshot(reason) {
  const snap = { id: reason === 'automatica' ? 'auto-' + todayStr() : 'man-' + Date.now(), createdAt: Date.now(), reason, data: exportData() };
  await dbPut('snapshots', snap);
  // tiene solo le più recenti
  const all = (await idbGetAll('snapshots')).sort((a, b) => b.createdAt - a.createdAt);
  const extra = all.slice(SNAPSHOT_KEEP);
  if (extra.length) await idbWrite('snapshots', st => extra.forEach(x => st.delete(x.id))).catch(onDbError);
}

async function autoSnapshot() {
  if (!hasAnyData()) return;
  const all = await idbGetAll('snapshots');
  if (!all.some(x => x.id === 'auto-' + todayStr())) await takeSnapshot('automatica');
}

async function renderSnapshots() {
  const box = document.getElementById('snapshotList');
  if (!box || !db) return;
  const all = (await idbGetAll('snapshots')).sort((a, b) => b.createdAt - a.createdAt);
  box.innerHTML = all.length ? all.map(x => {
    const days = new Set((x.data.entries || []).map(e => e.date)).size;
    const when = new Date(x.createdAt).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `
      <div class="list-row">
        <div>${esc(when)}<small>${esc(x.reason)} • ${days} giorni • ${(x.data.measurements || []).length} misure</small></div>
        <button class="btn-secondary btn-small" onclick="restoreSnapshot('${esc(x.id)}')">Ripristina</button>
      </div>`;
  }).join('') : '<div class="muted">La prima copia verrà creata quando ci saranno dati.</div>';
}

async function restoreSnapshot(id) {
  const all = await idbGetAll('snapshots');
  const x = all.find(a => a.id === id);
  if (!x) return;
  applyImport(x.data, 'copia del ' + new Date(x.createdAt).toLocaleDateString('it-IT'));
}

// ---------- promemoria backup (una volta al giorno se è passata più di una settimana) ----------
function maybeNagBackup() {
  const days = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 86400000) : null;
  if (!hasAnyData() || (days != null && days < 7)) return false;
  if (S.kv.backupNagDay === todayStr()) return false;
  S.kv.backupNagDay = todayStr();
  kvSet('backupNagDay', todayStr());
  document.getElementById('newsTitle').textContent = 'È ora di un backup';
  document.getElementById('newsBody').innerHTML = `<p style="font-size:0.88rem; margin-bottom:8px;">${days == null ? 'Non hai ancora mai salvato un backup.' : `L'ultimo backup è di ${days} giorni fa.`}</p>
    <p class="muted">Il backup è un file da salvare su Drive, WhatsApp o nei File. È l'unico modo per non perdere i dati se cambi o perdi il telefono, o se disinstalli l'app.</p>`;
  document.getElementById('newsActions').innerHTML = `<div class="grid-2"><button class="btn-secondary" onclick="closeNews()">Più tardi</button><button onclick="closeNews(); exportBackup();">Salva backup</button></div>`;
  openModal('newsModal');
  return true;
}

// Se Coach Keto è pubblicata sullo stesso sito GitHub, i suoi dati sono leggibili da qui
function readCoachKetoLocal() {
  try {
    const raw = localStorage.getItem('coach_keto_v8_state');
    if (!raw) return null;
    const d = JSON.parse(raw);
    const n = Object.values(d.logs || {}).reduce((a, l) => a + (l ? l.length : 0), 0) + (d.measurements || []).length;
    return n > 0 ? d : null;
  } catch (e) { return null; }
}

function importFromCoachKeto() {
  const d = readCoachKetoLocal();
  if (!d) { showToast('Nessun dato di Coach Keto trovato su questo telefono.'); return; }
  applyImport(d, 'Coach Keto');
}

function renderBackupInfo() {
  const el = document.getElementById('lastBackupText');
  const days = S.lastBackup ? Math.floor((Date.now() - S.lastBackup) / 86400000) : null;
  el.textContent = S.lastBackup
    ? `Ultimo backup: ${new Date(S.lastBackup).toLocaleDateString('it-IT')} (${days === 0 ? 'oggi' : days + ' giorni fa'})`
    : 'Nessun backup fatto finora.';

  const banner = document.getElementById('backupBanner');
  if (hasAnyData() && (days == null || days >= 7)) {
    document.getElementById('backupBannerText').textContent = days == null
      ? 'Fai un primo backup: se disinstalli l’app i dati si perdono.'
      : `Ultimo backup ${days} giorni fa. Ti conviene farne uno nuovo.`;
    banner.style.display = '';
  } else {
    banner.style.display = 'none';
  }

  const coach = readCoachKetoLocal();
  document.getElementById('importCoachBtn').style.display = coach ? '' : 'none';
  document.getElementById('importBanner').style.display = coach && !hasAnyData() ? '' : 'none';
}

async function checkPersistence() {
  const badge = document.getElementById('persistBadge');
  try {
    if (navigator.storage && navigator.storage.persist) {
      let persisted = await navigator.storage.persisted();
      if (!persisted) persisted = await navigator.storage.persist();
      badge.textContent = persisted ? 'Protetti ✓' : 'Non garantiti';
      badge.className = 'badge ' + (persisted ? 'ok' : '');
    } else {
      badge.textContent = 'Locale';
    }
  } catch (e) { badge.textContent = 'Locale'; }
}
