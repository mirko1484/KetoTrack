# KetoTrack

Diario chetogenico (PWA). I dati restano sul telefono in un database locale (IndexedDB):
non serve nessun server e gli aggiornamenti non cancellano nulla.

Cosa è cambiato versione per versione: vedi `CHANGELOG.md`.

## File
- `index.html` — l'app
- `alimenti.js` — catalogo alimenti (una riga per alimento, valori per 100 g)
- `sw.js` — service worker (aggiornamenti e funzionamento offline)
- `manifest.json`, icone — installazione sul telefono
- `vendor/zxing.min.js` — lettore di codici a barre per i telefoni senza lettore integrato (iPhone)

## Pubblicare su GitHub Pages
1. Carica **tutti** i file e la cartella `vendor` nella radice del repository.
2. Settings → Pages → Source: "Deploy from a branch" → branch `main`, cartella `/ (root)` → Save.
3. Apri l'app dal telefono e installala (Android: menu ⋮ → "Installa app"; iPhone: Safari → Condividi → "Aggiungi alla schermata Home").

## Aggiornare
1. Modifica i file.
2. Cambia il numero di versione in **due** punti: `APP_VERSION` in `index.html` e `VERSION` in `sw.js`.
3. Se è una versione con novità da mostrare, aggiungile nell'oggetto `NEWS` in `index.html`.
4. Carica su GitHub. Alla prossima apertura l'app si aggiorna da sola. **Non disinstallarla mai**: disinstallare cancella i dati.

## Backup
- Altro → Esporta backup (l'app lo ricorda dopo 7 giorni). Il file si salva su Drive, WhatsApp o nei File
  e si reimporta con "Importa backup". Si importano anche i backup di Coach Keto.
- L'app tiene anche 7 copie automatiche dentro il telefono (utili contro gli errori, non contro la perdita del telefono).

## Scanner codice a barre
Funziona solo da HTTPS (GitHub Pages va bene) e chiede il permesso della fotocamera.
I dati arrivano da Open Food Facts (https://world.openfoodfacts.org), database libero: vanno sempre controllati con l'etichetta.
