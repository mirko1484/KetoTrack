# KetoTrack

Diario chetogenico (PWA). I dati restano sul telefono in un database locale (IndexedDB):
non serve nessun server e gli aggiornamenti non cancellano nulla.

## Pubblicare su GitHub Pages
1. Crea un nuovo repository (es. `ketotrack`) e carica tutti questi file nella radice.
2. Settings → Pages → Source: "Deploy from a branch" → branch `main`, cartella `/ (root)` → Save.
3. Dopo 1-2 minuti l'app è su `https://<tuo-utente>.github.io/ketotrack/`.
4. Aprila dal telefono e installala (Android: menu ⋮ → "Installa app"; iPhone: Safari → Condividi → "Aggiungi alla schermata Home").

## Aggiornare
1. Modifica i file.
2. Cambia il numero di versione in **due** punti: `APP_VERSION` in `index.html` e `VERSION` in `sw.js` (es. 1.0.0 → 1.0.1).
3. Carica su GitHub. Alla prossima apertura l'app si aggiorna da sola. **Non disinstallarla mai**: disinstallare cancella i dati.

## Backup
Altro → Esporta backup (consigliato ogni settimana; l'app lo ricorda). Il file si può salvare su Drive/WhatsApp
e reimportare con "Importa backup". Si possono importare anche i backup di Coach Keto.
