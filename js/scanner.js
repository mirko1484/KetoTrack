// KetoTrack — scanner del codice a barre
// File caricato da index.html come script classico: le funzioni sono globali (servono agli onclick).

// ================= SCANNER CODICE A BARRE =================
let scanStream = null, scanTimer = null, zxReader = null, scanBusy = false;

function setScanStatus(t) { document.getElementById('scanStatus').textContent = t; }

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src; el.onload = resolve; el.onerror = () => reject(new Error('caricamento non riuscito'));
    document.head.appendChild(el);
  });
}

let scannerHistory = false;
async function openScanner() {
  scanBusy = false;
  try { history.pushState({ ...(history.state || {}), scan: true }, ''); scannerHistory = true; } catch (e) {}
  document.getElementById('scanManual').value = '';
  document.getElementById('scanPage').classList.add('open');
  document.body.style.overflow = 'hidden';
  setScanStatus('Avvio fotocamera…');
  const video = document.getElementById('scanVideo');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setScanStatus('Fotocamera non disponibile qui: scrivi il numero del codice.');
    return;
  }
  try {
    let native = false;
    if ('BarcodeDetector' in window) {
      try {
        const fmts = await BarcodeDetector.getSupportedFormats();
        native = ['ean_13', 'ean_8', 'upc_a'].some(f => fmts.includes(f));
      } catch (e) { native = false; }
    }
    if (native) {
      const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
      scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      video.srcObject = scanStream;
      await video.play();
      setScanStatus('Inquadra il codice a barre dentro il riquadro');
      scanTimer = setInterval(async () => {
        if (scanBusy || video.readyState < 2) return;
        try {
          const codes = await detector.detect(video);
          if (codes && codes.length) onBarcode(codes[0].rawValue);
        } catch (e) {}
      }, 250);
    } else {
      setScanStatus('Carico il lettore…');
      if (typeof ZXing === 'undefined') await loadScript('vendor/zxing.min.js');
      const hints = new Map();
      hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E]);
      zxReader = new ZXing.BrowserMultiFormatReader(hints, 300);
      await zxReader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } }, audio: false }, video, (res) => {
        if (res && !scanBusy) onBarcode(res.getText());
      });
      setScanStatus('Inquadra il codice a barre dentro il riquadro');
    }
  } catch (e) {
    const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
    setScanStatus(denied ? 'Permesso fotocamera negato: abilitalo nelle impostazioni, o scrivi il numero.' : 'Fotocamera non disponibile: scrivi il numero del codice.');
  }
}

function stopScanner() {
  clearInterval(scanTimer); scanTimer = null;
  if (zxReader) { try { zxReader.reset(); } catch (e) {} zxReader = null; }
  if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; }
  const v = document.getElementById('scanVideo');
  v.srcObject = null;
}

function closeScanner(fromBack) {
  stopScanner();
  document.getElementById('scanPage').classList.remove('open');
  if (!catalogIsOpen()) document.body.style.overflow = '';
  if (scannerHistory) {
    scannerHistory = false;
    if (!fromBack) { suppressPop = true; history.back(); }
  }
}

function lookupManualBarcode() {
  const code = document.getElementById('scanManual').value.replace(/\D/g, '');
  if (code.length < 8) { setScanStatus('Il codice deve avere almeno 8 cifre.'); return; }
  onBarcode(code);
}

async function onBarcode(code) {
  if (scanBusy) return;
  scanBusy = true;
  code = String(code).replace(/\D/g, '');
  if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
  // già salvato in passato?
  const known = allFoods().find(f => f.barcode === code && !f.hidden);
  if (known) {
    closeScanner();
    openSheet(known.id);
    return;
  }
  setScanStatus(`Cerco il prodotto ${code}…`);
  stopScanner();
  let product = null;
  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,product_name_it,generic_name_it,brands,nutriments,serving_quantity`, { signal: ctrl.signal });
    clearTimeout(to);
    const j = await res.json();
    if (j && j.status === 1 && j.product) product = j.product;
  } catch (e) {
    closeScanner();
    openFoodModal(null, { barcode: code, note: 'Non riesco a collegarmi al database dei prodotti (sei offline?). Inserisci i valori dall’etichetta: la prossima volta il codice verrà riconosciuto subito.' });
    return;
  }
  closeScanner();
  if (!product) {
    openFoodModal(null, { barcode: code, note: `Prodotto ${code} non trovato. Inserisci nome e valori dall’etichetta: da ora in poi lo riconoscerà.` });
    return;
  }
  const n = product.nutriments || {};
  const pick = (...keys) => { for (const k of keys) { const v = parseFloat(n[k]); if (!isNaN(v)) return v; } return null; };
  let kcal = pick('energy-kcal_100g');
  if (kcal == null) { const kj = pick('energy-kj_100g', 'energy_100g'); if (kj != null) kcal = kj / 4.184; }
  const name = (product.product_name_it || product.product_name || product.generic_name_it || 'Prodotto ' + code).trim();
  const brand = (product.brands || '').split(',')[0].trim();
  const vals = {
    name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name} – ${brand}` : name,
    kcal: kcal != null ? Math.round(kcal) : '',
    carb: pick('carbohydrates_100g'), prot: pick('proteins_100g'), fat: pick('fat_100g'), fiber: pick('fiber_100g'),
    defQty: Math.round(parseFloat(product.serving_quantity)) || 100
  };
  const missing = [vals.kcal, vals.carb, vals.prot, vals.fat].some(v => v === '' || v == null);
  openFoodModal(null, {
    barcode: code, values: vals,
    note: missing ? 'Prodotto trovato, ma mancano alcuni valori: completali dall’etichetta.' : 'Prodotto trovato. Controlla i valori con l’etichetta e salva.'
  });
}
