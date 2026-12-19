// KetoTrack — storico e grafico degli ultimi 14 giorni
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= STORICO =================
let daysLimit = 30;

function allLoggedDates() {
  return [...new Set(S.entries.map(e => e.date))].sort((a, b) => b.localeCompare(a));
}

function renderHistory() {
  const s = S.settings;
  const today = todayStr();

  // media 7 giorni (solo giorni con almeno una voce)
  const last7 = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, -i);
    const t = totalsFor(d);
    if (t.count) last7.push(t);
  }
  const avg = k => last7.length ? last7.reduce((a, t) => a + t[k], 0) / last7.length : null;
  document.getElementById('avgDays').textContent = `${last7.length} ${last7.length === 1 ? 'giorno' : 'giorni'}`;
  document.getElementById('avgKcal').textContent = avg('kcal') == null ? '—' : Math.round(avg('kcal'));
  document.getElementById('avgCarb').textContent = avg('carb') == null ? '—' : r1(avg('carb')) + 'g';
  document.getElementById('avgProt').textContent = avg('prot') == null ? '—' : Math.round(avg('prot')) + 'g';
  document.getElementById('avgFat').textContent = avg('fat') == null ? '—' : Math.round(avg('fat')) + 'g';

  // giorni consecutivi sotto la soglia carboidrati
  let streak = 0;
  let d = totalsFor(today).count ? today : addDays(today, -1);
  while (true) {
    const t = totalsFor(d);
    if (!t.count || t.carb > s.carb) break;
    streak++;
    d = addDays(d, -1);
  }
  document.getElementById('ketoStreak').textContent = streak
    ? `${streak} ${streak === 1 ? 'giorno' : 'giorni'} di fila sotto i ${s.carb}g di carboidrati`
    : '';

  const dates = allLoggedDates();
  document.getElementById('daysCount').textContent = dates.length;
  const box = document.getElementById('daysList');
  if (!dates.length) {
    box.innerHTML = '<div class="muted" style="text-align:center; padding:10px;">Ancora nessun giorno registrato.</div>';
  } else {
    box.innerHTML = dates.slice(0, daysLimit).map(date => {
      const t = totalsFor(date);
      const ok = t.carb <= s.carb && t.kcal <= s.kcal;
      const cls = t.carb > s.carb ? 'bad' : (ok ? 'ok' : '');
      const label = t.carb > s.carb ? 'Carbo +' : (t.kcal > s.kcal ? 'Kcal +' : 'OK');
      const w = dailyOf(date).water || 0;
      return `
        <div class="day-row" onclick="goToDate('${date}')">
          <div>
            <div class="d">${esc(fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</div>
            <div class="v">${Math.round(t.kcal)} kcal • C ${r1(t.carb)}g • P ${Math.round(t.prot)}g • G ${Math.round(t.fat)}g${w ? ` • acqua ${w}` : ''}</div>
          </div>
          <span class="day-right">
            <span class="badge ${cls}">${label}</span>
            ${date !== today ? `<button class="icon-btn" onclick="event.stopPropagation(); copyDayToToday('${date}')" aria-label="Copia su oggi"></button>` : ''}
          </span>
        </div>`;
    }).join('');
  }
  document.getElementById('moreDaysBtn').style.display = dates.length > daysLimit ? '' : 'none';
  renderTrendChart();
  renderWeekSummary();
}

function copyDayToToday(date) {
  const today = todayStr();
  const src = entriesFor(date);
  if (!src.length) return;
  const list = src.map(e => ({ ...e, id: uid(), date: today, createdAt: Date.now() }));
  addEntries(list, `Copiate ${list.length} voci su oggi`);
}

// ---------- grafico ultimi 14 giorni ----------
let trendMetric = 'kcal';
function setTrend(m) {
  trendMetric = m;
  document.querySelectorAll('#trendSeg button').forEach(b => b.classList.toggle('on', b.dataset.trend === m));
  renderTrendChart();
}

function renderTrendChart() {
  const box = document.getElementById('trendChart');
  if (!box) return;
  const s = S.settings;
  const today = todayStr();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const vals = days.map(d => {
    if (trendMetric === 'water') return dailyOf(d).water || 0;
    const t = totalsFor(d);
    return t.count ? t[trendMetric] : null;
  });
  const target = { kcal: s.kcal, carb: s.carb, prot: s.prot, water: s.waterTarget || 8 }[trendMetric];
  const unit = { kcal: ' kcal', carb: 'g', prot: 'g', water: ' bicch.' }[trendMetric];
  const W = 320, H = 150, P = { l: 34, r: 6, t: 12, b: 22 };
  const max = Math.max(target * 1.25, ...vals.filter(v => v != null)) || 1;
  const bw = (W - P.l - P.r) / days.length;
  const y = v => P.t + (1 - v / max) * (H - P.t - P.b);
  const overIsBad = trendMetric === 'kcal' || trendMetric === 'carb';
  const bars = vals.map((v, i) => {
    const x = P.l + i * bw + 2;
    if (v == null || v === 0) return `<rect class="ch-bar empty" x="${x}" y="${H - P.b - 2}" width="${bw - 4}" height="2" rx="1" />`;
    const cls = overIsBad && v > target ? 'over' : '';
    return `<rect class="ch-bar ${cls}" x="${x}" y="${y(v)}" width="${bw - 4}" height="${H - P.b - y(v)}" rx="2" />`;
  }).join('');
  const labels = days.map((d, i) => (i % 2 === 1 || i === 13) ? `<text class="ch-txt" x="${P.l + i * bw + bw / 2}" y="${H - 7}" text-anchor="middle">${+d.slice(8)}</text>` : '').join('');
  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafico ultimi 14 giorni">
      <line class="ch-grid" x1="${P.l}" x2="${W - P.r}" y1="${H - P.b}" y2="${H - P.b}" />
      <line class="ch-target" x1="${P.l}" x2="${W - P.r}" y1="${y(target)}" y2="${y(target)}" />
      <text class="ch-txt" x="${P.l - 4}" y="${y(target) + 3}" text-anchor="end">${Math.round(target)}</text>
      <text class="ch-txt" x="${P.l - 4}" y="${P.t + 3}" text-anchor="end">${Math.round(max)}</text>
      ${bars}${labels}
    </svg>`;
  const filled = vals.filter(v => v != null && v > 0);
  const avg = filled.length ? filled.reduce((a, v) => a + v, 0) / filled.length : null;
  const badge = document.getElementById('trendBadge');
  badge.textContent = avg == null ? 'nessun dato' : `media ${trendMetric === 'kcal' ? Math.round(avg) : r1(avg)}${unit}`;
  badge.className = 'badge' + (avg == null ? '' : (overIsBad ? (avg > target ? ' bad' : ' ok') : (avg >= target * 0.9 ? ' ok' : '')));
}

function goToDate(date) {
  document.getElementById('currentDate').value = date;
  switchTab('diario');
  renderAll();
  window.scrollTo({ top: 0 });
}

function shiftDate(n) {
  document.getElementById('currentDate').value = addDays(curDate(), n);
  renderAll();
}

// ================= RIEPILOGO SETTIMANALE =================
// Settimana da lunedì a domenica
function weekStart(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const wd = (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = lunedì
  return addDays(dateStr, -wd);
}

function avgOf(list) { return list.length ? list.reduce((a, v) => a + v, 0) / list.length : null; }

// Calcoli della settimana (funzione pura rispetto a S, provata nei test)
function weekSummary(start) {
  const s = S.settings;
  const end = addDays(start, 6);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const logged = days.map(d => ({ d, t: totalsFor(d) })).filter(x => x.t.count);
  const measIn = (from, to) => S.measurements.filter(m => m.date >= from && m.date <= to);
  const thisW = measIn(start, end), prevW = measIn(addDays(start, -7), addDays(start, -1));
  const wAvg = list => avgOf(list.filter(m => m.peso != null).map(m => +m.peso));
  const wNow = wAvg(thisW), wPrev = wAvg(prevW);
  const fiberDays = logged.filter(x => x.t.fiberItems);
  return {
    start, end,
    logged: logged.length,
    carbOk: logged.filter(x => x.t.carb <= s.carb).length,
    kcalOk: logged.filter(x => x.t.kcal <= s.kcal).length,
    kcal: avgOf(logged.map(x => x.t.kcal)),
    carb: avgOf(logged.map(x => x.t.carb)),
    prot: avgOf(logged.map(x => x.t.prot)),
    fat: avgOf(logged.map(x => x.t.fat)),
    fiber: avgOf(fiberDays.map(x => x.t.fiber)),
    water: avgOf(days.map(d => dailyOf(d).water || 0).filter(w => w > 0)),
    weight: wNow,
    weightDelta: wNow != null && wPrev != null ? wNow - wPrev : null,
    ketones: avgOf(thisW.filter(m => m.chetoni != null).map(m => +m.chetoni)),
    glucose: avgOf(thisW.filter(m => m.glicemia != null).map(m => +m.glicemia)),
    fasts: fastStats(start, end)
  };
}

let weekOffset = 0;
function shiftWeek(n) { weekOffset = Math.min(0, weekOffset + n); renderWeekSummary(); }

function renderWeekSummary() {
  const box = document.getElementById('weekBody');
  if (!box) return;
  const start = addDays(weekStart(todayStr()), weekOffset * 7);
  const w = weekSummary(start);
  const s = S.settings;
  const short = d => fmtDate(d, { day: 'numeric', month: 'short' });
  document.getElementById('weekLabel').textContent = weekOffset === 0 ? 'questa settimana' : weekOffset === -1 ? 'settimana scorsa' : `${short(w.start)} – ${short(w.end)}`;
  document.getElementById('weekNext').disabled = weekOffset === 0;
  if (!w.logged && w.weight == null) {
    box.innerHTML = `<div class="muted" style="padding:6px 0;">${short(w.start)} – ${short(w.end)}: nessun dato registrato.</div>`;
    return;
  }
  const n = v => (v == null ? '—' : Math.round(v));
  const row = (label, value, cls = '') => `<div class="wk-row"><span>${label}</span><b class="${cls}">${value}</b></div>`;
  const rows = [];
  rows.push(row('Giorni registrati', `${w.logged} su 7`));
  if (w.logged) {
    rows.push(row(`Sotto i ${s.carb}g di carboidrati`, `${w.carbOk} su ${w.logged}`, w.carbOk === w.logged ? 'ok' : 'bad'));
    rows.push(row(`Entro le ${s.kcal} kcal`, `${w.kcalOk} su ${w.logged}`, w.kcalOk === w.logged ? 'ok' : ''));
    rows.push(row('Media al giorno', `${n(w.kcal)} kcal • C ${r1(w.carb)} • P ${n(w.prot)} • G ${n(w.fat)}`));
    if (w.fiber != null) rows.push(row('Fibre in media', `${fmtNum(w.fiber)} g`));
  }
  if (w.water != null) rows.push(row('Acqua in media', `${fmtNum(w.water)} bicchieri su ${s.waterTarget || 8}`));
  if (w.weight != null) {
    const d = w.weightDelta;
    const dTxt = d == null ? '' : Math.abs(d) < 0.05 ? ' (stabile)' : ` (${d > 0 ? '+' : ''}${fmtNum(d)} sulla settimana prima)`;
    rows.push(row('Peso medio', `${fmtNum(w.weight)} kg${dTxt}`, d == null || Math.abs(d) < 0.05 ? '' : d < 0 ? 'ok' : 'bad'));
  }
  if (w.ketones != null) rows.push(row('Chetoni in media', `${fmtNum(w.ketones)} mmol/L`, w.ketones >= 0.5 ? 'ok' : ''));
  if (w.glucose != null) rows.push(row('Glicemia in media', `${Math.round(w.glucose)} mg/dL`));
  if (w.fasts.count) rows.push(row('Digiuni', `${w.fasts.count} • media ${fmtNum(w.fasts.avgHours)}h • ${w.fasts.reached} sopra le ${s.fastTarget || 16}h`));
  box.innerHTML = `<div class="muted mb8">${short(w.start)} – ${short(w.end)}</div>` + rows.join('');
}
