// KetoTrack — promemoria
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).
//
// Una web app senza server non può far suonare il telefono a un'ora precisa quando è chiusa.
// Per questo i promemoria diventano eventi ricorrenti del CALENDARIO del telefono (file .ics),
// che suonano sempre. In più, dentro l'app, alcuni avvisi leggeri ("nudge") quando la si apre.

const REMINDER_DEFS = [
  { id: 'pranzo', title: 'KetoTrack: registra il pranzo', label: 'Registra il pranzo', freq: 'daily', time: '14:00', on: true },
  { id: 'cena', title: 'KetoTrack: registra la cena', label: 'Registra la cena', freq: 'daily', time: '21:00', on: true },
  { id: 'acqua', title: 'Bevi un bicchiere d’acqua', label: 'Acqua ogni 2 ore (10–20)', freq: 'daily', times: ['10:00', '12:00', '14:00', '16:00', '18:00', '20:00'], on: false },
  { id: 'chetoni', title: 'KetoTrack: misura chetoni e glicemia', label: 'Chetoni e glicemia', freq: 'daily', time: '07:45', on: false },
  { id: 'peso', title: 'KetoTrack: pesati (a digiuno)', label: 'Pesati', freq: 'weekly', day: 'MO', time: '07:30', on: true },
  { id: 'backup', title: 'KetoTrack: fai il backup', label: 'Backup dei dati', freq: 'weekly', day: 'SU', time: '21:00', on: true }
];
const WEEKDAYS = [['MO', 'lunedì'], ['TU', 'martedì'], ['WE', 'mercoledì'], ['TH', 'giovedì'], ['FR', 'venerdì'], ['SA', 'sabato'], ['SU', 'domenica']];

function reminderPrefs() {
  const saved = (S.kv && S.kv.reminders) || {};
  return {
    nudges: saved.nudges !== false,
    items: REMINDER_DEFS.map(d => ({ ...d, ...((saved.items || {})[d.id] || {}) }))
  };
}

async function saveReminderPrefs(prefs) {
  const value = { nudges: prefs.nudges, items: Object.fromEntries(prefs.items.map(i => [i.id, { on: i.on, time: i.time, day: i.day }])) };
  S.kv.reminders = value;
  await kvSet('reminders', value);
}

// ---------- file calendario (iCalendar, RFC 5545) ----------
const pad2 = n => String(n).padStart(2, '0');
function icsDate(d) { return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`; }
function icsStamp(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
// righe lunghe al massimo 75 byte, le successive iniziano con uno spazio
function icsFold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = [];
  let cur = '', curLen = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (curLen + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; curLen = 0; }
    cur += ch; curLen += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

// Primo giorno (da oggi in poi) in cui cade il promemoria
function firstOccurrence(item, time, now) {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  if (item.freq === 'weekly') {
    const want = WEEKDAYS.findIndex(w => w[0] === item.day);           // 0 = lunedì
    const today = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() + ((want - today + 7) % 7));
  }
  return d;
}

function buildIcs(items, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KetoTrack//Promemoria//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:KetoTrack'];
  const stamp = icsStamp(now);
  items.filter(i => i.on).forEach(item => {
    (item.times || [item.time]).forEach((time, k) => {
      const start = firstOccurrence(item, time, now);
      const rrule = item.freq === 'weekly' ? `RRULE:FREQ=WEEKLY;BYDAY=${item.day}` : 'RRULE:FREQ=DAILY';
      lines.push(
        'BEGIN:VEVENT',
        `UID:ketotrack-${item.id}-${k}-${stamp}@ketotrack`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${icsDate(start)}T${pad2(start.getHours())}${pad2(start.getMinutes())}00`,
        'DURATION:PT5M',
        rrule,
        `SUMMARY:${icsEscape(item.title)}`,
        'DESCRIPTION:Promemoria creato da KetoTrack. Per toglierlo elimina l’evento dal calendario.',
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(item.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
        'END:VEVENT'
      );
    });
  });
  lines.push('END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

async function exportReminders() {
  const prefs = readReminderForm();
  await saveReminderPrefs(prefs);
  const chosen = prefs.items.filter(i => i.on);
  if (!chosen.length) { showToast('Scegli almeno un promemoria.'); return; }
  const file = new File([buildIcs(prefs.items)], 'ketotrack-promemoria.ics', { type: 'text/calendar' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Promemoria KetoTrack' });
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- card in "Altro" ----------
function renderReminders() {
  const box = document.getElementById('reminderList');
  if (!box) return;
  const prefs = reminderPrefs();
  box.innerHTML = prefs.items.map(i => `
    <div class="rem-row">
      <label class="check-line"><input type="checkbox" id="rem_on_${i.id}" ${i.on ? 'checked' : ''} /> <span>${esc(i.label)}</span></label>
      <span class="rem-when">
        ${i.freq === 'weekly' ? `<select id="rem_day_${i.id}">${WEEKDAYS.map(([v, l]) => `<option value="${v}" ${v === i.day ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
        ${i.times ? '' : `<input type="time" id="rem_time_${i.id}" value="${esc(i.time)}" />`}
      </span>
    </div>`).join('');
  document.getElementById('remNudges').checked = prefs.nudges;
}

function readReminderForm() {
  const prefs = reminderPrefs();
  prefs.items.forEach(i => {
    const on = document.getElementById('rem_on_' + i.id);
    const t = document.getElementById('rem_time_' + i.id);
    const d = document.getElementById('rem_day_' + i.id);
    if (on) i.on = on.checked;
    if (t && /^\d{2}:\d{2}$/.test(t.value)) i.time = t.value;
    if (d) i.day = d.value;
  });
  prefs.nudges = document.getElementById('remNudges').checked;
  return prefs;
}

async function onNudgesToggle() {
  const prefs = reminderPrefs();
  prefs.nudges = document.getElementById('remNudges').checked;
  await saveReminderPrefs(prefs);
  renderNudges();
}

// ---------- avvisi dentro l'app ----------
// Restituisce gli avvisi validi adesso (funzione pura rispetto a S e all'ora passata)
function computeNudges(now = new Date()) {
  const date = localDateStr(now);
  const out = [];
  const h = now.getHours() + now.getMinutes() / 60;
  const tot = totalsFor(date);
  const water = dailyOf(date).water || 0;
  const target = S.settings.waterTarget || 8;
  // acqua: dalle 8 alle 21 si dovrebbe arrivare all'obiettivo
  if (h >= 11 && h < 22) {
    const expected = Math.floor(target * Math.min(1, (h - 8) / 13));
    if (expected - water >= 3) out.push({ id: 'acqua', text: `Acqua: ${water} ${water === 1 ? 'bicchiere' : 'bicchieri'} finora, a quest’ora di solito si è intorno a ${expected}.`, action: ['+1 bicchiere', 'changeWater(1)'] });
  }
  if (h >= 15 && !tot.count && !S.fasting) out.push({ id: 'vuoto', text: 'Oggi non hai ancora registrato niente.', action: ['Cerca alimento', 'openCatalog()'] });
  const weights = S.measurements.filter(m => m.peso != null).map(m => m.date).sort();
  if (weights.length) {
    const days = dayNum(date) - dayNum(weights[weights.length - 1]);
    if (days >= 7) out.push({ id: 'peso', text: `Ultima pesata ${days} giorni fa.`, action: ['Pesati', "switchTab('misure')"] });
  }
  return out;
}

function renderNudges() {
  const el = document.getElementById('nudges');
  if (!el) return;
  const hidden = (S.kv.nudgesHidden && S.kv.nudgesHidden.date === todayStr()) ? S.kv.nudgesHidden.ids : [];
  const list = reminderPrefs().nudges && curDate() === todayStr() ? computeNudges().filter(n => !hidden.includes(n.id)) : [];
  el.innerHTML = list.map(n => `
    <div class="nudge">
      <span>${esc(n.text)}</span>
      <span class="nudge-btns">
        ${n.action ? `<button class="btn-secondary btn-small" onclick="${n.action[1]}">${esc(n.action[0])}</button>` : ''}
        <button class="nudge-x" onclick="hideNudge('${n.id}')" aria-label="Nascondi per oggi">✕</button>
      </span>
    </div>`).join('');
}

async function hideNudge(id) {
  const cur = S.kv.nudgesHidden && S.kv.nudgesHidden.date === todayStr() ? S.kv.nudgesHidden.ids : [];
  S.kv.nudgesHidden = { date: todayStr(), ids: cur.concat(id) };
  await kvSet('nudgesHidden', S.kv.nudgesHidden);
  renderNudges();
}
