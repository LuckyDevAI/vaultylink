# Audit OMNI
- [x] Rimuovere dalla Home la frase "Useremo server europei..." e verificarne l'assenza su desktop e mobile; compilazione OK.
- [x] Controllare la conformità OMNI del codice e dello schema Cloud: esito parziale. Conservati prezzi Lifetime €49,90 e Cloud Sync €9,90/anno con 10 giorni gratuiti. Lacune principali: consenso versionato e tutorial, ticket con notifica al proprietario, eliminazione self-service, ruolo manager e protezione ultimo admin, audit amministrativo, 30 lingue complete, widget supporto globale, email aziendali ancora esposte e overflow mobile di /auth. 21 test superati; nessuna funzione o dato modificato durante l'audit.
- [ ] Verificare provider Apple/Google, acquisti, ripristino store, biometria nativa e flussi con account temporaneo: richiede configurazioni, credenziali/dispositivi e gli adeguamenti funzionali mancanti; nessuna integrazione simulata.

# Audit dipendenze e GitHub
- [x] Applicare soltanto aggiornamenti compatibili: Capacitor 8.4.3, React Router 6.30.6, vite-plugin-pwa 0.21.2, Vite 5.4.21, Vitest 3.2.7, PostCSS 8.5.23, typescript-eslint 8.75.0 e dipendenze indirette; nessun major forzato o modifica funzionale.
- [x] Ripetere gli audit e verificare compilazione, test e schermate: 21 test superati, build OK, Home/Sicurezza/Download/Supporto controllate senza errori console. Restano 14 avvisi nell’audit completo, inclusi quelli che richiedono major o una catena PWA non compatibile.
- [ ] Collegamento GitHub con nuovo repository: richiede l’azione del proprietario in Project settings → Git; verificare che sia il progetto desiderato, perché questo progetto è Vaulty Link e non Stress Room.

# Documentazione sicurezza
- [x] Sostituire la dicitura "Database in Unione Europea · Irlanda (eu-west-1)" con "Database in Unione Europea · Varie Nazioni (eu-west)" nella fonte condivisa, rigenerare il white paper come v3 (3 pagine, testo verificato senza tagli), aggiornare versione, data, percorso PDF e descrizione della privacy; home, /security e /privacy controllate su desktop e telefono senza "Irlanda", "eu-west-1", overflow o errori console.
- [x] Aggiornare sicurezza, Home, privacy e PDF v2 con regione database Irlanda (eu-west-1), distinguendo servizi esterni e certificazioni non verificate; quattro pagine PDF controllate senza tagli o sovrapposizioni, pagine e download verificati su desktop/telefono senza errori né overflow. Nessuna modifica alle protezioni o pubblicazione.
- [x] Creare PDF e /security con contenuto condiviso e limiti verificati: PDF di 3 pagine controllato integralmente, download e indice funzionanti, navigazione verificata, nessun errore pagina o overflow su telefono. Nessuna modifica alle protezioni e nessuna pubblicazione eseguita.

# Apertura Vault senza rete
- [x] Separare lo sblocco locale dalla verifica del piano: 7 test superati; preferito locale cifrato visibile con errore 500 e rete backend assente, senza sessione chiave recente e senza richieste ai dati cloud. Nessun dato reale modificato.

# Pagina Download
- [x] Collegare i quattro pacchetti GitHub v1.0.10, distinguere Mac Apple Silicon e Intel e aggiungere note di rilascio: quattro download completi verificati dal browser, archivi leggibili, note aperte correttamente e nessun errore causato dai clic. Pagina controllata su desktop e telefono; aggiornamento del sito pubblico da pubblicare.
- [x] Creare /download con collegamenti da intestazione e piè di pagina, rilevamento del sistema e installazione dal browser. Pacchetti e Microsoft Store indicati come non disponibili: la creazione dei pacchetti non fa parte del punto 3.
- [x] Verificare navigazione e visualizzazione su desktop e telefono: /download raggiungibile, finestra installazione funzionante, nessuna sovrapposizione o errore; installazione effettiva da verificare dopo pubblicazione.

# Solo Locale Lifetime
- [x] Rendere coerenti offerte e traduzioni IT/EN (fallback delle altre lingue): Lifetime locale a €49,90; Cloud Sync a €9,90/anno dopo 10 giorni gratuiti. Scheda pubblica verificata su desktop e telefono.
- [x] Bloccare le operazioni cloud dell’app per Lifetime e testare le regole: 16 test superati. Nessuna modifica a piani o dati esistenti; nessun acquisto eseguito. Account autenticato aperto, verifica delle offerte account non conclusa per mancato caricamento del piano.

# Reset archivio legacy
- [x] Sostituire il popup con una conferma nell’app: 3 test superati (RESET obbligatorio, annullamento, errore); anteprima senza errori. Cancellazione reale non eseguita per preservare i link; la sessione di verifica non mostra la migrazione.

# Aggiornamento email
- [x] Ripristinare testi e stile delle email di accesso.
- [x] Convertire gli invii di acquisto, scadenza e amministrazione.
- [x] Conservare lo storico degli esiti e registrare gli eventi email.
- [x] Verificare i nuovi invii con test simulati, rimuovere i vecchi file e lasciare il sito non pubblicato.

# Pie di pagina
- [x] Aggiungere "Apprentice.Technology" al copyright e la riga "Info: vaultylink@mailcripty.com" cliccabile, sia nel piè di pagina compatto sia in quello della landing page; verificato a schermo su desktop.
- [x] Rendere "Apprentice.Technology" un collegamento a https://apprentice.technology (nuova scheda) in entrambi i piè di pagina; apertura verificata.

# Prova Cloud Sync annuale
- [x] Aggiornare Cloud Sync a €9,90/anno: prezzo Stripe annuale verificato e 9 test superati; controllo visivo non concluso.
- [x] Attivare 10 giorni gratuiti e addebito annuale successivo salvo disdetta.
- [x] Riconoscere accesso in prova e disdetta, aggiornare offerta e account.
- [x] Verificare regole con 7 test e apertura Stripe autenticata: 10 giorni gratis, poi €9,91/anno.
- [ ] Verificare sottoscrizione completata, disdetta reale e primo addebito: richiede conferma di una sottoscrizione con metodo di pagamento; nessun acquisto eseguito durante i controlli.