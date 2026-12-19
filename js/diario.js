// KetoTrack — diario: voci, pasti salvati, acqua, riepilogo
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= DIARIO =================
async function addEntries(list, msg) {
  S.entries.push(...list);
  await dbPutMany('entries', list);
  const fast = await endFastOnFood(list);
  renderAll();
  const ids = list.map(e => e.id);
  if (fast) msg += ` · digiuno chiuso: ${fmtDuration(fast.done.end - fast.done.start)}`;
  showToast(msg, 'Annulla', async () => {
    S.entries = S.entries.filter(e => !ids.includes(e.id));
    await idbWrite('entries', s => ids.forEach(id => s.delete(id))).catch(onDbError);
    if (fast) await fast.undo();
    renderAll();
  });
}

const COMBOS = {
  colazione_uova: [['Colazione', 'uova', 120]],
  pranzo_affettati_mozz: [['Pranzo', 'cotto_nat', 50], ['Pranzo', 'crudo', 18], ['Pranzo', 'mozz_sl', 80], ['Pranzo', 'rucola', 60]],
  cena_pollo_mozz_iceberg: [['Cena', 'polletto', 97], ['Cena', 'mozz_sl', 20], ['Cena', 'iceberg', 73], ['Cena', 'olio_evo', 10]],
  vino_1: [['Bevande / Extra', 'vino', 110]],
  vodka_zero: [['Bevande / Extra', 'vodka_tonica', 200]]
};

const COMBO_NAMES = {
  colazione_uova: 'Colazione 2 uova',
  pranzo_affettati_mozz: 'Pranzo affettati + mozzarella',
  cena_pollo_mozz_iceberg: 'Cena pollo + mozzarella',
  vino_1: '1 calice di vino',
  vodka_zero: 'Vodka tonica zero'
};

function itemSnapshot(food, qty) {
  return { foodId: food.id, qty, name: shortName(food.name), cat: food.cat, ...macrosFor(food, qty) };
}

function seedMealsFromCombos() {
  return Object.entries(COMBOS).map(([key, rows], i) => {
    const items = rows.map(([, id, qty]) => { const f = getFood(id); return f ? itemSnapshot(f, qty) : null; }).filter(Boolean);
    return items.length ? { id: 'meal_' + key, name: COMBO_NAMES[key] || key, meal: rows[0][0], items, createdAt: i } : null;
  }).filter(Boolean);
}

// ================= PASTI SALVATI =================
function mealTotals(items) {
  return items.reduce((a, it) => {
    const f = getFood(it.foodId);
    const m = f ? macrosFor(f, it.qty) : it;
    a.kcal += m.kcal || 0; a.carb += m.carb || 0; a.prot += m.prot || 0; a.fat += m.fat || 0;
    return a;
  }, { kcal: 0, carb: 0, prot: 0, fat: 0 });
}

function entryFromItem(date, meal, it) {
  const f = getFood(it.foodId);
  if (f) return makeEntry(date, meal, f, it.qty);
  // alimento non più disponibile: usa i valori salvati
  return { id: uid(), date, meal, foodId: it.foodId, name: it.name, cat: it.cat, qty: it.qty, kcal: it.kcal, carb: it.carb, prot: it.prot, fat: it.fat, createdAt: Date.now() };
}

function applySavedMeal(id) {
  const m = S.meals.find(x => x.id === id);
  if (!m) return;
  const date = curDate();
  const list = m.items.map(it => entryFromItem(date, m.meal, it));
  addEntries(list, `${m.name} → ${m.meal}`);
}

function renderSavedMeals() {
  const meals = [...S.meals].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const chips = document.getElementById('savedMealChips');
  chips.innerHTML = meals.length
    ? meals.map(m => `<span class="chip" onclick="applySavedMeal('${esc(m.id)}')">${esc(m.name)} <span class="kc">${Math.round(mealTotals(m.items).kcal)}</span></span>`).join('')
    : '<span class="muted" style="font-size:0.74rem;">Nessun pasto salvato. Tocca "Salva" accanto a un pasto del diario.</span>';

  document.getElementById('mealsCount').textContent = meals.length;
  document.getElementById('mealsList').innerHTML = meals.map(m => {
    const t = mealTotals(m.items);
    return `
      <div class="list-row">
        <div>${esc(m.name)}<small>${esc(m.meal)} • ${m.items.length} ${m.items.length === 1 ? 'voce' : 'voci'} • ${Math.round(t.kcal)} kcal • C ${r1(t.carb)}g</small></div>
        <div class="log-actions"><button class="icon-btn" onclick="openMealModal('${esc(m.id)}')" aria-label="Modifica"></button></div>
      </div>`;
  }).join('') || '<div class="muted">Ancora nessun pasto salvato.</div>';
}

let mealDraft = null;

function saveMealFromDiary(meal) {
  const items = entriesFor(curDate()).filter(e => e.meal === meal).map(e => {
    const f = getFood(e.foodId);
    return f ? itemSnapshot(f, e.qty) : { foodId: e.foodId, qty: e.qty, name: e.name, cat: e.cat, kcal: e.kcal, carb: e.carb, prot: e.prot, fat: e.fat };
  });
  if (!items.length) return;
  mealDraft = { id: null, name: `${meal} del ${fmtDate(curDate(), { day: 'numeric', month: 'short' })}`, meal, items };
  renderMealModal();
}

function openMealModal(id) {
  const m = S.meals.find(x => x.id === id);
  if (!m) return;
  mealDraft = JSON.parse(JSON.stringify(m));
  renderMealModal();
}

function renderMealModal() {
  const d = mealDraft;
  document.getElementById('mealModalTitle').textContent = d.id ? 'Modifica pasto' : 'Salva pasto';
  document.getElementById('mmId').value = d.id || '';
  document.getElementById('mmName').value = d.name;
  document.getElementById('mmMeal').value = d.meal;
  document.getElementById('mmDelete').style.visibility = d.id ? 'visible' : 'hidden';
  renderMealItems();
  openModal('mealModal');
}

function renderMealItems() {
  const d = mealDraft;
  document.getElementById('mmItems').innerHTML = d.items.map((it, i) => `
    <div class="mm-item">
      <div class="nm">${esc(it.name)}<small>${Math.round((getFood(it.foodId) ? macrosFor(getFood(it.foodId), it.qty) : it).kcal)} kcal</small></div>
      <input type="number" inputmode="decimal" value="${esc(it.qty)}" onchange="mealDraft.items[${i}].qty = parseFloat(this.value) || 0; renderMealItems();" />
      <button class="x" onclick="mealDraft.items.splice(${i}, 1); renderMealItems();" aria-label="Togli">✕</button>
    </div>`).join('') || '<div class="muted">Nessuna voce.</div>';
  const t = mealTotals(d.items);
  document.getElementById('mmTotal').textContent = `Totale: ${Math.round(t.kcal)} kcal • C ${r1(t.carb)}g • P ${r1(t.prot)}g • G ${r1(t.fat)}g`;
}

async function saveMealModal() {
  const d = mealDraft;
  const name = document.getElementById('mmName').value.trim();
  if (!name) { showToast('Dai un nome al pasto.'); return; }
  const items = d.items.filter(it => it.qty > 0).map(it => { const f = getFood(it.foodId); return f ? itemSnapshot(f, it.qty) : it; });
  if (!items.length) { showToast('Il pasto è vuoto.'); return; }
  const meal = { id: d.id || 'meal_' + uid(), name, meal: document.getElementById('mmMeal').value, items, createdAt: d.createdAt || Date.now() };
  S.meals = S.meals.filter(m => m.id !== meal.id).concat(meal);
  await dbPut('meals', meal);
  closeModal('mealModal');
  renderSavedMeals();
  showToast(d.id ? 'Pasto aggiornato' : `"${name}" salvato tra i tuoi pasti`);
}

async function deleteSavedMeal() {
  const id = document.getElementById('mmId').value;
  const m = S.meals.find(x => x.id === id);
  if (!m) return;
  S.meals = S.meals.filter(x => x.id !== id);
  await dbDel('meals', id);
  closeModal('mealModal');
  renderSavedMeals();
  showToast(`"${m.name}" eliminato`, 'Annulla', async () => {
    S.meals.push(m);
    await dbPut('meals', m);
    renderSavedMeals();
  });
}

function copyMealFromYesterday(meal) {
  const date = curDate();
  const prev = entriesFor(addDays(date, -1)).filter(e => e.meal === meal);
  if (!prev.length) return;
  const list = prev.map(e => ({ ...e, id: uid(), date, createdAt: Date.now() }));
  addEntries(list, `${meal} copiato dal giorno prima`);
}

function renderCopyMealRow() {
  const date = curDate();
  const prev = entriesFor(addDays(date, -1));
  const meals = MEALS.filter(m => prev.some(e => e.meal === m));
  const box = document.getElementById('copyMealRow');
  box.innerHTML = meals.length
    ? `<div class="sub-title" style="margin-top:10px;">Copia dal giorno prima</div><div class="chips">${meals.map(m => {
        const k = prev.filter(e => e.meal === m).reduce((a, e) => a + (e.kcal || 0), 0);
        return `<span class="chip" onclick="copyMealFromYesterday('${esc(m)}')">${esc(m)} <span class="kc">${Math.round(k)}</span></span>`;
      }).join('')}</div>`
    : '';
}

// ================= ACQUA ED ELETTROLITI =================
const ELECTROLYTES = [['sale', 'Sale / brodo'], ['magnesio', 'Magnesio'], ['potassio', 'Potassio']];

function dailyOf(date) { return S.daily[date] || { date, water: 0, elec: {} }; }

async function saveDaily(d) {
  S.daily[d.date] = d;
  await dbPut('daily', d);
}

async function changeWater(delta) {
  const d = { ...dailyOf(curDate()) };
  d.water = Math.max(0, Math.min(30, (d.water || 0) + delta));
  await saveDaily(d);
  renderWater();
}

async function toggleElectrolyte(key) {
  const d = { ...dailyOf(curDate()) };
  d.elec = { ...(d.elec || {}), [key]: !(d.elec && d.elec[key]) };
  await saveDaily(d);
  renderWater();
}

function renderWater() {
  const d = dailyOf(curDate());
  const target = S.settings.waterTarget || 8;
  const n = d.water || 0;
  document.getElementById('waterText').textContent = `${n}/${target}`;
  const shown = Math.max(target, n);
  document.getElementById('waterGlasses').innerHTML = Array.from({ length: shown }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') +
    `<span style="font-family:var(--mono); font-size:0.66rem; color:var(--muted); margin-left:4px; align-self:center;">${(n * 0.25).toLocaleString('it-IT')} l</span>`;
  document.getElementById('elecRow').innerHTML = '<span class="lbl">Elettroliti</span>' +
    ELECTROLYTES.map(([k, l]) => `<span class="chip ${d.elec && d.elec[k] ? 'on' : ''}" onclick="toggleElectrolyte('${k}')">${d.elec && d.elec[k] ? '✓ ' : ''}${l}</span>`).join('');
}

function copyPreviousDay() {
  const date = curDate();
  const prev = entriesFor(addDays(date, -1));
  if (!prev.length) { showToast('Il giorno prima non ha voci.'); return; }
  const list = prev.map(e => ({ ...e, id: uid(), date, createdAt: Date.now() }));
  addEntries(list, `Copiate ${list.length} voci dal giorno prima`);
}

async function deleteLog(id) {
  const item = S.entries.find(e => e.id === id);
  if (!item) return;
  S.entries = S.entries.filter(e => e.id !== id);
  await dbDel('entries', id);
  renderAll();
  showToast(`${item.name} eliminato`, 'Annulla', async () => {
    S.entries.push(item);
    await dbPut('entries', item);
    renderAll();
  });
}

let editBaseRatio = null;
function openEditLog(id) {
  const item = S.entries.find(e => e.id === id);
  if (!item) return;
  document.getElementById('editLogId').value = item.id;
  document.getElementById('editLogName').value = item.name;
  document.getElementById('editLogMeal').value = item.meal;
  document.getElementById('editLogQty').value = item.qty;
  document.getElementById('editLogKcal').value = item.kcal;
  document.getElementById('editLogCarb').value = item.carb;
  document.getElementById('editLogProt').value = item.prot;
  document.getElementById('editLogFat').value = item.fat;
  document.getElementById('editLogFiber').value = item.fiber != null ? item.fiber : '';
  const food = getFood(item.foodId);
  if (food) editBaseRatio = { kcal: food.kcal / 100, carb: food.carb / 100, prot: food.prot / 100, fat: food.fat / 100, fiber: food.fiber != null ? food.fiber / 100 : null };
  else if (item.qty > 0) editBaseRatio = { kcal: item.kcal / item.qty, carb: item.carb / item.qty, prot: item.prot / item.qty, fat: item.fat / item.qty, fiber: item.fiber != null ? item.fiber / item.qty : null };
  else editBaseRatio = null;
  openModal('editModal');
}

function recalcEditModal() {
  if (!editBaseRatio) return;
  const q = num('editLogQty') || 0;
  document.getElementById('editLogKcal').value = Math.round(editBaseRatio.kcal * q);
  document.getElementById('editLogCarb').value = r1(editBaseRatio.carb * q);
  document.getElementById('editLogProt').value = r1(editBaseRatio.prot * q);
  document.getElementById('editLogFat').value = r1(editBaseRatio.fat * q);
  if (editBaseRatio.fiber != null) document.getElementById('editLogFiber').value = r1(editBaseRatio.fiber * q);
}

async function saveEditedLog() {
  const id = document.getElementById('editLogId').value;
  const idx = S.entries.findIndex(e => e.id === id);
  if (idx === -1) return;
  const before = S.entries[idx];
  const fiber = num('editLogFiber');
  const updated = {
    ...before,
    name: document.getElementById('editLogName').value.trim() || S.entries[idx].name,
    meal: document.getElementById('editLogMeal').value,
    qty: num('editLogQty') || 0,
    kcal: num('editLogKcal') || 0,
    carb: num('editLogCarb') || 0,
    prot: num('editLogProt') || 0,
    fat: num('editLogFat') || 0
  };
  if (fiber != null) updated.fiber = fiber; else delete updated.fiber;
  S.entries[idx] = updated;
  await dbPut('entries', updated);
  closeModal('editModal');
  renderAll();
  showToast(`${updated.name} modificato`, 'Annulla', async () => {
    const i = S.entries.findIndex(e => e.id === id);
    if (i !== -1) S.entries[i] = before;
    await dbPut('entries', before);
    renderAll();
  });
}

// ================= RENDER =================
function renderSummary() {
  const date = curDate();
  const tot = totalsFor(date);
  const s = S.settings;
  const isToday = date === todayStr();

  document.getElementById('headTargets').textContent = `${s.kcal} kcal • ${s.carb}g C`;
  document.getElementById('summaryTitle').textContent = isToday ? 'Bilancio di oggi' : `Bilancio di ${fmtDate(date)}`;
  document.getElementById('logTitle').textContent = isToday ? 'Voci di oggi' : `Voci di ${fmtDate(date)}`;
  document.getElementById('todayLink').innerHTML = isToday ? '' : `Stai guardando un altro giorno · <a href="#" onclick="goToDate(todayStr()); return false;">torna a oggi</a>`;

  document.getElementById('totKcal').textContent = Math.round(tot.kcal);
  document.getElementById('remKcal').textContent = `di ${s.kcal} kcal`;
  const pct = Math.min(100, (tot.kcal / s.kcal) * 100);
  const ring = document.getElementById('kcalRing');
  ring.style.strokeDashoffset = 276.5 - (276.5 * pct) / 100;
  ring.style.stroke = tot.kcal > s.kcal ? 'var(--carb)' : 'var(--ok)';

  document.getElementById('lblCarb').textContent = `Carboidrati (max ${s.carb}g)`;
  document.getElementById('lblProt').textContent = `Proteine (${s.prot}g)`;
  document.getElementById('lblFat').textContent = `Grassi (${s.fat}g)`;
  document.getElementById('totCarb').textContent = `${r1(tot.carb)}g`;
  document.getElementById('totProt').textContent = `${r1(tot.prot)}g`;
  document.getElementById('totFat').textContent = `${r1(tot.fat)}g`;
  const missingFiber = tot.count - tot.fiberItems;
  document.getElementById('fiberLine').innerHTML = tot.fiberItems
    ? `Fibre <b>${r1(tot.fiber)}g</b> <span>(non contano nei carboidrati${missingFiber ? ` · ${missingFiber} ${missingFiber === 1 ? 'voce' : 'voci'} senza dato` : ''})</span>`
    : '';

  const bar = (id, val, target, over, normal) => {
    const el = document.getElementById(id);
    el.style.width = `${Math.min(100, (val / target) * 100)}%`;
    el.style.background = val > target * 1.1 && over ? over : normal;
  };
  bar('barCarb', tot.carb, s.carb, 'var(--carb)', 'var(--gold)');
  if (tot.carb > s.carb) document.getElementById('barCarb').style.background = 'var(--carb)';
  bar('barProt', tot.prot, s.prot, null, 'var(--blue)');
  bar('barFat', tot.fat, s.fat, null, 'var(--pink)');

  const remK = Math.round(s.kcal - tot.kcal);
  const remC = r1(s.carb - tot.carb);
  const remP = Math.round(s.prot - tot.prot);
  document.getElementById('marginText').textContent =
    `${remK >= 0 ? remK : 0} kcal • ${remC >= 0 ? remC : 0}g C • ${remP >= 0 ? remP : 0}g P`;
  document.getElementById('eggAlert').textContent = tot.hasEggs ? 'Uova già mangiate oggi' : '';

  const badge = document.getElementById('statusBadge');
  if (tot.carb > s.carb) { badge.textContent = 'Carbo superati'; badge.className = 'badge bad'; }
  else if (tot.kcal > s.kcal) { badge.textContent = 'Kcal superate'; badge.className = 'badge bad'; }
  else { badge.textContent = 'Cheto OK'; badge.className = 'badge ok'; }
}

function renderLog() {
  const list = entriesFor(curDate());
  const box = document.getElementById('logList');
  if (!list.length) {
    box.innerHTML = '<div class="muted" style="text-align:center; padding:12px;">Nessun alimento registrato per questo giorno.</div>';
    return;
  }
  box.innerHTML = MEALS.map(meal => {
    const items = list.filter(e => e.meal === meal);
    if (!items.length) return '';
    const k = items.reduce((a, e) => a + (e.kcal || 0), 0);
    const c = items.reduce((a, e) => a + (e.carb || 0), 0);
    return `
      <div class="meal-group">
        <div class="meal-head"><span>${esc(meal)}</span><span class="mh-right"><button class="mh-save" onclick="saveMealFromDiary('${esc(meal)}')">Salva</button><span>${Math.round(k)} kcal • C ${r1(c)}g</span></span></div>
        ${items.map(e => `
          <div class="log-item">
            <div class="log-info">
              <strong>${esc(e.name)} <span>${esc(e.qty)}g</span></strong>
              <span><b>${esc(e.kcal)} kcal</b> • C ${esc(e.carb)}g • P ${esc(e.prot)}g • G ${esc(e.fat)}g</span>
            </div>
            <div class="log-actions">
              <button class="icon-btn" onclick="openEditLog('${esc(e.id)}')" aria-label="Modifica"></button>
              <button class="icon-btn" onclick="deleteLog('${esc(e.id)}')" aria-label="Elimina"></button>
            </div>
          </div>`).join('')}
      </div>`;
  }).join('');
}
