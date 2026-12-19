// KetoTrack — coach automatico e proposte per un pasto
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= COACH AUTOMATICO (tutto sul telefono) =================
// Guarda cosa manca alla giornata e quali pasti restano (in base all'ora),
// poi costruisce un piano dal catalogo per arrivare in pari con i macro. Si ricalcola a ogni modifica.
const PLAN_SHARE = { 'Colazione': 0.25, 'Pranzo': 0.35, 'Spuntino': 0.1, 'Cena': 0.3 };
const PLAN_END_HOUR = { 'Colazione': 11, 'Pranzo': 15.5, 'Spuntino': 19, 'Cena': 24 };
const PLAN_MEALS = ['Colazione', 'Pranzo', 'Spuntino', 'Cena'];
let planRounds = {};
let planRoundsKey = '';

function plannedMeals(date) {
  const today = todayStr();
  if (date < today) return [];
  const logged = new Set(entriesFor(date).map(e => e.meal));
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  return PLAN_MEALS.filter(m => !logged.has(m) && (date > today || h < PLAN_END_HOUR[m]));
}

function planSnackOk(f, hasEggs) {
  const sec = secOf(f);
  if ((hasEggs && sec === 'uova') || f.carb > 10 || f.kcal < 40 || f.hidden) return false;
  if (['frutta_secca', 'dolci', 'frutta', 'uova', 'ricette'].includes(sec)) return f.kcal >= 60 && !/burro|farina|semi|cacao|eritritolo|stevia/i.test(f.name);
  if (sec === 'formaggi') return f.prot >= 15;
  if (sec === 'salumi') return f.prot >= 20;
  if (sec === 'latticini') return f.prot >= 8;
  return false;
}

function planItemsTotals(items) {
  return items.reduce((a, it) => {
    const m = macrosFor(getFood(it.foodId), it.qty);
    a.kcal += m.kcal; a.carb += m.carb; a.prot += m.prot; a.fat += m.fat;
    return a;
  }, { kcal: 0, carb: 0, prot: 0, fat: 0 });
}

function buildPlanMeal(meal, kT, pT, cBudget, ctx) {
  const round = planRounds[meal] || 0;
  const foods = visibleFoods().filter(f => !f.recipe || meal === 'Spuntino');
  const fresh = f => !ctx.usedToday.has(f.id) && !ctx.taken.has(shortName(f.name));
  const pickFirst = (list) => (list.find(fresh) || list[0] || null);
  const items = [];
  const add = (f, q) => { if (f && q > 0) items.push({ foodId: f.id, qty: q }); };
  const kc = (f, q) => macrosFor(f, q).kcal;

  if (meal === 'Spuntino') {
    const cBud = Math.max(cBudget, 1.5);
    const cands = pageOf(rankFoods(foods.filter(f => planSnackOk(f, ctx.eggs)), ctx.usage, f => (f.carb <= 1.5 ? 1.5 : f.carb <= 4 ? 0.5 : 0) + (f.kcal >= 250 ? 0.5 : 0)), round);
    const ordered = cands.filter(fresh).concat(cands.filter(f => !fresh(f)));
    let chosen = null, q = 0;
    for (const f of ordered) {
      const d = f.defQty || 30;
      q = Math.min(d * 1.5, Math.max(d * 0.5, round5(Math.max(80, kT) / f.kcal * 100)));
      if (f.carb > 0 && f.carb * q / 100 > cBud) q = Math.floor(cBud / f.carb * 100 / 5) * 5;
      if (q >= Math.max(10, d * 0.5)) { chosen = f; break; }
    }
    if (!chosen) return null;
    add(chosen, q);
  } else if (meal === 'Colazione') {
    const okB = f => {
      const sec = secOf(f);
      if (ctx.eggs && sec === 'uova') return false;
      if (f.carb > 5 || f.prot < 8) return false;
      if (sec === 'salumi') return f.prot >= 20;
      return ['uova', 'latticini', 'formaggi'].includes(sec) && f.prot >= 9;
    };
    const p = pickFirst(pageOf(rankFoods(foods.filter(okB), ctx.usage, f => (secOf(f) === 'uova' ? 2 : secOf(f) === 'latticini' ? 1.5 : 0)), round));
    if (!p) return null;
    const cap = secOf(p) === 'uova' ? 180 : secOf(p) === 'latticini' ? 250 : 80;
    add(p, Math.min(cap, Math.max(secOf(p) === 'uova' ? 60 : 40, round5(pT / p.prot * 100))));
    let left = kT - planItemsTotals(items).kcal;
    if (left > 110) {
      const extra = pickFirst(pageOf(rankFoods(foods.filter(f => ['frutta_secca', 'salumi', 'frutta'].includes(secOf(f)) && f.carb <= 6 && f.kcal >= 100 && !/burro|farina|semi|lardo|guanciale/i.test(f.name) && f.id !== p.id), ctx.usage), round));
      if (extra) add(extra, Math.min(40, Math.max(10, round5(left / extra.kcal * 100))));
    }
  } else {
    // Pranzo / Cena: proteina + verdura + olio per completare
    const mainOk = f => {
      const sec = secOf(f);
      if (!['carne', 'pesce', 'mare', 'uova', 'salumi'].includes(sec)) return false;
      if (f.prot < 12 || f.carb > 5 || (ctx.eggs && sec === 'uova')) return false;
      if (sec === 'salumi' && f.fat > 25) return false;
      return true;
    };
    const p = pickFirst(pageOf(rankFoods(foods.filter(mainOk), ctx.usage, f => SEC_BONUS_MAIN[secOf(f)] || 0), round));
    if (!p) return null;
    const capP = secOf(p) === 'salumi' ? 100 : 260;
    let pq = Math.min(capP, Math.max(60, round5(Math.max(pT, 20) / p.prot * 100)));
    // se la proteina da sola sfora le calorie del pasto, la riduce
    pq = Math.min(pq, Math.max(60, round5(kT * 0.85 / p.kcal * 100)));
    add(p, pq);
    const vegBudget = cBudget - planItemsTotals(items).carb;
    if (vegBudget >= 0.8) {
      const vegs = pageOf(rankFoods(foods.filter(f => secOf(f) === 'verdura' && f.carb <= 3.5 && f.kcal > 0), ctx.usage, f => VEG_BONUS[f.id] || 0), round);
      const v = pickFirst(vegs);
      if (v) {
        let vq = 150;
        if (v.carb * 1.5 > vegBudget) vq = Math.floor(vegBudget / v.carb * 100 * 0.9 / 5) * 5;
        if (vq >= 50) add(v, Math.min(200, vq));
      }
    }
    const oil = getFood('olio_evo') || foods.find(f => secOf(f) === 'grassi');
    let left = kT - planItemsTotals(items).kcal;
    const og = Math.min(20, Math.round(left / 9));
    if (oil && og >= 4) add(oil, og);
    // se mancano ancora calorie: formaggio, avocado, olive o frutta secca (pochi carboidrati)
    left = kT - planItemsTotals(items).kcal;
    const carbRoom = cBudget - planItemsTotals(items).carb;
    if (left > 90) {
      const fillers = pageOf(rankFoods(foods.filter(f => {
        const sec = secOf(f);
        if (f.id === p.id || f.carb > 4 || f.kcal < 120) return false;
        if (sec === 'formaggi') return f.prot >= 15;
        return ['avocado', 'olive', 'noci', 'mandorle', 'nocciole', 'macadamia', 'pecan'].some(k => normalizeText(f.name).includes(k));
      }), ctx.usage, f => (secOf(f) === 'formaggi' ? 1 : 0)), round);
      let added = 0, room = carbRoom;
      for (const f of fillers.filter(fresh).concat(fillers.filter(x => !fresh(x)))) {
        if (left <= 90 || added >= 2) break;
        let q = Math.min(f.kcal > 500 ? 30 : 100, Math.max(10, round5(left / f.kcal * 100)));
        if (f.carb > 0 && f.carb * q / 100 > Math.max(room, 0)) q = Math.floor(Math.max(room, 0) / f.carb * 100 / 5) * 5;
        if (q >= 10) {
          add(f, q); added++;
          left -= macrosFor(f, q).kcal; room -= macrosFor(f, q).carb;
        }
      }
    }
  }
  items.forEach(it => { const f = getFood(it.foodId); ctx.taken.add(shortName(f.name)); if (secOf(f) === 'uova') ctx.eggs = true; });
  return { meal, items, target: Math.round(kT), totals: planItemsTotals(items) };
}

function buildDayPlan(date) {
  const key = date + '|' + entriesFor(date).length;
  if (planRoundsKey.split('|')[0] !== date) planRounds = {};
  planRoundsKey = key;
  const s = S.settings;
  const tot = totalsFor(date);
  const rem = { kcal: s.kcal - tot.kcal, carb: s.carb - tot.carb, prot: s.prot - tot.prot, fat: s.fat - tot.fat };
  let meals = plannedMeals(date);
  const res = { date, tot, rem, meals: [], past: date < todayStr() };
  if (res.past) return res;
  if (!meals.length && rem.kcal >= 150) meals = ['Spuntino'];
  if (rem.kcal < 80 || !meals.length) return res;
  const shareSum = meals.reduce((a, m) => a + PLAN_SHARE[m], 0);
  const ctx = { usage: usageCounts(), usedToday: tot.usedFoods, taken: new Set(), eggs: tot.hasEggs };
  let carbLeft = Math.max(0, rem.carb);
  let kcalLeft = rem.kcal;
  let protLeft = Math.max(0, rem.prot);
  meals.forEach((m, i) => {
    const restShare = meals.slice(i).reduce((a, x) => a + PLAN_SHARE[x], 0);
    const share = PLAN_SHARE[m] / restShare;
    const pm = buildPlanMeal(m, Math.max(80, kcalLeft * share), protLeft * share, carbLeft * share, ctx);
    if (!pm) return;
    res.meals.push(pm);
    kcalLeft -= pm.totals.kcal; carbLeft = Math.max(0, carbLeft - pm.totals.carb); protLeft = Math.max(0, protLeft - pm.totals.prot);
  });
  res.end = res.meals.reduce((a, pm) => ({ kcal: a.kcal + pm.totals.kcal, carb: a.carb + pm.totals.carb, prot: a.prot + pm.totals.prot, fat: a.fat + pm.totals.fat }),
    { kcal: tot.kcal, carb: tot.carb, prot: tot.prot, fat: tot.fat });
  return res;
}

let lastPlan = null;

function renderPlan() {
  const date = curDate();
  const plan = buildDayPlan(date);
  lastPlan = plan;
  const s = S.settings;
  const { rem } = plan;
  const statusEl = document.getElementById('planStatus');
  const mealsEl = document.getElementById('planMeals');
  const footEl = document.getElementById('planFooter');
  if (!statusEl) return plan;

  const remBox = (v, lbl, unit) => `<div><b class="${v < 0 ? 'neg' : ''}">${v < 0 ? '+' + Math.abs(Math.round(v)) : Math.round(v)}${unit}</b><span>${lbl}</span></div>`;
  let html = `<div class="muted mb8">${date === todayStr() ? 'Ancora disponibile oggi' : 'Disponibile per ' + esc(fmtDate(date))} (in rosso quello già superato):</div>
    <div class="plan-rem">${remBox(rem.kcal, 'kcal', '')}${remBox(rem.carb, 'carbo', 'g')}${remBox(rem.prot, 'prot', 'g')}${remBox(rem.fat, 'grassi', 'g')}</div>`;

  const msgs = [];
  if (plan.past) msgs.push(['', 'Il piano automatico lavora su oggi e sui prossimi giorni. Per i giorni passati trovi il riepilogo nello Storico.']);
  else if (rem.carb < -0.5) msgs.push(['warn', `Carboidrati sopra il limite di ${r1(-rem.carb)}g. Per il resto di oggi il piano evita le verdure e usa solo alimenti quasi a zero carboidrati.`]);
  else if (rem.carb <= 3 && !plan.past) msgs.push(['warn', 'Carboidrati quasi finiti: il piano usa alimenti quasi a zero carboidrati e poca verdura a foglia.']);
  if (!plan.past && rem.kcal < -50) msgs.push(['warn', `Calorie sopra l'obiettivo di ${Math.round(-rem.kcal)} kcal. Per oggi conviene chiudere qui: acqua, tè e tisane non contano.`]);
  else if (!plan.past && rem.kcal < 80) msgs.push(['good', 'Giornata praticamente chiusa: obiettivo calorico raggiunto.']);
  const h = new Date().getHours();
  if (!plan.past && date === todayStr() && h >= 17 && rem.prot > s.prot * 0.5 && rem.kcal >= 80) msgs.push(['', `Mancano ancora ${Math.round(rem.prot)}g di proteine: il piano mette al centro carne, pesce o uova.`]);
  html += msgs.map(([c, t]) => `<div class="plan-msg ${c}">${t}</div>`).join('');
  statusEl.innerHTML = html;

  if (!plan.meals.length) {
    mealsEl.innerHTML = plan.past || rem.kcal < 80 ? '' : '<div class="muted">Nessuna proposta possibile con gli alimenti disponibili.</div>';
    footEl.innerHTML = '';
    document.getElementById('planBadge').textContent = plan.past ? 'giorno passato' : (rem.kcal < 80 ? 'giornata chiusa' : 'automatico');
    return plan;
  }
  document.getElementById('planBadge').textContent = `${plan.meals.length} ${plan.meals.length === 1 ? 'pasto' : 'pasti'}`;

  mealsEl.innerHTML = plan.meals.map(pm => `
    <div class="plan-meal">
      <div class="plan-meal-head"><b>${esc(pm.meal)}</b><span>obiettivo ~${pm.target} kcal</span></div>
      <ul>${pm.items.map(it => `<li><b>${it.qty}${secOf(getFood(it.foodId)) === 'bevanda' ? 'ml' : 'g'}</b> ${esc(shortName(getFood(it.foodId).name))}</li>`).join('')}</ul>
      <div class="plan-meal-foot">
        <span class="m">${Math.round(pm.totals.kcal)} kcal • C ${r1(pm.totals.carb)} • P ${r1(pm.totals.prot)} • G ${r1(pm.totals.fat)}</span>
        <span class="btns">
          <button class="btn-secondary btn-small" onclick="rerollPlanMeal('${esc(pm.meal)}')">Cambia</button>
          <button class="btn-small" onclick="addPlanMeal('${esc(pm.meal)}')">Aggiungi</button>
        </span>
      </div>
    </div>`).join('');

  const e = plan.end;
  const cls = (v, t, bad) => bad ? (v > t ? 'over' : 'ok') : (v >= t * 0.9 ? 'ok' : '');
  footEl.innerHTML = `
    <div class="plan-end">Con il piano chiudi a: <b class="${cls(e.kcal, s.kcal + 50, true)}">${Math.round(e.kcal)} kcal</b> • <b class="${cls(e.carb, s.carb, true)}">C ${r1(e.carb)}g</b> • <b class="${cls(e.prot, s.prot)}">P ${Math.round(e.prot)}g</b> • <b>G ${Math.round(e.fat)}g</b></div>
    ${plan.meals.length > 1 ? '<button class="btn-block" onclick="addWholePlan()">Aggiungi tutto il piano</button>' : ''}
    <p class="muted" style="font-size:0.7rem; margin-top:8px;">Il piano si ricalcola da solo a ogni alimento che aggiungi. "Cambia" propone un altro piatto per quel pasto. Puoi sempre modificare le grammature dopo averlo aggiunto.</p>`;
  return plan;
}

function rerollPlanMeal(meal) {
  planRounds[meal] = (planRounds[meal] || 0) + 1;
  renderPlan();
}

function planEntries(pm) {
  const date = curDate();
  return pm.items.map(it => makeEntry(date, pm.meal, getFood(it.foodId), it.qty));
}

function addPlanMeal(meal) {
  const pm = lastPlan && lastPlan.meals.find(x => x.meal === meal);
  if (!pm) return;
  addEntries(planEntries(pm), `${meal} del piano aggiunto`);
}

function addWholePlan() {
  if (!lastPlan || !lastPlan.meals.length) return;
  const list = lastPlan.meals.flatMap(planEntries);
  addEntries(list, `Piano aggiunto (${list.length} voci)`);
}

// riga nel riepilogo del Diario
function renderPlanHint() {
  const el = document.getElementById('planHint');
  if (!el) return;
  const date = curDate();
  if (date < todayStr()) { el.style.display = 'none'; return; }
  const plan = buildDayPlan(date);
  let text;
  if (plan.rem.kcal < -50) text = `obiettivo superato di ${Math.round(-plan.rem.kcal)} kcal: per oggi chiudi qui`;
  else if (plan.rem.kcal < 80) text = 'giornata chiusa, obiettivo raggiunto';
  else if (plan.meals.length) text = 'per chiudere: ' + plan.meals.map(pm => `${pm.meal.toLowerCase()} ~${Math.round(pm.totals.kcal)} kcal`).join(' + ');
  else { el.style.display = 'none'; return; }
  el.innerHTML = `<span><span class="lbl">Coach</span>${esc(text)}</span><span class="go">›</span>`;
  el.style.display = '';
}

// ---------- note del coach: andamento degli ultimi 7 giorni ----------
function renderCoachNotes() {
  const box = document.getElementById('coachNotes');
  if (!box) return;
  const s = S.settings;
  const today = todayStr();
  const days = [];
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i);
    const t = totalsFor(d);
    if (t.count) days.push({ d, t, w: dailyOf(d).water || 0 });
  }
  const notes = [];
  if (days.length < 2) {
    notes.push(['info', 'Servono almeno 2 giorni registrati (prima di oggi) per qualche osservazione sull’andamento.']);
  } else {
    const n = days.length;
    const avg = k => days.reduce((a, x) => a + x.t[k], 0) / n;
    const carbOver = days.filter(x => x.t.carb > s.carb).length;
    const aP = avg('prot'), aK = avg('kcal');
    if (carbOver === 0) notes.push(['ok', `Carboidrati sempre sotto i ${s.carb}g negli ultimi ${n} giorni registrati.`]);
    else notes.push(['warn', `${carbOver} ${carbOver === 1 ? 'giorno' : 'giorni'} su ${n} sopra i ${s.carb}g di carboidrati. Controlla nello Storico quali alimenti li hanno fatti salire.`]);
    if (aP < s.prot * 0.85) notes.push(['warn', `Proteine in media ${Math.round(aP)}g al giorno, sotto l'obiettivo di ${s.prot}g. Il piano di oggi ne tiene conto.`]);
    else notes.push(['ok', `Proteine in media ${Math.round(aP)}g al giorno: in linea con l'obiettivo.`]);
    if (aK > s.kcal * 1.08) notes.push(['warn', `Calorie in media ${Math.round(aK)} al giorno, sopra l'obiettivo di ${s.kcal}.`]);
    else if (aK < s.kcal * 0.75) notes.push(['info', `Calorie in media ${Math.round(aK)} al giorno, parecchio sotto l'obiettivo di ${s.kcal}. Stare molto sotto per tanti giorni di fila non è lo scopo: se capita spesso, parlane con chi ti segue.`]);
    else if (aK < s.kcal * 0.9) notes.push(['info', `Calorie in media ${Math.round(aK)} al giorno, un po' sotto l'obiettivo di ${s.kcal}.`]);
    else notes.push(['ok', `Calorie in media ${Math.round(aK)} al giorno: vicine all'obiettivo.`]);
    const wDays = days.filter(x => x.w > 0);
    if (wDays.length) {
      const aW = wDays.reduce((a, x) => a + x.w, 0) / wDays.length;
      const tW = s.waterTarget || 8;
      if (aW < tW * 0.75) notes.push(['info', `Acqua in media ${r1(aW)} bicchieri su ${tW}.`]);
    }
  }
  const adv = targetAdvice();
  if (adv) notes.unshift([adv.kind, adv.text, adv.newKcal ? `<button class="btn-small" onclick="applyTargetAdvice(${adv.newKcal})">Porta a ${adv.newKcal} kcal</button>` : '']);
  box.innerHTML = notes.map(([c, t, extra]) => `<div class="note-row"><i class="${c === 'ok' ? '' : c}"></i><span>${t}${extra ? `<span class="note-act">${extra}</span>` : ''}</span></div>`).join('');
}

// ---------- adattare gli obiettivi all'andamento del peso ----------
// Guarda le ultime 3 settimane. Propone un cambio solo se:
// - ci sono almeno 4 pesate distribuite su almeno 14 giorni e almeno 10 giorni di diario registrati;
// - le calorie registrate sono state in media vicine all'obiettivo (tra −15% e +5%): se si sfora, il problema
//   non è l'obiettivo; se si mangia già molto meno, abbassarlo non cambia niente;
// - l'ultimo cambio di obiettivo ha almeno 14 giorni.
// Peso fermo (meno di 0,1 kg a settimana in calo) e obiettivo non raggiunto → −100 kcal (mai sotto KCAL_FLOOR).
// Calo troppo veloce (oltre l'1% del peso a settimana) → +100 kcal.
const KCAL_FLOOR = 1200;
const ADVICE_WINDOW = 21;

function targetAdvice(now = new Date()) {
  const s = S.settings;
  const today = localDateStr(now);
  const from = addDays(today, -ADVICE_WINDOW);
  const pts = weightPoints().filter(p => p.date > from && p.date <= today);
  if (pts.length < 4 || dayNum(pts[pts.length - 1].date) - dayNum(pts[0].date) < 14) return null;
  const changed = S.kv && S.kv.targetChangedAt;
  if (changed && dayNum(today) - dayNum(changed) < 14) return null;
  const days = [];
  for (let i = 1; i <= ADVICE_WINDOW; i++) { const t = totalsFor(addDays(today, -i)); if (t.count) days.push(t); }
  if (days.length < 10) return null;
  const avgK = days.reduce((a, t) => a + t.kcal, 0) / days.length;
  const rate = weightRate(pts, ADVICE_WINDOW);
  if (rate == null) return null;
  const current = movingAverage(pts)[pts.length - 1].value;
  const goal = s.goalWeight ? +s.goalWeight : null;
  const weeks = Math.round(ADVICE_WINDOW / 7);
  if (rate < -(current * 0.01)) {
    return { kind: 'warn', newKcal: s.kcal + 100, text: `Peso in calo di ${fmtNum(-rate, 2)} kg a settimana: più dell'1% del peso. Un calo così veloce fa perdere anche muscolo; puoi alzare un po' le calorie.` };
  }
  if (avgK > s.kcal * 1.05 || avgK < s.kcal * 0.85) return null;
  if (rate > -0.1 && (!goal || current > goal + 0.5)) {
    const base = `Peso fermo da circa ${weeks} settimane (${rate > 0 ? '+' : ''}${fmtNum(rate, 2)} kg/sett.) pur restando in media a ${Math.round(avgK)} kcal.`;
    if (s.kcal - 100 < KCAL_FLOOR) return { kind: 'info', text: `${base} L'obiettivo è già basso (${s.kcal} kcal): invece di scendere ancora, parlane con chi ti segue.` };
    return { kind: 'info', newKcal: s.kcal - 100, text: `${base} Puoi abbassare l'obiettivo di 100 kcal (togliendo 11 g di grassi). Le oscillazioni di acqua sono normali: se preferisci aspettare, ignora questo consiglio.` };
  }
  return null;
}

async function applyTargetAdvice(newKcal) {
  const before = S.settings;
  const prevChange = S.kv.targetChangedAt || null;
  const delta = newKcal - before.kcal;
  S.kv.targetChangedAt = todayStr();
  await kvSet('targetChangedAt', S.kv.targetChangedAt);
  await applySettings({ ...before, kcal: newKcal, fat: Math.max(30, Math.round(before.fat + delta / 9)) });
  renderCoachNotes();
  showToast(`Obiettivo: ${newKcal} kcal`, 'Annulla', async () => {
    S.kv.targetChangedAt = prevChange;
    await kvSet('targetChangedAt', prevChange);
    await applySettings(before);
    renderCoachNotes();
  });
}

// ================= COACH =================
// Proposte costruite dal catalogo: una fonte proteica + verdura + (se serve) olio,
// con le grammature calcolate sui macro che restano. Prima gli alimenti che lei usa di più.
const COACH_PREF = {
  tutto: ['carne', 'pesce', 'mare', 'salumi', 'uova', 'formaggi'],
  carne: ['carne', 'salumi'],
  pesce: ['pesce', 'mare'],
  affettati_formaggi: ['salumi', 'formaggi'],
  leggero: ['carne', 'pesce', 'mare', 'salumi', 'uova']
};
let coachRound = 0;

function usageCounts(days = 90) {
  const since = addDays(todayStr(), -days);
  const m = new Map();
  S.entries.forEach(e => { if (e.date >= since && e.foodId) m.set(e.foodId, (m.get(e.foodId) || 0) + 1); });
  return m;
}

// punteggio: quanto lei lo usa + quanto è adatto al ruolo + un po' di varietà (diversa ogni giorno)
const SEC_BONUS_MAIN = { carne: 3, pesce: 3, mare: 2, uova: 2, salumi: 0.5, formaggi: 0 };
const VEG_BONUS = { k_zucchine: 2, k_spinaci: 2, k_lattuga: 1.5, iceberg: 1.5, rucola: 1.5, k_broccoli: 1.5, k_cavolfiore: 1.5, k_fagiolini: 1.5, k_melanzane: 1, k_asparagi: 1, valeriana: 1, k_pomodori: 1, k_finocchi: 1 };
function dailySeed(str) {
  let h = 0;
  for (const c of todayStr() + str) h = (h * 31 + c.charCodeAt(0)) % 100003;
  return h / 100003;
}
function rankFoods(list, usage, bonus) {
  return list
    .map(f => ({ f, score: Math.min(usage.get(f.id) || 0, 10) * 0.6 + (bonus ? bonus(f) : 0) + dailySeed(f.id) * 1.2 }))
    .sort((a, b) => b.score - a.score)
    .map(x => x.f);
}
// "Altre proposte": scorre la classifica a blocchi di 4
function pageOf(list, round, size = 4) {
  if (list.length <= size) return list;
  const start = (round * size) % list.length;
  return list.slice(start).concat(list.slice(0, start));
}

const round5 = v => Math.max(5, Math.round(v / 5) * 5);

function generateCoachOptions(more) {
  coachRound = more ? coachRound + 1 : 0;
  const date = curDate();
  const tot = totalsFor(date);
  const s = S.settings;
  const targetMeal = document.getElementById('coachMealTarget').value;
  const pref = document.getElementById('coachPreference').value;
  const usage = usageCounts();
  const remKcal = Math.max(120, s.kcal - tot.kcal);
  const remProt = Math.max(10, s.prot - tot.prot);
  const remCarb = Math.max(0, s.carb - tot.carb);
  const foods = visibleFoods().filter(f => !f.recipe || targetMeal === 'Spuntino');
  const okEggs = f => !(tot.hasEggs && secOf(f) === 'uova');
  let options = [];

  if (targetMeal === 'Spuntino') {
    const target = Math.min(220, Math.max(90, remKcal * 0.35));
    const snackOk = f => {
      const sec = secOf(f);
      if (!okEggs(f) || f.carb > 10 || f.kcal < 40) return false;
      if (['frutta_secca', 'dolci', 'frutta', 'uova', 'ricette'].includes(sec)) return f.kcal >= 60 && !/burro|farina|semi|cacao|eritritolo|stevia/i.test(f.name);
      if (sec === 'formaggi') return f.prot >= 15;          // formaggi "da morso", non spalmabili
      if (sec === 'salumi') return f.prot >= 20;            // bresaola, crudo, speck… non lardo o guanciale
      if (sec === 'latticini') return f.prot >= 8;          // yogurt greco, skyr
      return false;
    };
    const cands = pageOf(rankFoods(foods.filter(snackOk), usage), coachRound);
    options = cands.slice(0, 6).map(f => {
      const d = f.defQty || 30;
      const qty = Math.min(d * 2, Math.max(d * 0.5, round5(target / f.kcal * 100)));
      return { title: shortName(f.name), items: [{ foodId: f.id, qty }] };
    });
  } else {
    const share = targetMeal === 'Pranzo' && totalsFor(date).count < 6 ? 0.55 : 1;
    const mealKcal = Math.max(180, remKcal * share);
    const mealProt = Math.min(42, Math.max(18, remProt * share));
    const secs = COACH_PREF[pref] || COACH_PREF.tutto;
    const mainOk = f => {
      const sec = secOf(f);
      if (!secs.includes(sec) || f.prot < 12 || f.carb > 5 || !okEggs(f)) return false;
      if (pref === 'leggero' && f.fat > 9) return false;
      if (sec === 'salumi' && f.fat > 25) return false;     // niente lardo/guanciale come piatto
      if (sec === 'formaggi' && pref !== 'affettati_formaggi') return false;
      return true;
    };
    let proteins = rankFoods(foods.filter(mainOk), usage, f => SEC_BONUS_MAIN[secOf(f)] || 0);
    // proteine non ancora mangiate oggi prima delle altre
    proteins.sort((a, b) => (tot.usedFoods.has(a.id) ? 1 : 0) - (tot.usedFoods.has(b.id) ? 1 : 0));
    proteins = pageOf(proteins, coachRound);
    const vegs = pageOf(rankFoods(foods.filter(f => secOf(f) === 'verdura' && f.carb <= 3.5 && f.kcal > 0), usage, f => VEG_BONUS[f.id] || 0), coachRound);
    const oil = getFood('olio_evo') || foods.find(f => secOf(f) === 'grassi');
    const usedProt = new Set();
    for (const p of proteins) {
      if (options.length >= 6) break;
      if (usedProt.has(shortName(p.name))) continue;
      usedProt.add(shortName(p.name));
      const cap = ['salumi', 'formaggi'].includes(secOf(p)) ? 120 : 280;
      const pq = Math.min(cap, Math.max(40, round5(mealProt / p.prot * 100)));
      const v = vegs.length ? vegs[options.length % vegs.length] : null;
      const items = [{ foodId: p.id, qty: pq }];
      if (v) items.push({ foodId: v.id, qty: 150 });
      let k = items.reduce((a, it) => a + macrosFor(getFood(it.foodId), it.qty).kcal, 0);
      let c = items.reduce((a, it) => a + macrosFor(getFood(it.foodId), it.qty).carb, 0);
      if (v && c > remCarb) { items[1].qty = 80; }
      if (oil && pref !== 'leggero') {
        const og = Math.min(15, Math.round((mealKcal - k) / 9));
        if (og >= 4) items.push({ foodId: oil.id, qty: og });
      }
      options.push({ title: `${shortName(p.name)}${v ? ' con ' + shortName(v.name).toLowerCase() : ''}`, items });
    }
  }

  const remCarbAll = s.carb - tot.carb;
  options = options.map(opt => {
    let k = 0, p = 0, g = 0, c = 0;
    const lines = opt.items.map(it => {
      const f = getFood(it.foodId);
      const m = macrosFor(f, it.qty);
      k += m.kcal; p += m.prot; g += m.fat; c += m.carb;
      return `<li><b>${it.qty}g</b> ${esc(shortName(f.name))}</li>`;
    });
    return { ...opt, lines, k, p, g, c, over: k > remKcal + 60 || c > remCarbAll };
  }).sort((a, b) => (a.over ? 1 : 0) - (b.over ? 1 : 0)).slice(0, 4);

  const box = document.getElementById('coachResults');
  if (!options.length) {
    box.innerHTML = '<div class="card muted">Nessuna proposta con questi filtri. Prova "Tutte le opzioni".</div>';
    return;
  }
  box.innerHTML = options.map((o, idx) => {
    const payload = encodeURIComponent(JSON.stringify({ meal: targetMeal, items: o.items }));
    return `
      <div class="coach-option" style="${o.over ? 'border-left-color:var(--carb);' : ''}">
        <h4>${idx + 1}. ${esc(o.title)}</h4>
        <ul>${o.lines.join('')}</ul>
        <div class="coach-meta">
          <span>~${Math.round(o.k)} kcal • C ${r1(o.c)}g • P ${r1(o.p)}g • G ${r1(o.g)}g${o.over ? ' • <span style="color:var(--carb);">sfora</span>' : ''}</span>
          <button class="btn-small" onclick="applyCoachOption('${payload}')">+ ${esc(targetMeal)}</button>
        </div>
      </div>`;
  }).join('') + '<button class="btn-secondary btn-block" onclick="generateCoachOptions(true)">Altre proposte</button>';
}

function applyCoachOption(encoded) {
  const data = JSON.parse(decodeURIComponent(encoded));
  const date = curDate();
  const list = data.items.map(it => {
    const f = getFood(it.foodId);
    return f ? makeEntry(date, data.meal, f, it.qty) : null;
  }).filter(Boolean);
  addEntries(list, `Aggiunto a ${data.meal}`);
  switchTab('diario');
}
