// KetoTrack — peso, misure, chetoni e glicemia
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= MISURE =================
// key: nome nel database • input: id del campo • unit: unità • better: 'down' se scendere è un bene, 'up' se salire è un bene
const M_FIELDS = [
  { key: 'peso', input: 'mPeso', label: 'Peso', unit: ' kg', better: 'down', step: 0.1 },
  { key: 'vita', input: 'mVita', label: 'Vita', unit: ' cm', better: 'down', step: 0.5 },
  { key: 'fianchi', input: 'mFianchi', label: 'Fianchi', unit: ' cm', better: 'down', step: 0.5 },
  { key: 'petto', input: 'mPetto', label: 'Petto', unit: ' cm', better: 'down', step: 0.5 },
  { key: 'coscia', input: 'mCoscia', label: 'Coscia', unit: ' cm', better: 'down', step: 0.5 },
  { key: 'ginocchio', input: 'mGinocchio', label: 'Ginocchio', unit: ' cm', better: 'down', step: 0.5 },
  { key: 'braccio', input: 'mBraccio', label: 'Braccio', unit: ' cm', better: 'down', step: 0.5 },
  { key: 'chetoni', input: 'mChetoni', label: 'Chetoni', unit: ' mmol/L', better: 'up', step: 0.1 },
  { key: 'glicemia', input: 'mGlicemia', label: 'Glicemia', unit: ' mg/dL', better: 'down', step: 1 }
];
const M_BODY = ['vita', 'fianchi', 'petto', 'coscia', 'ginocchio', 'braccio'];
const M_BLOOD = ['chetoni', 'glicemia'];
const mField = key => M_FIELDS.find(f => f.key === key) || M_FIELDS[0];

// Chetoni nel sangue (mmol/L): sotto 0,5 non si è in chetosi; 0,5–3 è la chetosi "nutrizionale".
function ketoneZone(v) {
  if (v == null) return null;
  if (v < 0.5) return { cls: '', text: 'non in chetosi' };
  if (v <= 3) return { cls: 'ok', text: 'in chetosi' };
  return { cls: 'bad', text: 'valore alto: se non stai bene, senti il medico' };
}

// ---------- calcoli sul peso (funzioni pure, provate nei test) ----------
function dayNum(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

// Media mobile: per ogni pesata, la media delle pesate dei `days` giorni fino a quel giorno
function movingAverage(pts, days = 7) {
  return pts.map(p => {
    const end = dayNum(p.date);
    const win = pts.filter(q => { const n = dayNum(q.date); return n <= end && n > end - days; });
    return { date: p.date, value: win.reduce((a, q) => a + q.value, 0) / win.length };
  });
}

// Ritmo in kg/settimana: retta che passa meglio tra le pesate degli ultimi `windowDays` giorni.
// Servono almeno 3 pesate distribuite su almeno 7 giorni, altrimenti null.
function weightRate(pts, windowDays = 28) {
  if (pts.length < 3) return null;
  const last = dayNum(pts[pts.length - 1].date);
  const win = pts.filter(p => dayNum(p.date) > last - windowDays);
  if (win.length < 3) return null;
  const xs = win.map(p => dayNum(p.date)), ys = win.map(p => p.value);
  if (xs[xs.length - 1] - xs[0] < 7) return null;
  const mx = xs.reduce((a, v) => a + v, 0) / xs.length, my = ys.reduce((a, v) => a + v, 0) / ys.length;
  let num = 0, den = 0;
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  if (!den) return null;
  return (num / den) * 7;
}

// Quante settimane mancano all'obiettivo con il ritmo attuale (null se non ci si sta avvicinando)
function goalEta(current, goal, ratePerWeek) {
  if (current == null || goal == null || ratePerWeek == null) return null;
  const diff = current - goal;
  if (Math.abs(diff) < 0.05) return { weeks: 0 };
  if (ratePerWeek === 0 || Math.sign(ratePerWeek) === Math.sign(diff)) return null; // si sta allontanando o è fermo
  const weeks = Math.abs(diff / ratePerWeek);
  return weeks > 260 ? null : { weeks };
}

function weightPoints() {
  return S.measurements.filter(m => m.peso != null).sort((a, b) => a.date.localeCompare(b.date)).map(m => ({ date: m.date, value: +m.peso }));
}

// Riassunto usato da grafico, coach e riepilogo settimanale
function weightStats() {
  const pts = weightPoints();
  if (!pts.length) return null;
  const avg = movingAverage(pts);
  const current = avg[avg.length - 1].value;
  const rate = weightRate(pts);
  const goal = S.settings.goalWeight ? +S.settings.goalWeight : null;
  return { pts, avg, current, last: pts[pts.length - 1].value, rate, goal, eta: goalEta(current, goal, rate) };
}

// ---------- modulo ----------
function sortedMeasurements() {
  return [...S.measurements].sort((a, b) => b.date.localeCompare(a.date));
}

function loadMeasurementIntoForm() {
  const date = document.getElementById('mDate').value;
  const m = S.measurements.find(x => x.date === date);
  M_FIELDS.forEach(({ key, input }) => { document.getElementById(input).value = m && m[key] != null ? m[key] : ''; });
}

async function saveMeasurement() {
  const date = document.getElementById('mDate').value || todayStr();
  const values = {};
  M_FIELDS.forEach(({ key, input }) => { values[key] = num(input); });
  if (M_FIELDS.every(({ key }) => values[key] == null)) { showToast('Inserisci almeno un valore.'); return; }

  const existing = S.measurements.find(x => x.date === date);
  let entry;
  if (existing) {
    entry = { ...existing };
    M_FIELDS.forEach(({ key }) => { if (values[key] != null) entry[key] = values[key]; });
  } else {
    entry = { id: uid(), date, ...values };
  }
  S.measurements = S.measurements.filter(x => x.id !== entry.id);
  S.measurements.push(entry);
  await dbPut('measurements', entry);
  M_FIELDS.forEach(({ input }) => { document.getElementById(input).value = ''; });
  renderMeasurements();
  const undo = async () => {
    S.measurements = S.measurements.filter(x => x.id !== entry.id);
    if (existing) { S.measurements.push(existing); await dbPut('measurements', existing); }
    else await dbDel('measurements', entry.id);
    renderMeasurements();
  };
  showToast(existing ? 'Misure aggiornate' : 'Misure salvate', 'Annulla', undo);
}

async function deleteMeasurement(id) {
  const item = S.measurements.find(m => m.id === id);
  if (!item) return;
  S.measurements = S.measurements.filter(m => m.id !== id);
  await dbDel('measurements', id);
  renderMeasurements();
  showToast('Misura eliminata', 'Annulla', async () => {
    S.measurements.push(item);
    await dbPut('measurements', item);
    renderMeasurements();
  });
}

function editMeasurement(id) {
  const m = S.measurements.find(x => x.id === id);
  if (!m) return;
  document.getElementById('mDate').value = m.date;
  loadMeasurementIntoForm();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function fmtDiff(curr, prev, unit, better = 'down') {
  if (curr == null) return '–';
  let diff = '';
  if (prev != null) {
    const d = r1(curr - prev);
    const good = better === 'up' ? d > 0 : d < 0;
    if (d !== 0) diff = ` <span class="${good ? 'diff-neg' : 'diff-pos'}">${d > 0 ? '+' : ''}${d}</span>`;
  }
  return `${curr}${unit}${diff}`;
}

const fmtNum = (v, dec = 1) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec });

function fmtWeeks(weeks) {
  if (weeks < 1.5) return 'circa una settimana';
  if (weeks < 10) return `circa ${Math.round(weeks)} settimane`;
  return `circa ${Math.round(weeks / 4.35)} mesi`;
}

let measureField = 'peso';
function setMeasureField(k) { measureField = k; renderWeightChart(); }

function renderWeightInfo(field) {
  const goalEl = document.getElementById('goalLine');
  if (field.key === 'chetoni') {
    const pts = S.measurements.filter(m => m.chetoni != null).sort((a, b) => a.date.localeCompare(b.date));
    const last = pts.length ? pts[pts.length - 1].chetoni : null;
    const z = ketoneZone(last);
    goalEl.innerHTML = 'Chetosi nutrizionale: <b>0,5–3 mmol/L</b> (chetoni nel sangue, misurati con le strisce).' + (z ? ` Ultimo valore: <b>${fmtNum(last)}</b>, ${esc(z.text)}.` : '');
    return;
  }
  if (field.key === 'glicemia') {
    goalEl.innerHTML = 'Glicemia a digiuno, in mg/dL. I valori di riferimento li decide chi ti segue.';
    return;
  }
  if (field.key !== 'peso') { goalEl.innerHTML = ''; return; }
  const st = weightStats();
  if (!st) { goalEl.innerHTML = ''; return; }
  const parts = [];
  if (st.pts.length >= 2) parts.push(`Media 7 giorni <b>${fmtNum(st.current)} kg</b>`);
  if (st.rate != null) parts.push(`ritmo <b>${st.rate > 0 ? '+' : ''}${fmtNum(st.rate, 2)} kg/sett.</b>`);
  else if (st.pts.length >= 2) parts.push('il ritmo appare con almeno 3 pesate in una settimana');
  if (st.goal) {
    const diff = r1(st.current - st.goal);
    const losing = st.pts[0].value >= st.goal; // obiettivo di calo (il caso normale) o di aumento
    if (Math.abs(diff) < 0.05 || (losing ? diff < 0 : diff > 0)) parts.push(`obiettivo <b>${st.goal} kg</b> raggiunto`);
    else {
      let t = `obiettivo <b>${st.goal} kg</b>: mancano <b>${fmtNum(Math.abs(diff))} kg</b>`;
      if (st.eta && st.eta.weeks > 0) {
        const when = new Date(Date.now() + st.eta.weeks * 7 * 86400000).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
        t += `, ${fmtWeeks(st.eta.weeks)} a questo ritmo (${when})`;
      }
      parts.push(t);
    }
  } else {
    parts.push('puoi impostare un peso obiettivo in Altro → Obiettivi');
  }
  goalEl.innerHTML = parts.join(' • ');
}

function renderWeightChart() {
  const field = mField(measureField);
  const { key, label, unit } = field;
  document.getElementById('measureFieldChips').innerHTML = M_FIELDS
    .filter(f => f.key === 'peso' || S.measurements.some(m => m[f.key] != null))
    .map(f => `<span class="chip ${f.key === key ? 'on' : ''}" onclick="setMeasureField('${f.key}')">${f.label}</span>`).join('');

  const pts = [...S.measurements].filter(m => m[key] != null).sort((a, b) => a.date.localeCompare(b.date)).slice(-60);
  const box = document.getElementById('weightChart');
  const deltaEl = document.getElementById('weightDelta');
  const goal = key === 'peso' && S.settings.goalWeight ? +S.settings.goalWeight : null;
  renderWeightInfo(field);

  if (pts.length < 2) {
    box.innerHTML = '<div class="muted" style="text-align:center; padding:10px;">Servono almeno 2 rilevazioni per vedere il grafico.</div>';
    deltaEl.textContent = pts.length ? `${pts[0][key]}${unit}` : '—';
    deltaEl.className = 'badge';
    return;
  }
  const W = 320, H = 150, P = { l: 34, r: 10, t: 12, b: 22 };
  const avg = key === 'peso' ? movingAverage(pts.map(p => ({ date: p.date, value: +p[key] }))) : null;
  const band = key === 'chetoni' ? [0.5, 3] : null;
  const ws = pts.map(p => p[key]).concat(goal ? [goal] : []).concat(band && Math.max(...pts.map(p => p[key])) >= 0.4 ? [0.5] : []);
  const lo = Math.min(...ws), hi = Math.max(...ws);
  const pad = Math.max((hi - lo) * 0.12, field.step * 3);
  const min = Math.max(0, lo - pad), max = hi + pad;
  const t0 = new Date(pts[0].date).getTime(), t1 = new Date(pts[pts.length - 1].date).getTime();
  const x = d => P.l + ((new Date(d).getTime() - t0) / Math.max(1, t1 - t0)) * (W - P.l - P.r);
  const y = v => P.t + (1 - (v - min) / Math.max(0.1, max - min)) * (H - P.t - P.b);
  const line = pts.map(p => `${x(p.date).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ');
  const dec = field.step < 1 ? 1 : 0;
  const grid = [min, (min + max) / 2, max].map(v => `
    <line class="ch-grid" x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" />
    <text class="ch-txt" x="${P.l - 5}" y="${y(v) + 3}" text-anchor="end">${dec ? r1(v) : Math.round(v)}</text>`).join('');
  const goalSvg = goal ? `<line class="ch-goal" x1="${P.l}" x2="${W - P.r}" y1="${y(goal)}" y2="${y(goal)}" /><text class="ch-goal-txt" x="${W - P.r}" y="${y(goal) - 4}" text-anchor="end">obiettivo</text>` : '';
  let bandSvg = '';
  if (band) {
    const top = y(Math.min(band[1], max)), bottom = y(Math.max(band[0], min));
    if (bottom > top) bandSvg = `<rect class="ch-band" x="${P.l}" y="${top}" width="${W - P.l - P.r}" height="${bottom - top}" /><text class="ch-band-txt" x="${W - P.r - 2}" y="${top + 9}" text-anchor="end">chetosi</text>`;
  }
  const avgSvg = avg && pts.length >= 3 ? `<polyline class="ch-avg" points="${avg.map(p => `${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}" />` : '';
  const first = pts[0], last = pts[pts.length - 1];
  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafico ${esc(label)}">
      ${bandSvg}${grid}${goalSvg}
      <polyline class="ch-line ${avgSvg ? 'thin' : ''}" points="${line}" />
      ${avgSvg}
      ${pts.map(p => `<circle class="ch-dot" cx="${x(p.date)}" cy="${y(p[key])}" r="2.8" />`).join('')}
      <text class="ch-txt" x="${P.l}" y="${H - 6}">${esc(fmtDate(first.date, { day: 'numeric', month: 'short' }))}</text>
      <text class="ch-txt" x="${W - P.r}" y="${H - 6}" text-anchor="end">${esc(fmtDate(last.date, { day: 'numeric', month: 'short' }))}</text>
    </svg>
    ${avgSvg ? '<div class="ch-legend"><span><i class="l-pts"></i>pesate</span><span><i class="l-avg"></i>media 7 giorni</span></div>' : ''}`;
  if (M_BLOOD.includes(key)) {
    deltaEl.textContent = `ultimo ${last[key]}${unit}`;
    const z = key === 'chetoni' ? ketoneZone(last[key]) : null;
    deltaEl.className = 'badge ' + (z ? z.cls : '');
    return;
  }
  const d = r1(last[key] - first[key]);
  deltaEl.textContent = `${d > 0 ? '+' : ''}${d}${unit}`;
  deltaEl.className = 'badge ' + (d < 0 ? 'ok' : d > 0 ? 'bad' : '');
}

function renderMeasurements() {
  const list = sortedMeasurements();
  document.getElementById('measureCount').textContent = list.length;
  const box = document.getElementById('measureHistory');
  renderWeightChart();
  if (!list.length) {
    box.innerHTML = '<div class="muted" style="text-align:center; padding:10px;">Nessuna misura salvata.</div>';
    return;
  }
  box.innerHTML = list.map((m, idx) => {
    // confronta ogni valore con la misura precedente che ha quel valore
    const prevOf = key => { for (let j = idx + 1; j < list.length; j++) if (list[j][key] != null) return list[j][key]; return null; };
    const shown = M_BODY.concat(M_BLOOD).filter(k => m[k] != null);
    return `
      <div class="measure-card">
        <div class="measure-head">
          <strong>${esc(fmtDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' }))} · ${fmtDiff(m.peso, prevOf('peso'), ' kg')}</strong>
          <div class="log-actions">
            <button class="icon-btn" onclick="editMeasurement('${esc(m.id)}')" aria-label="Modifica"></button>
            <button class="icon-btn" onclick="deleteMeasurement('${esc(m.id)}')" aria-label="Elimina"></button>
          </div>
        </div>
        ${shown.length ? `<div class="measure-grid">
          ${shown.map(k => { const f = mField(k); return `<div class="m-box">${f.label}<b>${fmtDiff(m[k], prevOf(k), '', f.better)}</b></div>`; }).join('')}
        </div>` : ''}
      </div>`;
  }).join('');
}
