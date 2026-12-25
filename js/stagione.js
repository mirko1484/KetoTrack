// KetoTrack — tema delle feste (solo sfondo e decorazioni, i colori dell'app restano quelli normali)
// Caricato nella <head>, prima che la pagina si disegni, così non si vede il cambio.
// Attivo dal FESTE_DAL compreso fino al FESTE_FINO escluso: il 6 gennaio torna lo stile normale.
var FESTE_DAL = '2026-12-01';
var FESTE_FINO = '2027-01-06';

function isFesteDay(d) {
  var s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return s >= FESTE_DAL && s < FESTE_FINO;
}

// Richiamata anche quando l'app torna in primo piano: se resta aperta, il 6 gennaio cambia da sola
function applySeason() {
  var el = document.documentElement;
  if (isFesteDay(new Date())) el.setAttribute('data-season', 'feste');
  else el.removeAttribute('data-season');
}
applySeason();
