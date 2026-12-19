# KetoTrack

Diario chetogenico (PWA). I dati restano sul telefono in un database locale (IndexedDB):
non serve nessun server e gli aggiornamenti non cancellano nulla.

Cosa è cambiato versione per versione: vedi `CHANGELOG.md`.

## File
- `index.html` — la pagina (solo la struttura)
- `css/style.css` — l'aspetto (tema chiaro e scuro)
- `js/` — il codice, un file per parte dell'app:
  - `version.js` — **il numero di versione** (l'unico punto da cambiare)
  - `core.js` — database locale, stato, calcolo dei macro
  - `diario.js`, `alimenti-ui.js`, `ricette.js`, `scanner.js` — scheda Diario, catalogo, ricette, codice a barre
  - `storico.js`, `coach.js`, `misure.js` — Storico (con riepilogo settimanale), Coach, Misure
  - `digiuno.js`, `promemoria.js` — digiuno intermittente, promemoria e avvisi
  - `backup.js` — obiettivi, backup, copie automatiche
  - `app.js` — tema, novità, navigazione, avvio (va caricato per ultimo)
- `alimenti.js` — catalogo alimenti (una riga per alimento, valori per 100 g) e tabella delle fibre
- `sw.js` — service worker (aggiornamenti e funzionamento offline)
- `manifest.json`, icone — installazione sul telefono
- `vendor/zxing.min.js` — lettore di codici a barre per i telefoni senza lettore integrato (iPhone)
- `tests/` — test automatici (non servono all'app)

## Pubblicare su GitHub Pages
1. Carica **tutti** i file e le cartelle `css`, `js` e `vendor` nella radice del repository.
2. Settings → Pages → Source: "Deploy from a branch" → branch `main`, cartella `/ (root)` → Save.
3. Apri l'app dal telefono e installala (Android: menu ⋮ → "Installa app"; iPhone: Safari → Condividi → "Aggiungi alla schermata Home").

## Aggiornare
1. Modifica i file.
2. Cambia il numero di versione in **un solo** punto: `APP_VERSION` in `js/version.js`.
3. Se è una versione con novità da mostrare, aggiungile nell'oggetto `NEWS` in `js/app.js` e in `CHANGELOG.md`.
4. Se hai aggiunto un file, mettilo anche nella lista `ASSETS` di `sw.js` (altrimenti offline non c'è).
5. Fai girare i test: `npm test` (serve Node.js 18 o più recente; nessuna installazione).
6. Carica su GitHub. Alla prossima apertura l'app si aggiorna da sola. **Non disinstallarla mai**: disinstallare cancella i dati.

## Provarla sul computer
`npm start` (oppure `python3 -m http.server 8000`) e apri http://localhost:8000.
Il database è quello del browser del computer, separato da quello del telefono.

## Test
`npm test` prova la logica senza browser: piano del coach, backup e importazione (anche da Coach Keto),
media e ritmo del peso, consiglio sugli obiettivi, digiuno, file del calendario, riepilogo settimanale,
e controlla che tutti i file citati in `index.html` e `sw.js` esistano e che la versione sia in un solo punto.
Su GitHub i test girano da soli a ogni push (scheda Actions).

## Backup
- Altro → Esporta backup (l'app lo ricorda dopo 7 giorni). Il file si salva su Drive, WhatsApp o nei File
  e si reimporta con "Importa backup". Si importano anche i backup di Coach Keto.
- L'app tiene anche 7 copie automatiche dentro il telefono (utili contro gli errori, non contro la perdita del telefono).

## Promemoria
Un'app web senza server non può suonare a un'ora precisa quando è chiusa. Per questo Altro → Promemoria
crea un file calendario (`.ics`) con eventi che si ripetono: si apre sul telefono e finisce nel calendario,
che suona sempre. Dentro l'app ci sono anche piccoli avvisi (acqua, pesata, giornata vuota).

## Scanner codice a barre
Funziona solo da HTTPS (GitHub Pages va bene) e chiede il permesso della fotocamera.
I dati arrivano da Open Food Facts (https://world.openfoodfacts.org), database libero: vanno sempre controllati con l'etichetta.
