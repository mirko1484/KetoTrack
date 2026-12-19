// Catalogo alimenti KetoTrack — valori medi per 100 g (o 100 ml).
// Carboidrati = carboidrati NETTI (disponibili, senza fibra), come sulle etichette europee.
// Fonti di riferimento: tabelle CREA / USDA, valori arrotondati. Per i prodotti confezionati vale l'etichetta.
// Campi: id, name, sec (sezione), kcal, carb, prot, fat, defQty (porzione tipica in g/ml)

const SECTIONS = {
  ricette: 'Le mie ricette',
  carne: 'Carne',
  salumi: 'Salumi e affettati',
  pesce: 'Pesce',
  mare: 'Molluschi e crostacei',
  uova: 'Uova',
  formaggi: 'Formaggi',
  latticini: 'Panna, yogurt e latti',
  verdura: 'Verdure',
  frutta: 'Frutta (pochi carboidrati)',
  frutta_secca: 'Frutta secca e semi',
  grassi: 'Oli, burro e grassi',
  condimenti: 'Salse e condimenti',
  alternative: 'Farine e alternative keto',
  dolci: 'Cioccolato e dolcificanti',
  bevanda: 'Bevande',
  altro: 'Altro'
};

// Sezione degli alimenti già presenti nell'app (stessi id)
const BASE_FOOD_SEC = {
  uova: 'uova', cotto_nat: 'salumi', crudo: 'salumi', mozz_sl: 'formaggi', polletto: 'carne',
  roastbeef: 'carne', salmone: 'pesce', tonno_nat: 'pesce', kebab: 'carne', grana: 'formaggi',
  philadelphia: 'formaggi', rucola: 'verdura', iceberg: 'verdura', valeriana: 'verdura',
  olio_evo: 'grassi', mandorle: 'frutta_secca', cioccolatino: 'dolci', olive: 'grassi',
  vino: 'bevanda', vodka_tonica: 'bevanda', caffe_grappa: 'bevanda'
};

const CATALOG = [
  // ---------- CARNE (cruda, salvo indicazione) ----------
  { id: 'k_pollo_petto', name: 'Petto di pollo (crudo)', sec: 'carne', kcal: 100, carb: 0, prot: 23.3, fat: 0.8, defQty: 150 },
  { id: 'k_pollo_coscia', name: 'Coscia di pollo con pelle (cruda)', sec: 'carne', kcal: 210, carb: 0, prot: 17, fat: 15.5, defQty: 180 },
  { id: 'k_pollo_sovracoscia', name: 'Sovracoscia di pollo senza pelle (cruda)', sec: 'carne', kcal: 121, carb: 0, prot: 19.7, fat: 4.1, defQty: 150 },
  { id: 'k_pollo_ali', name: 'Ali di pollo (crude)', sec: 'carne', kcal: 191, carb: 0, prot: 17.5, fat: 12.8, defQty: 200 },
  { id: 'k_tacchino_petto', name: 'Petto di tacchino (crudo)', sec: 'carne', kcal: 107, carb: 0, prot: 24, fat: 1.2, defQty: 150 },
  { id: 'k_manzo_macinato_20', name: 'Macinato di manzo 20% grassi (crudo)', sec: 'carne', kcal: 254, carb: 0, prot: 17.2, fat: 20, defQty: 150 },
  { id: 'k_manzo_macinato_magro', name: 'Macinato di manzo magro 5% (crudo)', sec: 'carne', kcal: 137, carb: 0, prot: 21.4, fat: 5, defQty: 150 },
  { id: 'k_hamburger', name: 'Hamburger di manzo (crudo)', sec: 'carne', kcal: 215, carb: 0, prot: 18.6, fat: 15, defQty: 150 },
  { id: 'k_manzo_bistecca', name: 'Bistecca di manzo, controfiletto (cruda)', sec: 'carne', kcal: 170, carb: 0, prot: 21, fat: 9.5, defQty: 200 },
  { id: 'k_manzo_costata', name: 'Costata / entrecôte (cruda)', sec: 'carne', kcal: 230, carb: 0, prot: 19, fat: 17, defQty: 250 },
  { id: 'k_manzo_filetto', name: 'Filetto di manzo (crudo)', sec: 'carne', kcal: 140, carb: 0, prot: 21, fat: 6, defQty: 180 },
  { id: 'k_vitello_fesa', name: 'Fesa di vitello (cruda)', sec: 'carne', kcal: 92, carb: 0, prot: 20.7, fat: 1, defQty: 150 },
  { id: 'k_maiale_lonza', name: 'Lonza di maiale (cruda)', sec: 'carne', kcal: 143, carb: 0, prot: 21, fat: 6.5, defQty: 150 },
  { id: 'k_maiale_braciola', name: 'Braciola di maiale (cruda)', sec: 'carne', kcal: 200, carb: 0, prot: 18.5, fat: 14, defQty: 200 },
  { id: 'k_maiale_pancia', name: 'Pancia di maiale (cruda)', sec: 'carne', kcal: 518, carb: 0, prot: 9.3, fat: 53, defQty: 100 },
  { id: 'k_salsiccia', name: 'Salsiccia di maiale (cruda)', sec: 'carne', kcal: 304, carb: 0.6, prot: 15.4, fat: 26.7, defQty: 120 },
  { id: 'k_agnello', name: 'Agnello, coscio (crudo)', sec: 'carne', kcal: 160, carb: 0, prot: 20, fat: 9, defQty: 180 },
  { id: 'k_coniglio', name: 'Coniglio (crudo)', sec: 'carne', kcal: 120, carb: 0, prot: 20.5, fat: 4, defQty: 180 },
  { id: 'k_anatra', name: 'Petto d’anatra senza pelle (crudo)', sec: 'carne', kcal: 123, carb: 0, prot: 19.9, fat: 4.2, defQty: 180 },
  { id: 'k_fegato', name: 'Fegato di vitello (crudo)', sec: 'carne', kcal: 135, carb: 3.9, prot: 20, fat: 3.6, defQty: 120 },
  { id: 'k_pollo_cotto_griglia', name: 'Petto di pollo alla griglia (cotto)', sec: 'carne', kcal: 165, carb: 0, prot: 31, fat: 3.6, defQty: 120 },

  // ---------- SALUMI ----------
  { id: 'k_bresaola', name: 'Bresaola', sec: 'salumi', kcal: 151, carb: 0, prot: 32, fat: 2.6, defQty: 50 },
  { id: 'k_speck', name: 'Speck', sec: 'salumi', kcal: 303, carb: 0.5, prot: 28.3, fat: 20.9, defQty: 40 },
  { id: 'k_salame', name: 'Salame', sec: 'salumi', kcal: 392, carb: 1, prot: 25, fat: 32, defQty: 30 },
  { id: 'k_mortadella', name: 'Mortadella', sec: 'salumi', kcal: 311, carb: 1, prot: 15, fat: 28, defQty: 40 },
  { id: 'k_coppa', name: 'Coppa', sec: 'salumi', kcal: 398, carb: 0, prot: 23.7, fat: 33.6, defQty: 30 },
  { id: 'k_pancetta', name: 'Pancetta stagionata', sec: 'salumi', kcal: 460, carb: 0.3, prot: 15, fat: 45, defQty: 30 },
  { id: 'k_guanciale', name: 'Guanciale', sec: 'salumi', kcal: 655, carb: 0, prot: 9, fat: 69, defQty: 30 },
  { id: 'k_bacon', name: 'Bacon affumicato', sec: 'salumi', kcal: 420, carb: 1, prot: 14, fat: 40, defQty: 30 },
  { id: 'k_lardo', name: 'Lardo', sec: 'salumi', kcal: 763, carb: 0, prot: 4, fat: 83, defQty: 15 },
  { id: 'k_wurstel', name: 'Würstel di suino', sec: 'salumi', kcal: 270, carb: 1.5, prot: 13, fat: 23.5, defQty: 100 },
  { id: 'k_fesa_tacchino', name: 'Fesa di tacchino affettata', sec: 'salumi', kcal: 102, carb: 1, prot: 20, fat: 2, defQty: 60 },

  // ---------- PESCE (crudo, salvo indicazione) ----------
  { id: 'k_salmone_affumicato', name: 'Salmone affumicato', sec: 'pesce', kcal: 147, carb: 0, prot: 25, fat: 5, defQty: 80 },
  { id: 'k_tonno_fresco', name: 'Tonno fresco', sec: 'pesce', kcal: 130, carb: 0, prot: 23, fat: 4, defQty: 150 },
  { id: 'k_tonno_olio', name: 'Tonno sott’olio sgocciolato', sec: 'pesce', kcal: 192, carb: 0, prot: 25.2, fat: 10.1, defQty: 80 },
  { id: 'k_merluzzo', name: 'Merluzzo / nasello', sec: 'pesce', kcal: 71, carb: 0, prot: 17, fat: 0.3, defQty: 180 },
  { id: 'k_branzino', name: 'Branzino / spigola', sec: 'pesce', kcal: 97, carb: 0, prot: 18, fat: 2.7, defQty: 200 },
  { id: 'k_orata', name: 'Orata', sec: 'pesce', kcal: 121, carb: 0, prot: 19.7, fat: 4.7, defQty: 200 },
  { id: 'k_sgombro', name: 'Sgombro', sec: 'pesce', kcal: 170, carb: 0, prot: 17, fat: 11.1, defQty: 150 },
  { id: 'k_sardine', name: 'Sardine fresche', sec: 'pesce', kcal: 129, carb: 0, prot: 20.8, fat: 4.5, defQty: 150 },
  { id: 'k_alici', name: 'Alici fresche', sec: 'pesce', kcal: 96, carb: 1.5, prot: 16.8, fat: 2.6, defQty: 150 },
  { id: 'k_acciughe_olio', name: 'Acciughe sott’olio sgocciolate', sec: 'pesce', kcal: 206, carb: 0, prot: 25.9, fat: 11.3, defQty: 20 },
  { id: 'k_pesce_spada', name: 'Pesce spada', sec: 'pesce', kcal: 109, carb: 1, prot: 16.9, fat: 4.2, defQty: 180 },
  { id: 'k_trota', name: 'Trota', sec: 'pesce', kcal: 86, carb: 0, prot: 14.7, fat: 3, defQty: 180 },
  { id: 'k_sogliola', name: 'Sogliola', sec: 'pesce', kcal: 83, carb: 0.8, prot: 16.9, fat: 1.4, defQty: 180 },
  { id: 'k_baccala', name: 'Baccalà ammollato', sec: 'pesce', kcal: 95, carb: 0, prot: 21.6, fat: 0.7, defQty: 150 },
  { id: 'k_aringa', name: 'Aringa affumicata', sec: 'pesce', kcal: 217, carb: 0, prot: 24.6, fat: 12.4, defQty: 80 },

  // ---------- MOLLUSCHI E CROSTACEI ----------
  { id: 'k_gamberi', name: 'Gamberi', sec: 'mare', kcal: 71, carb: 2.9, prot: 13.6, fat: 0.6, defQty: 150 },
  { id: 'k_scampi', name: 'Scampi', sec: 'mare', kcal: 69, carb: 0.5, prot: 15, fat: 0.8, defQty: 150 },
  { id: 'k_calamari', name: 'Calamari', sec: 'mare', kcal: 68, carb: 0.6, prot: 12.6, fat: 1.7, defQty: 150 },
  { id: 'k_polpo', name: 'Polpo', sec: 'mare', kcal: 57, carb: 1.4, prot: 10.6, fat: 1, defQty: 200 },
  { id: 'k_seppia', name: 'Seppia', sec: 'mare', kcal: 72, carb: 0.7, prot: 14, fat: 1.5, defQty: 150 },
  { id: 'k_cozze', name: 'Cozze (sgusciate)', sec: 'mare', kcal: 84, carb: 3.4, prot: 11.7, fat: 2.7, defQty: 120 },
  { id: 'k_vongole', name: 'Vongole (sgusciate)', sec: 'mare', kcal: 72, carb: 2.2, prot: 10.2, fat: 2.5, defQty: 100 },
  { id: 'k_ostriche', name: 'Ostriche', sec: 'mare', kcal: 69, carb: 5.4, prot: 10.2, fat: 0.9, defQty: 100 },
  { id: 'k_astice', name: 'Astice / aragosta', sec: 'mare', kcal: 85, carb: 0.5, prot: 16, fat: 1.9, defQty: 150 },

  // ---------- UOVA ----------
  { id: 'k_albume', name: 'Albume', sec: 'uova', kcal: 45, carb: 0.7, prot: 10.7, fat: 0.2, defQty: 100 },
  { id: 'k_tuorlo', name: 'Tuorlo (1 tuorlo ≈ 18g)', sec: 'uova', kcal: 325, carb: 0.6, prot: 15.8, fat: 29.1, defQty: 18 },
  { id: 'k_uova_quaglia', name: 'Uova di quaglia (1 uovo ≈ 10g)', sec: 'uova', kcal: 158, carb: 0.4, prot: 13, fat: 11, defQty: 50 },

  // ---------- FORMAGGI ----------
  { id: 'k_parmigiano', name: 'Parmigiano Reggiano', sec: 'formaggi', kcal: 392, carb: 0, prot: 33, fat: 28, defQty: 20 },
  { id: 'k_pecorino', name: 'Pecorino romano', sec: 'formaggi', kcal: 387, carb: 0.2, prot: 26, fat: 31, defQty: 20 },
  { id: 'k_mozzarella', name: 'Mozzarella vaccina', sec: 'formaggi', kcal: 253, carb: 0.7, prot: 18.7, fat: 19.5, defQty: 125 },
  { id: 'k_bufala', name: 'Mozzarella di bufala', sec: 'formaggi', kcal: 288, carb: 0.4, prot: 16.7, fat: 24.4, defQty: 125 },
  { id: 'k_burrata', name: 'Burrata', sec: 'formaggi', kcal: 300, carb: 1, prot: 13, fat: 27, defQty: 100 },
  { id: 'k_ricotta', name: 'Ricotta vaccina', sec: 'formaggi', kcal: 146, carb: 3.5, prot: 8.8, fat: 10.9, defQty: 100 },
  { id: 'k_mascarpone', name: 'Mascarpone', sec: 'formaggi', kcal: 453, carb: 4.8, prot: 7.6, fat: 47, defQty: 30 },
  { id: 'k_gorgonzola', name: 'Gorgonzola', sec: 'formaggi', kcal: 324, carb: 0, prot: 19.4, fat: 27.1, defQty: 40 },
  { id: 'k_taleggio', name: 'Taleggio', sec: 'formaggi', kcal: 315, carb: 0, prot: 19, fat: 26, defQty: 40 },
  { id: 'k_fontina', name: 'Fontina', sec: 'formaggi', kcal: 343, carb: 0.8, prot: 24.5, fat: 26.9, defQty: 40 },
  { id: 'k_asiago', name: 'Asiago', sec: 'formaggi', kcal: 358, carb: 0.5, prot: 26, fat: 28, defQty: 40 },
  { id: 'k_emmental', name: 'Emmental', sec: 'formaggi', kcal: 381, carb: 0.5, prot: 28.5, fat: 29.5, defQty: 40 },
  { id: 'k_provolone', name: 'Provolone', sec: 'formaggi', kcal: 362, carb: 0.5, prot: 26, fat: 28.5, defQty: 40 },
  { id: 'k_scamorza', name: 'Scamorza', sec: 'formaggi', kcal: 329, carb: 1, prot: 25, fat: 25, defQty: 50 },
  { id: 'k_stracchino', name: 'Stracchino / crescenza', sec: 'formaggi', kcal: 300, carb: 0, prot: 18.5, fat: 25.1, defQty: 50 },
  { id: 'k_caprino', name: 'Caprino fresco', sec: 'formaggi', kcal: 273, carb: 1, prot: 11, fat: 25, defQty: 50 },
  { id: 'k_feta', name: 'Feta', sec: 'formaggi', kcal: 250, carb: 1.5, prot: 15.6, fat: 20.2, defQty: 50 },
  { id: 'k_brie', name: 'Brie', sec: 'formaggi', kcal: 334, carb: 0.5, prot: 20.8, fat: 27.7, defQty: 40 },
  { id: 'k_camembert', name: 'Camembert', sec: 'formaggi', kcal: 300, carb: 0.5, prot: 19.8, fat: 24.3, defQty: 40 },
  { id: 'k_cheddar', name: 'Cheddar', sec: 'formaggi', kcal: 403, carb: 1.3, prot: 24.9, fat: 33.1, defQty: 30 },
  { id: 'k_halloumi', name: 'Halloumi', sec: 'formaggi', kcal: 321, carb: 2, prot: 22, fat: 25, defQty: 80 },

  // ---------- PANNA, YOGURT E LATTI ----------
  { id: 'k_panna_fresca', name: 'Panna fresca 35%', sec: 'latticini', kcal: 337, carb: 3.4, prot: 2.3, fat: 35, defQty: 30 },
  { id: 'k_panna_cucina', name: 'Panna da cucina', sec: 'latticini', kcal: 201, carb: 4, prot: 2.5, fat: 19.5, defQty: 50 },
  { id: 'k_yogurt_greco', name: 'Yogurt greco intero 5%', sec: 'latticini', kcal: 95, carb: 3.5, prot: 9, fat: 5, defQty: 150 },
  { id: 'k_skyr', name: 'Skyr bianco', sec: 'latticini', kcal: 62, carb: 3.9, prot: 11, fat: 0.2, defQty: 150 },
  { id: 'k_latte_mandorla', name: 'Bevanda di mandorla senza zucchero', sec: 'latticini', kcal: 13, carb: 0.3, prot: 0.4, fat: 1.1, defQty: 200 },
  { id: 'k_latte_cocco_lattina', name: 'Latte di cocco in lattina', sec: 'latticini', kcal: 197, carb: 2.8, prot: 2, fat: 21, defQty: 50 },

  // ---------- VERDURE (crude) ----------
  { id: 'k_spinaci', name: 'Spinaci', sec: 'verdura', kcal: 23, carb: 1.4, prot: 2.9, fat: 0.4, defQty: 150 },
  { id: 'k_zucchine', name: 'Zucchine', sec: 'verdura', kcal: 11, carb: 1.4, prot: 1.3, fat: 0.1, defQty: 200 },
  { id: 'k_cavolfiore', name: 'Cavolfiore', sec: 'verdura', kcal: 25, carb: 2.7, prot: 3.2, fat: 0.2, defQty: 200 },
  { id: 'k_broccoli', name: 'Broccoli', sec: 'verdura', kcal: 27, carb: 3.1, prot: 3, fat: 0.4, defQty: 200 },
  { id: 'k_asparagi', name: 'Asparagi', sec: 'verdura', kcal: 24, carb: 2.5, prot: 3, fat: 0.2, defQty: 150 },
  { id: 'k_cetrioli', name: 'Cetrioli', sec: 'verdura', kcal: 14, carb: 1.8, prot: 0.7, fat: 0.5, defQty: 150 },
  { id: 'k_lattuga', name: 'Lattuga', sec: 'verdura', kcal: 15, carb: 1.8, prot: 1.5, fat: 0.3, defQty: 80 },
  { id: 'k_radicchio', name: 'Radicchio rosso', sec: 'verdura', kcal: 13, carb: 1.6, prot: 1.4, fat: 0.1, defQty: 80 },
  { id: 'k_scarola', name: 'Indivia / scarola', sec: 'verdura', kcal: 16, carb: 1.7, prot: 1.4, fat: 0.2, defQty: 150 },
  { id: 'k_sedano', name: 'Sedano', sec: 'verdura', kcal: 14, carb: 1.4, prot: 0.7, fat: 0.2, defQty: 80 },
  { id: 'k_finocchi', name: 'Finocchi', sec: 'verdura', kcal: 9, carb: 1, prot: 1.2, fat: 0, defQty: 200 },
  { id: 'k_fagiolini', name: 'Fagiolini', sec: 'verdura', kcal: 18, carb: 2.4, prot: 2.1, fat: 0.1, defQty: 150 },
  { id: 'k_melanzane', name: 'Melanzane', sec: 'verdura', kcal: 18, carb: 2.6, prot: 1.1, fat: 0.1, defQty: 200 },
  { id: 'k_pomodori', name: 'Pomodori', sec: 'verdura', kcal: 18, carb: 2.8, prot: 1, fat: 0.2, defQty: 150 },
  { id: 'k_pomodorini', name: 'Pomodorini ciliegino', sec: 'verdura', kcal: 22, carb: 3.5, prot: 1.1, fat: 0.3, defQty: 100 },
  { id: 'k_peperoni', name: 'Peperoni', sec: 'verdura', kcal: 26, carb: 4.2, prot: 0.9, fat: 0.3, defQty: 150 },
  { id: 'k_champignon', name: 'Funghi champignon', sec: 'verdura', kcal: 22, carb: 2.3, prot: 3.1, fat: 0.3, defQty: 150 },
  { id: 'k_porcini', name: 'Funghi porcini freschi', sec: 'verdura', kcal: 26, carb: 1, prot: 3.9, fat: 0.7, defQty: 150 },
  { id: 'k_cavolo_cappuccio', name: 'Cavolo cappuccio', sec: 'verdura', kcal: 19, carb: 2.5, prot: 2.1, fat: 0.1, defQty: 150 },
  { id: 'k_verza', name: 'Verza', sec: 'verdura', kcal: 19, carb: 2.3, prot: 2.1, fat: 0.1, defQty: 150 },
  { id: 'k_cavolini', name: 'Cavolini di Bruxelles', sec: 'verdura', kcal: 43, carb: 5.2, prot: 3.4, fat: 0.3, defQty: 150 },
  { id: 'k_carciofi', name: 'Carciofi', sec: 'verdura', kcal: 22, carb: 2.5, prot: 2.7, fat: 0.2, defQty: 150 },
  { id: 'k_bietole', name: 'Bietole / coste', sec: 'verdura', kcal: 17, carb: 2.8, prot: 1.3, fat: 0.1, defQty: 200 },
  { id: 'k_cime_rapa', name: 'Cime di rapa', sec: 'verdura', kcal: 22, carb: 2, prot: 2.9, fat: 0.3, defQty: 200 },
  { id: 'k_ravanelli', name: 'Ravanelli', sec: 'verdura', kcal: 11, carb: 1.8, prot: 0.8, fat: 0.1, defQty: 80 },
  { id: 'k_zucca', name: 'Zucca gialla', sec: 'verdura', kcal: 18, carb: 3.5, prot: 1.1, fat: 0.1, defQty: 150 },
  { id: 'k_cipolla', name: 'Cipolla (con moderazione)', sec: 'verdura', kcal: 26, carb: 5.7, prot: 1, fat: 0.1, defQty: 30 },
  { id: 'k_aglio', name: 'Aglio (1 spicchio ≈ 5g)', sec: 'verdura', kcal: 41, carb: 8.4, prot: 0.9, fat: 0.6, defQty: 5 },

  // ---------- FRUTTA (pochi carboidrati) ----------
  { id: 'k_avocado', name: 'Avocado', sec: 'frutta', kcal: 160, carb: 1.8, prot: 2, fat: 14.7, defQty: 100 },
  { id: 'k_fragole', name: 'Fragole', sec: 'frutta', kcal: 27, carb: 5.3, prot: 0.9, fat: 0.4, defQty: 100 },
  { id: 'k_lamponi', name: 'Lamponi', sec: 'frutta', kcal: 34, carb: 6.5, prot: 1, fat: 0.6, defQty: 80 },
  { id: 'k_more', name: 'More', sec: 'frutta', kcal: 43, carb: 4.9, prot: 1.4, fat: 0.5, defQty: 80 },
  { id: 'k_mirtilli', name: 'Mirtilli (pochi)', sec: 'frutta', kcal: 57, carb: 12.1, prot: 0.7, fat: 0.3, defQty: 50 },
  { id: 'k_limone_succo', name: 'Succo di limone', sec: 'frutta', kcal: 6, carb: 1.4, prot: 0.2, fat: 0, defQty: 15 },
  { id: 'k_cocco', name: 'Cocco, polpa fresca', sec: 'frutta', kcal: 354, carb: 6.2, prot: 3.3, fat: 33.5, defQty: 40 },

  // ---------- FRUTTA SECCA E SEMI ----------
  { id: 'k_noci', name: 'Noci', sec: 'frutta_secca', kcal: 689, carb: 5.1, prot: 14.3, fat: 68.1, defQty: 20 },
  { id: 'k_nocciole', name: 'Nocciole', sec: 'frutta_secca', kcal: 655, carb: 6.1, prot: 13.8, fat: 64.1, defQty: 20 },
  { id: 'k_macadamia', name: 'Noci macadamia', sec: 'frutta_secca', kcal: 718, carb: 5.2, prot: 7.9, fat: 75.8, defQty: 20 },
  { id: 'k_pecan', name: 'Noci pecan', sec: 'frutta_secca', kcal: 691, carb: 4.3, prot: 9.2, fat: 72, defQty: 20 },
  { id: 'k_brasile', name: 'Noci del Brasile', sec: 'frutta_secca', kcal: 659, carb: 4.2, prot: 14.3, fat: 67.1, defQty: 15 },
  { id: 'k_pistacchi', name: 'Pistacchi (sgusciati)', sec: 'frutta_secca', kcal: 608, carb: 8.1, prot: 18.1, fat: 56.1, defQty: 20 },
  { id: 'k_arachidi', name: 'Arachidi tostate', sec: 'frutta_secca', kcal: 598, carb: 8.5, prot: 29, fat: 50, defQty: 20 },
  { id: 'k_burro_arachidi', name: 'Burro di arachidi 100%', sec: 'frutta_secca', kcal: 595, carb: 9, prot: 25, fat: 51, defQty: 15 },
  { id: 'k_burro_mandorle', name: 'Burro di mandorle 100%', sec: 'frutta_secca', kcal: 603, carb: 6, prot: 21, fat: 55, defQty: 15 },
  { id: 'k_chia', name: 'Semi di chia', sec: 'frutta_secca', kcal: 486, carb: 7.7, prot: 16.5, fat: 30.7, defQty: 15 },
  { id: 'k_lino', name: 'Semi di lino', sec: 'frutta_secca', kcal: 534, carb: 1.6, prot: 18.3, fat: 42.2, defQty: 15 },
  { id: 'k_semi_zucca', name: 'Semi di zucca', sec: 'frutta_secca', kcal: 559, carb: 4.7, prot: 30.2, fat: 49, defQty: 20 },
  { id: 'k_cocco_rape', name: 'Cocco rapè', sec: 'frutta_secca', kcal: 660, carb: 6.4, prot: 6.9, fat: 64.5, defQty: 15 },

  // ---------- OLI, BURRO E GRASSI ----------
  { id: 'k_burro', name: 'Burro', sec: 'grassi', kcal: 758, carb: 1.1, prot: 0.8, fat: 83.4, defQty: 10 },
  { id: 'k_ghee', name: 'Burro chiarificato / ghee', sec: 'grassi', kcal: 897, carb: 0, prot: 0.3, fat: 99.5, defQty: 10 },
  { id: 'k_olio_cocco', name: 'Olio di cocco', sec: 'grassi', kcal: 899, carb: 0, prot: 0, fat: 99.9, defQty: 10 },
  { id: 'k_olio_semi', name: 'Olio di semi', sec: 'grassi', kcal: 899, carb: 0, prot: 0, fat: 99.9, defQty: 10 },
  { id: 'k_olio_mct', name: 'Olio MCT', sec: 'grassi', kcal: 830, carb: 0, prot: 0, fat: 100, defQty: 10 },
  { id: 'k_strutto', name: 'Strutto', sec: 'grassi', kcal: 900, carb: 0, prot: 0, fat: 99.8, defQty: 10 },
  { id: 'k_maionese', name: 'Maionese', sec: 'grassi', kcal: 684, carb: 1.3, prot: 1.1, fat: 75, defQty: 15 },

  // ---------- SALSE E CONDIMENTI ----------
  { id: 'k_senape', name: 'Senape', sec: 'condimenti', kcal: 67, carb: 3.5, prot: 4.4, fat: 3.9, defQty: 10 },
  { id: 'k_aceto', name: 'Aceto di vino', sec: 'condimenti', kcal: 4, carb: 0.6, prot: 0, fat: 0, defQty: 10 },
  { id: 'k_balsamico', name: 'Aceto balsamico (poco)', sec: 'condimenti', kcal: 88, carb: 17, prot: 0.5, fat: 0, defQty: 5 },
  { id: 'k_soia', name: 'Salsa di soia', sec: 'condimenti', kcal: 53, carb: 4.9, prot: 8.1, fat: 0.6, defQty: 10 },
  { id: 'k_pesto', name: 'Pesto alla genovese', sec: 'condimenti', kcal: 495, carb: 4, prot: 5, fat: 51, defQty: 15 },
  { id: 'k_passata', name: 'Passata di pomodoro', sec: 'condimenti', kcal: 26, carb: 4.5, prot: 1.5, fat: 0.2, defQty: 80 },
  { id: 'k_capperi', name: 'Capperi dissalati', sec: 'condimenti', kcal: 23, carb: 1.7, prot: 2.4, fat: 0.9, defQty: 10 },
  { id: 'k_brodo', name: 'Brodo di carne', sec: 'condimenti', kcal: 6, carb: 0.3, prot: 1, fat: 0.2, defQty: 250 },

  // ---------- FARINE E ALTERNATIVE KETO ----------
  { id: 'k_farina_mandorle', name: 'Farina di mandorle', sec: 'alternative', kcal: 594, carb: 5, prot: 22, fat: 54, defQty: 30 },
  { id: 'k_farina_cocco', name: 'Farina di cocco', sec: 'alternative', kcal: 380, carb: 21, prot: 19, fat: 15, defQty: 20 },
  { id: 'k_psillio', name: 'Psillio in buccia', sec: 'alternative', kcal: 200, carb: 1.5, prot: 1.5, fat: 0.6, defQty: 10 },
  { id: 'k_shirataki', name: 'Spaghetti di konjac / shirataki', sec: 'alternative', kcal: 9, carb: 0.1, prot: 0.1, fat: 0.1, defQty: 200 },
  { id: 'k_whey', name: 'Proteine whey isolate', sec: 'alternative', kcal: 362, carb: 2, prot: 85, fat: 1.5, defQty: 30 },

  // ---------- CIOCCOLATO E DOLCIFICANTI ----------
  { id: 'k_fondente_85', name: 'Cioccolato fondente 85%', sec: 'dolci', kcal: 584, carb: 19, prot: 12.5, fat: 46, defQty: 10 },
  { id: 'k_fondente_90', name: 'Cioccolato fondente 90%', sec: 'dolci', kcal: 592, carb: 14, prot: 10, fat: 55, defQty: 10 },
  { id: 'k_cacao', name: 'Cacao amaro in polvere', sec: 'dolci', kcal: 355, carb: 11.5, prot: 20.4, fat: 25.6, defQty: 5 },
  { id: 'k_eritritolo', name: 'Eritritolo (dolcificante)', sec: 'dolci', kcal: 0, carb: 0, prot: 0, fat: 0, defQty: 10 },
  { id: 'k_stevia', name: 'Stevia (dolcificante)', sec: 'dolci', kcal: 0, carb: 0, prot: 0, fat: 0, defQty: 1 },

  // ---------- BEVANDE (per 100 ml) ----------
  { id: 'k_prosecco', name: 'Prosecco / spumante brut', sec: 'bevanda', kcal: 70, carb: 1.5, prot: 0.1, fat: 0, defQty: 120 },
  { id: 'k_superalcolici', name: 'Superalcolici: vodka, gin, whisky, rum', sec: 'bevanda', kcal: 222, carb: 0, prot: 0, fat: 0, defQty: 40 },
  { id: 'k_espresso', name: 'Caffè espresso', sec: 'bevanda', kcal: 2, carb: 0.3, prot: 0.1, fat: 0, defQty: 30 },
  { id: 'k_te', name: 'Tè o tisana senza zucchero', sec: 'bevanda', kcal: 1, carb: 0.2, prot: 0, fat: 0, defQty: 250 },
  { id: 'k_bibita_zero', name: 'Bibita zero zuccheri', sec: 'bevanda', kcal: 0.3, carb: 0, prot: 0, fat: 0, defQty: 330 },
  { id: 'k_tonica_zero', name: 'Acqua tonica zero', sec: 'bevanda', kcal: 1, carb: 0, prot: 0, fat: 0, defQty: 200 }
];

// Fibre (g per 100 g), valori medi USDA/CREA arrotondati. Non contano nei carboidrati netti qui sopra:
// servono solo a sapere quante fibre si mangiano. Un alimento senza voce qui = fibre non indicate.
const FIBER = {
  rucola: 1.6, iceberg: 1.2, olive: 3.3, mandorle: 12.5,
  k_spinaci: 2.2, k_zucchine: 1.0, k_cavolfiore: 2.0, k_broccoli: 2.6, k_asparagi: 2.1, k_cetrioli: 0.5,
  k_lattuga: 1.3, k_radicchio: 0.9, k_scarola: 3.1, k_sedano: 1.6, k_finocchi: 3.1, k_fagiolini: 2.7,
  k_melanzane: 3.0, k_pomodori: 1.2, k_pomodorini: 1.2, k_peperoni: 2.0, k_champignon: 1.0,
  k_cavolo_cappuccio: 2.5, k_verza: 3.1, k_cavolini: 3.8, k_carciofi: 5.4, k_bietole: 1.6, k_cime_rapa: 2.7,
  k_ravanelli: 1.6, k_zucca: 0.5, k_cipolla: 1.7, k_aglio: 2.1, k_avocado: 6.7,
  k_fragole: 2.0, k_lamponi: 6.5, k_more: 5.3, k_mirtilli: 2.4, k_limone_succo: 0.3, k_cocco: 9.0,
  k_noci: 6.7, k_nocciole: 9.7, k_macadamia: 8.6, k_pecan: 9.6, k_brasile: 7.5, k_pistacchi: 10.6,
  k_arachidi: 8.4, k_burro_arachidi: 5.0, k_burro_mandorle: 10.0, k_chia: 34.4, k_lino: 27.3,
  k_semi_zucca: 6.0, k_cocco_rape: 16.3, k_farina_mandorle: 10.0, k_farina_cocco: 39.0, k_psillio: 85.0,
  k_shirataki: 3.0, k_cacao: 33.0
};
