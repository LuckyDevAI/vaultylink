# Verifica finale (browser Playwright + test)
- [ ] Accesso: pulsanti Apple/Google visibili e configurati (o Apple nascosto con nota in roadmap), email con registrazione/recupero, passkey nascosta se non supportata.
- [ ] Primo accesso con utente temporaneo: consenso bloccante, poi tutorial; ricarica non li ripropone.
- [ ] Cambio lingua su 3 lingue incluso arabo (direzione RTL); test chiavi obbligatorie per le 30 lingue.
- [ ] Chatbot risponde (200) e il ticket viene salvato; nessun indirizzo email nel DOM (`rg "@" ` sui testi UI).
- [ ] Prezzo 19,90 €/anno e clausola no-rimborso in FAQ, consenso, acquisto, eliminazione.
- [ ] Utente normale riceve 403 dalle RPC admin; manager non può cambiare ruoli; ultimo admin non revocabile.
- [ ] Eliminazione account sull'utente temporaneo, poi verificata la sua assenza.
- [ ] Vista 390x844 senza overflow; build OK; test passati. Rimuovi i dati di prova.

## Verifica dei modelli della skill (non dell’app risultante)
Esegui il comando test del progetto con `--config .agents/skills/omni-standard/assets/vitest.config.ts`: controlla le regole OMNI. Verifica sintassi SQL e PL/pgSQL senza applicare lo schema al progetto che ospita la skill. La compilazione dei modelli non prova login, servizi esterni o store: i controlli sopra vanno eseguiti nel progetto destinatario dopo il collegamento reale.
