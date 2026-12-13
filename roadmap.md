# Adeguamento OMNI
- [x] Creare e verificare gli account dedicati approvati: cliente di prova gratuito, revisore Apple e tester Google Play con accesso Cloud di prova non associato a un pagamento; admin principale confermato admin.dev.ai@vaultylink.com. Tutte le password provate con accesso reale; consenso, tutorial, vault e divieto `/admin` verificati come cliente. Credenziali solo nel file riservato, mai nel codice o nella memoria.
- [x] Aggiornare lo Standard OMNI con richiesta preventiva dell'admin e procedura dei tre account QA/store, senza consensi precompilati o ruoli amministrativi sui revisori.
- [ ] Inserire le credenziali Apple e Google nelle rispettive aree private di revisione e verificare l'esito sugli store: richiede accesso ad App Store Connect e Play Console; nessuna approvazione simulata.
- [x] Applicare 30 lingue con RTL, accesso Apple/Google/email, password robusta, recupero e passkey server-side; mantenere separato lo sblocco biometrico locale. Pagine pubbliche e primo accesso verificati nel browser.
- [x] Aggiungere consenso bloccante versionato, tutorial iniziale rieseguibile e spiegazione pubblica in quattro passaggi.
- [x] Aggiungere chat AI pubblica con Stop, FAQ e ticket con notifica al proprietario; rimuovere email aziendali dall’interfaccia. Risposta streaming, ticket e notifica verificati.
- [x] Completare `/admin` con ruoli admin/manager, utenti, piani, ticket, audit e impostazioni; proteggere l’ultimo admin e limitare il manager a lettura e gestione ticket. Accesso negato agli utenti normali e flusso manager verificati.
- [x] Aggiungere eliminazione self-service con doppia avvertenza bilingue no-rimborso; account temporaneo e dati associati eliminati e verificati a zero. Nessun account reale modificato.
- [ ] Verificare con credenziali e dispositivi reali provider Apple/Google, passkey su hardware, acquisti e ripristino store, biometria nativa e deep link dei pacchetti: non simulati nell’anteprima. La protezione dell’ultimo admin richiede una prova dedicata senza rimuovere amministratori reali.

# Audit dipendenze e GitHub
- [x] Applicare soltanto aggiornamenti compatibili: Capacitor 8.4.3, React Router 6.30.6, vite-plugin-pwa 0.21.2, Vite 5.4.21, Vitest 3.2.7, PostCSS 8.5.23, typescript-eslint 8.75.0 e dipendenze indirette; nessun major forzato o modifica funzionale.
- [x] Ripetere gli audit e verificare compilazione, test e schermate: 21 test superati, build OK, Home/Sicurezza/Download/Supporto controllate senza errori console. Restano 14 avvisi nell’audit completo, inclusi quelli che richiedono major o una catena PWA non compatibile.
- [ ] Collegamento GitHub con nuovo repository: richiede l’azione del proprietario in Project settings → Git; verificare che sia il progetto desiderato, perché questo progetto è Vaulty Link e non Stress Room.

# Documentazione sicurezza
- [x] Allineare il white paper alla versione 4.0 e al supporto tramite ticket: PDF di 3 pagine controllato integralmente, senza indirizzi email aziendali; copia disponibile nei File.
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
- [x] Collegare "Apprentice.Technology" a https://apprentice.technology e sostituire le email aziendali con la pagina Supporto e ticket.

# Prova Cloud Sync annuale
- [x] Aggiornare Cloud Sync a €9,90/anno: prezzo Stripe annuale verificato e 9 test superati; controllo visivo non concluso.
- [x] Attivare 10 giorni gratuiti e addebito annuale successivo salvo disdetta.
- [x] Riconoscere accesso in prova e disdetta, aggiornare offerta e account.
- [x] Verificare regole con 7 test e apertura Stripe autenticata: 10 giorni gratis, poi €9,91/anno.
- [ ] Verificare sottoscrizione completata, disdetta reale e primo addebito: richiede conferma di una sottoscrizione con metodo di pagamento; nessun acquisto eseguito durante i controlli.