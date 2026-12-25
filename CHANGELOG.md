# KetoTrack — registro delle modifiche

Dalla 1.6.0 il numero di versione si cambia in **un solo** punto: `js/version.js`.

---

## 1.6.1 — 25 dicembre 2026

**Tema delle feste**
- Fino al **5 gennaio 2027** compreso: neve che scende sullo sfondo (dietro le carte), lucine sotto l'intestazione e fiocchi di neve nei titoli. Funziona con il tema chiaro e con quello scuro.
- Dal **6 gennaio** torna da solo lo stile normale, anche se l'app è rimasta aperta.
- Cambia solo lo sfondo e le decorazioni: colori dei dati, testi e carte restano come prima. Se il telefono chiede meno animazioni, la neve resta ferma.
- Le date sono in `js/stagione.js` (`FESTE_DAL`, `FESTE_FINO`).

**Correzioni**
- Riga del digiuno: la scritta "tocca per iniziare" andava a capo su tre righe sui telefoni stretti.

---

## 1.6.0 — 19 dicembre 2026

**Correzioni**
- **Scanner su iPhone**: mancava la libreria ZXing (`vendor/zxing.min.js`), quindi sugli iPhone la scansione non partiva. Aggiunta (versione 0.23.0, licenza Apache 2.0 in `vendor/ZXING-LICENSE.txt`) e salvata per l'uso offline.
- Un caffè, un tè o una bibita zero (meno di 10 kcal) non chiudono il digiuno.

**Misure**
- **Chetoni** (mmol/L) e **glicemia** (mg/dL): si salvano dal modulo delle misure, anche da soli. Il grafico dei chetoni mostra la fascia della chetosi nutrizionale (0,5–3 mmol/L).
- **Peso**: linea della **media dei 7 giorni** sul grafico, **ritmo** in kg a settimana (retta sulle pesate delle ultime 4 settimane) e **stima** di quando si arriva al peso obiettivo.
- Nello storico misure compaiono solo i valori inseriti, e per i chetoni salire è segnato come positivo.

**Diario**
- **Digiuno intermittente** nel riepilogo del giorno: "Inizia ora" o "Dall'ultimo pasto", contatore con obiettivo (16 ore, si cambia in Obiettivi), "Termina". Si chiude da solo quando si registra il primo alimento (con "Annulla"). Si può nascondere da Obiettivi.
- **Fibre**: totale del giorno sotto i macro. Il catalogo ha le fibre di verdure, frutta, frutta secca e farine (tabella `FIBER` in `alimenti.js`); per i propri alimenti c'è il campo "Fibre".
- **Etichette USA**: casella nel modulo alimento per togliere le fibre dai carboidrati (in Europa i carboidrati in etichetta sono già netti). Lo scanner prende anche le fibre da Open Food Facts.
- **Avvisi dentro l'app**: acqua indietro rispetto all'ora, niente registrato dopo le 15, ultima pesata di più di 7 giorni fa. Si chiudono per la giornata con ✕ e si spengono da Altro → Promemoria.

**Storico e coach**
- **Riepilogo della settimana** (lunedì–domenica, con le frecce per le settimane passate): giorni registrati, giorni dentro carboidrati e calorie, medie dei macro, fibre, acqua, peso medio e differenza con la settimana prima, chetoni, glicemia, digiuni.
- **Obiettivi che si adattano**: se il peso è fermo da circa 3 settimane pur restando nelle calorie, il coach propone −100 kcal (togliendo grassi, mai sotto 1200 kcal); se il calo supera l'1% del peso a settimana propone +100. Si applica con un tocco e si annulla; dopo un cambio aspetta 14 giorni.

**Promemoria**
- Altro → **Promemoria**: pranzo, cena, acqua ogni 2 ore, chetoni, peso settimanale, backup. "Aggiungi al calendario" crea un file `.ics` con eventi che si ripetono: suonano anche ad app chiusa (una web app senza server non può farlo da sola).

**Annulla**
- Ora anche dopo aver modificato una voce del diario, salvato gli obiettivi, salvato una misura e ripristinato gli alimenti predefiniti.

**Codice**
- `index.html` diviso: stili in `css/style.css`, codice in `js/` (un file per parte dell'app).
- Versione in un solo punto (`js/version.js`): il service worker viene registrato come `sw.js?v=<versione>`.
- Il service worker carica pagina, script e stili prima dalla rete (così sono sempre della stessa versione) e usa la copia salvata solo offline.
- **Test automatici** (`npm test`, nessuna dipendenza): coach, backup, peso, digiuno, promemoria, riepilogo settimanale e controllo dei file. Girano anche su GitHub a ogni push.
- Il backup (schema 3) contiene anche digiuni e promemoria; i backup vecchi si importano come prima.
- Icona "copia su oggi" dello storico disegnata come le altre.

---

## 1.5.0 — 14 dicembre 2026

**Coach automatico** (gratuito, tutto sul telefono, funziona anche offline)
- Nuova card **"Piano per chiudere la giornata"** in cima alla scheda Coach.
  - Guarda cosa resta (kcal, carboidrati, proteine, grassi) e quali pasti mancano, in base all'ora: dopo le 11 non propone più la colazione, dopo le 15:30 il pranzo, dopo le 19 lo spuntino.
  - Costruisce i pasti dal catalogo con le grammature: proteina + verdura + olio, e se mancano calorie un formaggio, avocado, olive o frutta secca.
  - Rispetta il budget di carboidrati, contando anche quelli della proteina.
  - Dà la precedenza a ciò che lei mangia di più, evita le uova se già mangiate e non ripete gli stessi alimenti tra un pasto e l'altro.
- **Si ricalcola da solo** a ogni alimento aggiunto o tolto. "Cambia" propone un altro piatto per quel pasto, "Aggiungi" lo mette nel diario, "Aggiungi tutto il piano" li inserisce tutti.
- Mostra **come si chiude la giornata** seguendo il piano, e avvisa se i carboidrati sono quasi finiti o se le calorie sono già superate (in quel caso non propone altro cibo).
- Se tutti i pasti sono già registrati ma restano calorie, propone uno spuntino.
- Nel **Diario**, sotto il bilancio, una riga "Coach" dice cosa manca per chiudere la giornata; toccandola si apre il piano.
- **Note del coach**: andamento degli ultimi 7 giorni registrati (giorni sopra la soglia di carboidrati, media di proteine, calorie e acqua).
- Le "Proposte per un pasto" a richiesta restano disponibili sotto.

---

## 1.4.0 — 11 dicembre 2026

**Aspetto**
- Tema **chiaro** (predefinito), scuro o automatico: Altro → Aspetto.
- Colori di grafici, anello e barre presi dal tema (prima erano fissi).
- Corretto il messaggio in basso ("toast"), che con testi lunghi diventava troppo stretto.

**Diario**
- **I miei pasti**: nel diario, accanto al nome di un pasto, "Salva" lo memorizza. Poi lo si riaggiunge con un tocco dalla card "Aggiungi alimento".
  Le 5 vecchie combo fisse sono diventate pasti salvati, modificabili ed eliminabili (Altro → I miei pasti).
- **Copia dal giorno prima** anche solo un singolo pasto (Colazione, Pranzo…), oltre al giorno intero.
- **Acqua** (bicchieri da 250 ml, obiettivo impostabile) ed **elettroliti** (sale/brodo, magnesio, potassio) nel riepilogo del giorno.

**Alimenti**
- **Scanner del codice a barre** (Diario → Scansiona, o l'icona nel catalogo). Usa il lettore integrato di Android
  oppure la libreria ZXing inclusa in `vendor/` (iPhone). I valori arrivano da Open Food Facts; si controllano e si salvano.
  Il prodotto resta legato al suo codice: alla scansione successiva si apre subito.
  Si può anche scrivere il numero a mano.
- **Ricette**: "+ Ricetta" nel Diario o in Altro. Gli ingredienti si scelgono dal catalogo e c'è il peso finale opzionale (dopo cottura).
  La ricetta compare nel catalogo nella sezione "Le mie ricette", con i valori per 100 g.

**Storico e misure**
- Grafico **ultimi 14 giorni** (calorie, carboidrati, proteine, acqua) con la linea dell'obiettivo.
- Pulsante ⧉ su ogni giorno dello storico per **copiarlo su oggi**.
- **Peso obiettivo** (Altro → Obiettivi): linea tratteggiata sul grafico e "mancano X kg".
- Grafico anche per **vita, fianchi, petto, coscia, ginocchio, braccio**.

**Coach**
- Riscritto: compone i piatti dal **catalogo** (proteina + verdura + olio se serve) con le grammature calcolate sui macro che restano.
- Mette prima gli alimenti che lei usa di più ed evita le uova se già mangiate e le proteine già usate oggi.
- Spuntini scelti fra frutta secca, formaggi stagionati, salumi magri, yogurt greco/skyr. "Altre proposte" scorre altre opzioni.

**Backup e dati**
- **Copie automatiche** giornaliere dentro il telefono (le ultime 7) e una copia prima di ogni importazione o ripristino.
  Si ripristinano da Altro → Dati e backup. *Non proteggono dalla perdita del telefono: per quello serve il backup esportato.*
- **Promemoria backup** in una finestra, al massimo una volta al giorno, se l'ultimo backup ha più di 7 giorni.
- Il backup esportato ora include pasti salvati, acqua/elettroliti e ricette (formato `schema: 2`); i backup vecchi si importano ancora.
- Database aggiornato alla versione 2 (nuovi archivi `meals`, `daily`, `snapshots`) senza perdere i dati esistenti.
- Finestra **Novità** mostrata una volta dopo l'aggiornamento (riapribile da Altro → "novità").

- Manifest con colori chiari (schermata di apertura bianca).

**File nuovi**: `vendor/zxing.min.js` (+ licenza), `CHANGELOG.md`.

---

## 1.3.0 — 11 dicembre 2026
- Catalogo di **186 alimenti keto** in `alimenti.js` (valori per 100 g, carboidrati netti), diviso in sezioni.
- Pagina **Alimenti** con "più usati", sezioni, ricerca e indicatore colorato dei carboidrati.
- Scheda quantità con porzioni rapide, "quanto resta dopo", preferiti e modifica dei valori.

## 1.2.0 — 3 dicembre 2026
- Striscia scorrevole con i cibi da evitare (barrati), tocco per mettere in pausa.

## 1.1.0 — 3 dicembre 2026
- Nuova grafica "da cruscotto": palette grafite, icone a linea, simbolo della curva con soglia, stati vuoti illustrati.

## 1.0.0 — 3 dicembre 2026
- Prima versione di KetoTrack (derivata da Coach Keto): database locale IndexedDB, storico, misure con grafico,
  backup/import (anche da Coach Keto), aggiornamenti automatici, correzione della data dopo mezzanotte.
