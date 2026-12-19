// KetoTrack — catalogo, scheda quantità, alimenti personali
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= SELEZIONE ALIMENTI =================
function visibleFoods() { return allFoods().filter(f => !f.hidden); }

function normalizeText(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

function renderQuickChips() {
  const chips = document.getElementById('quickChips');
  chips.innerHTML = '';
  visibleFoods().filter(f => f.quick).forEach(f => {
    const c = document.createElement('span');
    c.className = 'chip';
    c.textContent = `${shortName(f.name)} ${f.defQty}${secOf(f) === 'bevanda' ? 'ml' : 'g'}`;
    c.onclick = () => openSheet(f.id);
    chips.appendChild(c);
  });
  const cc = document.getElementById('catalogCount');
  if (cc) cc.textContent = `${visibleFoods().length} alimenti keto, divisi per sezione`;
}

// ---------- pagina catalogo ----------
function carbLevel(c) { return c <= 3 ? 'low' : (c <= 8 ? 'mid' : 'high'); }

function mostUsedFoods(limit = 10) {
  const since = addDays(todayStr(), -90);
  const count = new Map();
  S.entries.forEach(e => { if (e.date >= since && e.foodId) count.set(e.foodId, (count.get(e.foodId) || 0) + 1); });
  return [...count.entries()]
    .map(([id, n]) => ({ f: getFood(id), n }))
    .filter(x => x.f && !x.f.hidden)
    .sort((a, b) => b.n - a.n)
    .slice(0, limit);
}

function foodItemHtml(f, sub) {
  const unit = secOf(f) === 'bevanda' ? 'ml' : 'g';
  return `
    <button class="food-item" onclick="openSheet('${esc(f.id)}')">
      <span class="lvl lvl-${carbLevel(f.carb)}"></span>
      <span class="fi-main">
        <span class="fi-name">${esc(f.name)}${f.quick ? ' <span style="color:var(--fat);">★</span>' : ''}</span>
        <span class="fi-sub">${sub ? esc(sub) : `porzione ${f.defQty || 100}${unit}`}</span>
      </span>
      <span class="fi-vals">
        <b>${Math.round(f.kcal)}</b>
        <span><span class="c">C ${f.carb}</span> · <span class="p">P ${f.prot}</span> · <span class="g">G ${f.fat}</span></span>
      </span>
    </button>`;
}

function sortFoods(list) { return list.sort((a, b) => a.name.localeCompare(b.name, 'it')); }

function renderCatalog() {
  const body = document.getElementById('catalogBody');
  const index = document.getElementById('catalogIndex');
  const q = normalizeText(document.getElementById('catalogSearch').value.trim());
  const foods = visibleFoods();
  document.getElementById('catalogSubtitle').textContent = `${foods.length} alimenti • valori per 100 g`;

  const legend = `<div class="cat-legend"><span><i class="lvl-low"></i>carbo ≤ 3g</span><span><i class="lvl-mid"></i>3–8g</span><span><i class="lvl-high"></i>oltre 8g: con moderazione</span></div>`;

  if (q) {
    const words = q.split(/\s+/);
    const res = sortFoods(foods.filter(f => { const n = normalizeText(f.name + ' ' + (SEC_LABELS[secOf(f)] || '')); return words.every(w => n.includes(w)); }));
    index.style.display = 'none';
    body.innerHTML = res.length
      ? `<div class="cat-sec"><div class="cat-sec-head"><span>Risultati</span><span>${res.length}</span></div>${res.map(f => foodItemHtml(f, SEC_LABELS[secOf(f)])).join('')}</div>`
      : `<div class="cat-empty">Nessun alimento trovato per “${esc(document.getElementById('catalogSearch').value.trim())}”.<br><button class="btn-secondary btn-small" onclick="openFoodModal()">+ Crea nuovo alimento</button></div>`;
    body.scrollTop = 0;
    return;
  }

  index.style.display = '';
  const used = mostUsedFoods();
  let topHtml = '';
  if (used.length) {
    topHtml = `<div class="cat-sec top" id="sec-top"><div class="cat-sec-head"><span>Più usati</span><span>ultimi 90 giorni</span></div>${used.map(x => foodItemHtml(x.f, `usato ${x.n} ${x.n === 1 ? 'volta' : 'volte'} • porzione ${x.f.defQty || 100}${secOf(x.f) === 'bevanda' ? 'ml' : 'g'}`)).join('')}</div>`;
  } else {
    const fav = sortFoods(foods.filter(f => f.quick));
    if (fav.length) topHtml = `<div class="cat-sec top" id="sec-top"><div class="cat-sec-head"><span>Preferiti</span><span>${fav.length}</span></div>${fav.map(f => foodItemHtml(f)).join('')}</div>`;
  }

  const secs = Object.keys(SEC_LABELS).map(sec => ({ sec, list: sortFoods(foods.filter(f => secOf(f) === sec)) })).filter(x => x.list.length);
  index.innerHTML = (topHtml ? `<button onclick="jumpToSection('sec-top')">${used.length ? 'Più usati' : 'Preferiti'}</button>` : '') +
    secs.map(x => `<button onclick="jumpToSection('sec-${x.sec}')">${esc(SEC_LABELS[x.sec])}</button>`).join('');
  body.innerHTML = legend + topHtml + secs.map(x => `
    <div class="cat-sec" id="sec-${x.sec}">
      <div class="cat-sec-head"><span>${esc(SEC_LABELS[x.sec])}</span><span>${x.list.length}</span></div>
      ${x.list.map(f => foodItemHtml(f)).join('')}
    </div>`).join('');
}

function jumpToSection(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

let catalogHistory = false;
function openCatalog() {
  document.querySelector('#catalogPage .cat-back').textContent = catalogPick ? '‹ Ricetta' : '‹ Diario';
  document.getElementById('catNewBtn').style.display = catalogPick ? 'none' : '';
  document.querySelector('#catalogPage .cat-scan').style.display = catalogPick ? 'none' : '';
  document.getElementById('catalogSearch').value = '';
  renderCatalog();
  document.getElementById('catalogPage').classList.add('open');
  document.getElementById('catalogBody').scrollTop = 0;
  document.body.style.overflow = 'hidden';
  try { history.pushState({ catalog: true }, ''); catalogHistory = true; } catch (e) {}
}
function hideCatalog() {
  document.getElementById('catalogPage').classList.remove('open');
  document.body.style.overflow = '';
  finishPick();
}
function closeCatalog() {
  if (catalogHistory) { catalogHistory = false; history.back(); } else hideCatalog();
}
// tasto "indietro" di Android: chiude prima la scheda, poi il catalogo
let suppressPop = false;
window.addEventListener('popstate', (e) => {
  if (suppressPop) { suppressPop = false; return; }
  if (document.getElementById('scanPage').classList.contains('open')) { closeScanner(true); return; }
  if (document.getElementById('addSheet').classList.contains('open')) closeSheet();
  if (!(e.state && e.state.catalog)) { catalogHistory = false; hideCatalog(); }
});
function catalogIsOpen() { return document.getElementById('catalogPage').classList.contains('open'); }

// ---------- scheda quantità ----------
let sheetFoodId = null;

function openSheet(id) {
  const f = getFood(id);
  if (!f) return;
  sheetFoodId = id;
  const unit = secOf(f) === 'bevanda' ? 'ml' : 'g';
  document.getElementById('sheetSec').textContent = SEC_LABELS[secOf(f)] || '';
  document.getElementById('sheetName').textContent = f.name;
  document.getElementById('sheetPer100').textContent = `per 100 ${unit}: ${Math.round(f.kcal)} kcal • C ${f.carb}g • P ${f.prot}g • G ${f.fat}g${f.fiber != null ? ` • fibre ${f.fiber}g` : ''}`;
  document.getElementById('sheetUnit').textContent = unit;
  document.getElementById('sheetQty').value = f.defQty || 100;
  document.getElementById('sheetMeal').value = document.getElementById('mealType').value;
  const picking = !!catalogPick;
  document.getElementById('sheetMeal').parentElement.style.display = picking ? 'none' : '';
  document.getElementById('sheetAfter').style.display = picking ? 'none' : '';
  document.getElementById('sheetStar').style.display = picking ? 'none' : '';
  const d = f.defQty || 100;
  const portions = [[`½ porz. ${r1(d / 2)}${unit}`, r1(d / 2)], [`1 porz. ${d}${unit}`, d], [`2 porz. ${d * 2}${unit}`, d * 2]];
  if (![d / 2, d, d * 2].includes(100)) portions.push([`100${unit}`, 100]);
  document.getElementById('sheetPortions').innerHTML = portions.map(([l, v]) => `<span class="chip" onclick="setSheetQty(${v})">${l}</span>`).join('');
  updateSheetStar();
  updateSheet();
  document.getElementById('addSheet').classList.add('open');
}

function closeSheet() {
  document.getElementById('addSheet').classList.remove('open');
  sheetFoodId = null;
}

function setSheetQty(v) { document.getElementById('sheetQty').value = v; updateSheet(); }

function stepSheetQty(dir) {
  const f = getFood(sheetFoodId);
  const step = f && (f.defQty || 100) <= 30 ? 5 : 10;
  const cur = num('sheetQty') || 0;
  setSheetQty(Math.max(step, Math.round((cur + dir * step) / step) * step));
}

function updateSheet() {
  const f = getFood(sheetFoodId);
  if (!f) return;
  const qty = num('sheetQty') || 0;
  const m = macrosFor(f, qty);
  document.getElementById('shKcal').textContent = m.kcal;
  document.getElementById('shCarb').textContent = m.carb;
  document.getElementById('shProt').textContent = m.prot;
  document.getElementById('shFat').textContent = m.fat;
  const tot = totalsFor(curDate());
  const s = S.settings;
  const k = Math.round(s.kcal - tot.kcal - m.kcal);
  const c = r1(s.carb - tot.carb - m.carb);
  document.getElementById('sheetAfter').innerHTML =
    `Dopo restano: <b class="${k < 0 ? 'over' : ''}">${k} kcal</b> • <b class="${c < 0 ? 'over' : ''}">${c}g carbo</b>`;
  document.getElementById('sheetAddBtn').textContent = catalogPick ? 'Aggiungi alla ricetta' : `Aggiungi a ${document.getElementById('sheetMeal').value}`;
}

function updateSheetStar() {
  const f = getFood(sheetFoodId);
  const b = document.getElementById('sheetStar');
  const on = !!(f && f.quick);
  b.textContent = on ? '★' : '☆';
  b.classList.toggle('star-on', on);
}

async function toggleFavorite() {
  const f = getFood(sheetFoodId);
  if (!f) return;
  await upsertFood({ ...f, quick: !f.quick });
  updateSheetStar();
  renderFoods();
  if (catalogIsOpen()) renderCatalog();
  showToast(f.quick ? 'Tolto dai preferiti' : 'Aggiunto ai preferiti');
}

function editFromSheet() {
  const id = sheetFoodId;
  closeSheet();
  openFoodModal(id);
}

function addFromSheet() {
  const f = getFood(sheetFoodId);
  const qty = num('sheetQty') || 0;
  if (!f || qty <= 0) return;
  if (catalogPick) {
    catalogPick(f.id, qty);
    closeSheet();
    closeCatalog();
    return;
  }
  const meal = document.getElementById('sheetMeal').value;
  document.getElementById('mealType').value = meal;
  closeSheet();
  addEntries([makeEntry(curDate(), meal, f, qty)], `${shortName(f.name)} ${qty}${secOf(f) === 'bevanda' ? 'ml' : 'g'} → ${meal}`);
}

// ================= ALIMENTI =================
function openFoodModal(id, opts = {}) {
  const f = id ? getFood(id) : null;
  if (f && f.recipe) { openRecipe(f.id); return; }
  document.getElementById('cfBarcode').value = opts.barcode || (f && f.barcode) || '';
  const note = document.getElementById('cfScanNote');
  note.style.display = opts.note ? '' : 'none';
  note.textContent = opts.note || '';
  document.getElementById('foodModalTitle').textContent = f ? 'Modifica alimento' : 'Nuovo alimento';
  document.getElementById('cfId').value = f ? f.id : '';
  document.getElementById('cfName').value = f ? f.name : '';
  document.getElementById('cfCat').value = f ? secOf(f) : 'carne';
  document.getElementById('cfDefaultQty').value = f ? f.defQty : 100;
  document.getElementById('cfKcal').value = f ? f.kcal : '';
  document.getElementById('cfCarb').value = f ? f.carb : '';
  document.getElementById('cfProt').value = f ? f.prot : '';
  document.getElementById('cfFat').value = f ? f.fat : '';
  document.getElementById('cfFiber').value = f && f.fiber != null ? f.fiber : '';
  document.getElementById('cfUsLabel').checked = false;
  document.getElementById('cfQuick').checked = f ? !!f.quick : true;
  if (opts.values) {
    const v = opts.values;
    document.getElementById('foodModalTitle').textContent = 'Prodotto scansionato';
    document.getElementById('cfName').value = v.name || '';
    document.getElementById('cfDefaultQty').value = v.defQty || 100;
    ['Kcal', 'Carb', 'Prot', 'Fat', 'Fiber'].forEach(k => {
      const val = v[k.toLowerCase()];
      document.getElementById('cf' + k).value = val == null || val === '' ? '' : r1(val);
    });
    document.getElementById('cfCat').value = 'altro';
  } else if (opts.barcode && !f) {
    document.getElementById('foodModalTitle').textContent = 'Nuovo prodotto';
    document.getElementById('cfCat').value = 'altro';
  }
  openModal('foodModal');
}

async function saveFoodForm() {
  const name = document.getElementById('cfName').value.trim();
  if (!name) { showToast('Inserisci il nome.'); return; }
  const id = document.getElementById('cfId').value || ('custom_' + uid());
  const existing = getFood(id);
  const sec = document.getElementById('cfCat').value;
  const fiber = num('cfFiber');
  const f = {
    ...(existing || {}),
    id, name, sec,
    cat: sec,
    defQty: num('cfDefaultQty') || 100,
    kcal: num('cfKcal') || 0,
    carb: netCarbsFromLabel(num('cfCarb') || 0, fiber, document.getElementById('cfUsLabel').checked),
    prot: num('cfProt') || 0,
    fat: num('cfFat') || 0,
    quick: document.getElementById('cfQuick').checked,
    hidden: false
  };
  if (fiber != null) f.fiber = fiber; else delete f.fiber;
  const barcode = document.getElementById('cfBarcode').value;
  if (barcode) f.barcode = barcode;
  await upsertFood(f);
  closeModal('foodModal');
  renderFoods();
  if (catalogIsOpen()) renderCatalog();
  if (!existing && (catalogIsOpen() || barcode)) openSheet(f.id);
  showToast(existing ? 'Alimento aggiornato' : 'Alimento salvato');
}

async function hideFood(id) {
  const f = getFood(id);
  if (!f) return;
  await upsertFood({ ...f, hidden: true });
  renderFoods();
  showToast(`${shortName(f.name)} rimosso`, 'Annulla', async () => {
    await upsertFood({ ...getFood(id), hidden: false });
    renderFoods();
  });
}

async function restoreDefaultFoods() {
  const previous = S.foods.map(f => ({ ...f }));
  const restored = DEFAULT_FOODS.map(df => ({ ...df }));
  // toglie le modifiche/rimozioni fatte agli alimenti del catalogo
  const catalogIds = HAS_CATALOG ? new Set(CATALOG.map(c => c.id)) : new Set();
  const toDelete = S.foods.filter(f => catalogIds.has(f.id)).map(f => f.id);
  S.foods = S.foods.filter(f => !DEFAULT_FOODS.some(df => df.id === f.id) && !catalogIds.has(f.id)).concat(restored);
  rebuildFoodIndex();
  await dbPutMany('foods', restored);
  if (toDelete.length) await idbWrite('foods', st => toDelete.forEach(id => st.delete(id))).catch(onDbError);
  renderFoods();
  showToast('Alimenti predefiniti ripristinati', 'Annulla', async () => {
    const now = S.foods.map(f => f.id);
    S.foods = previous;
    rebuildFoodIndex();
    await idbWrite('foods', st => { now.forEach(id => st.delete(id)); previous.forEach(f => st.put(f)); }).catch(onDbError);
    renderFoods();
  }, 6000);
}

function renderFoods() {
  const box = document.getElementById('foodsList');
  // qui solo gli alimenti personali o modificati; il catalogo completo è nella pagina Alimenti
  const foods = S.foods.map(f => getFood(f.id)).filter(f => f && !f.hidden).sort((a, b) => a.name.localeCompare(b.name, 'it'));
  box.innerHTML = `<p class="muted mb8">Alimenti tuoi o modificati. Il catalogo completo (${visibleFoods().length} voci) è in Diario → Cerca alimento.</p>` + foods.map(f => `
    <div class="food-row">
      <div>${esc(shortName(f.name))}${f.quick ? ' <span style="color:var(--fat);">★</span>' : ''}
        <small>${f.recipe ? 'ricetta • ' : ''}${f.barcode ? 'codice ' + esc(f.barcode) + ' • ' : ''}${f.kcal} kcal • C ${f.carb} • P ${f.prot} • G ${f.fat} (per 100g)</small>
      </div>
      <div class="log-actions">
        <button class="icon-btn" onclick="openFoodModal('${esc(f.id)}')" aria-label="Modifica"></button>
        <button class="icon-btn" onclick="hideFood('${esc(f.id)}')" aria-label="Rimuovi"></button>
      </div>
    </div>`).join('');
  renderQuickChips();
}
