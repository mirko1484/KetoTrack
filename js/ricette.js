// KetoTrack — ricette
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= RICETTE =================
let recipeDraft = null;
let catalogPick = null; // quando non è null, il catalogo serve a scegliere un ingrediente

function openRecipe(id) {
  const f = id ? getFood(id) : null;
  recipeDraft = f && f.recipe
    ? { id: f.id, name: f.name, items: f.recipe.items.map(x => ({ ...x })), weight: f.recipe.weight || '', portion: f.defQty || '' , quick: !!f.quick }
    : { id: null, name: '', items: [], weight: '', portion: '', quick: true };
  document.getElementById('rcName').value = recipeDraft.name;
  document.getElementById('rcWeight').value = recipeDraft.weight;
  document.getElementById('rcPortion').value = recipeDraft.portion;
  renderRecipeModal();
  openModal('recipeModal');
}

function readRecipeForm() {
  if (!recipeDraft) return;
  recipeDraft.name = document.getElementById('rcName').value;
  recipeDraft.weight = document.getElementById('rcWeight').value;
  recipeDraft.portion = document.getElementById('rcPortion').value;
}

function renderRecipeModal() {
  const d = recipeDraft;
  document.getElementById('recipeTitle').textContent = d.id ? 'Modifica ricetta' : 'Nuova ricetta';
  document.getElementById('rcDelete').style.visibility = d.id ? 'visible' : 'hidden';
  document.getElementById('rcItems').innerHTML = d.items.map((it, i) => {
    const f = getFood(it.foodId);
    return `
      <div class="mm-item">
        <div class="nm">${esc(f ? shortName(f.name) : it.name || '?')}<small>${f ? Math.round(macrosFor(f, it.qty).kcal) + ' kcal' : 'alimento non trovato'}</small></div>
        <input type="number" inputmode="decimal" value="${esc(it.qty)}" onchange="recipeDraft.items[${i}].qty = parseFloat(this.value) || 0; renderRecipeModal();" />
        <button class="x" onclick="recipeDraft.items.splice(${i}, 1); renderRecipeModal();" aria-label="Togli">✕</button>
      </div>`;
  }).join('') || '<div class="muted" style="padding:6px 0;">Nessun ingrediente ancora.</div>';
  renderRecipeTotals();
}

function recipeComputed() {
  const d = recipeDraft;
  const tot = { kcal: 0, carb: 0, prot: 0, fat: 0, grams: 0 };
  d.items.forEach(it => {
    const f = getFood(it.foodId);
    if (!f || !(it.qty > 0)) return;
    const r = it.qty / 100;
    tot.kcal += f.kcal * r; tot.carb += f.carb * r; tot.prot += f.prot * r; tot.fat += f.fat * r; tot.grams += it.qty;
  });
  const weight = parseFloat(document.getElementById('rcWeight').value) || tot.grams;
  const k = weight > 0 ? 100 / weight : 0;
  return { tot, weight, per100: { kcal: Math.round(tot.kcal * k), carb: r1(tot.carb * k), prot: r1(tot.prot * k), fat: r1(tot.fat * k) } };
}

function renderRecipeTotals() {
  const { tot, weight, per100 } = recipeComputed();
  document.getElementById('rcWeight').placeholder = tot.grams ? String(Math.round(tot.grams)) : 'somma';
  document.getElementById('rcTotals').innerHTML = tot.grams
    ? `Totale ricetta (${Math.round(weight)} g): <b>${Math.round(tot.kcal)} kcal</b> • C ${r1(tot.carb)} • P ${r1(tot.prot)} • G ${r1(tot.fat)}<br>Per 100 g: <b>${per100.kcal} kcal</b> • C ${per100.carb} • P ${per100.prot} • G ${per100.fat}`
    : 'Aggiungi gli ingredienti per vedere i valori.';
}

function pickRecipeIngredient() {
  readRecipeForm();
  closeModal('recipeModal');
  catalogPick = (foodId, qty) => {
    recipeDraft.items.push({ foodId, qty, name: shortName(getFood(foodId).name) });
  };
  openCatalog();
}

function finishPick() {
  // torna alla ricetta dopo aver scelto un ingrediente o chiuso il catalogo
  if (!catalogPick) return;
  catalogPick = null;
  renderRecipeModal();
  openModal('recipeModal');
}

async function saveRecipe() {
  readRecipeForm();
  const d = recipeDraft;
  const name = d.name.trim();
  if (!name) { showToast('Dai un nome alla ricetta.'); return; }
  const items = d.items.filter(it => it.qty > 0 && getFood(it.foodId));
  if (!items.length) { showToast('Aggiungi almeno un ingrediente.'); return; }
  const { weight, per100 } = recipeComputed();
  const f = {
    ...(d.id ? storableFood(getFood(d.id) || {}) : {}),
    id: d.id || 'recipe_' + uid(), name, sec: 'ricette', cat: 'ricette',
    ...per100,
    defQty: parseFloat(d.portion) || Math.round(weight / 2) || 100,
    quick: d.quick, hidden: false,
    recipe: { items: items.map(it => ({ foodId: it.foodId, qty: it.qty, name: it.name || shortName(getFood(it.foodId).name) })), weight: parseFloat(d.weight) || null }
  };
  await upsertFood(f);
  closeModal('recipeModal');
  renderFoods();
  if (catalogIsOpen()) renderCatalog();
  showToast(d.id ? 'Ricetta aggiornata' : `Ricetta "${name}" salvata nel catalogo`, 'Aggiungi', () => openSheet(f.id), 6000);
}

async function deleteRecipe() {
  if (!recipeDraft || !recipeDraft.id) return;
  const id = recipeDraft.id;
  closeModal('recipeModal');
  await hideFood(id);
}
