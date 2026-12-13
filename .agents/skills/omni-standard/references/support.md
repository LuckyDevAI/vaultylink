# Chatbot di assistenza e spiegazione
- Pulsante flottante "?" in basso a destra su tutte le pagine (anche landing e accesso), safe-area su mobile.
- Schede: Chat · FAQ · Contatta l'assistenza.
- Edge function `help-assistant` con AI Gateway SDK (`@lovable.dev/ai-gateway`, leggi la guida `ai-gateway-sdk` con knowledge search), risposta in streaming, input validato con Zod, `lang` dell'utente, prompt di sistema con: descrizione completa dell'app, piani e prezzo, privacy, come eliminare l'account, clausola no-rimborso IT+EN, divieto di inventare funzioni o indirizzi email. Gestisci 429/402 con messaggio e invito al ticket.
- FAQ obbligatoria: "Posso eliminare l'account?" → "Sì, in Impostazioni > Account. L'eliminazione è immediata e irreversibile e NON dà diritto ad alcun rimborso, né totale né parziale. / Deleting your account is immediate and irreversible and does NOT entitle you to any full or partial refund."
- Modulo ticket: Nome, Come ricontattarti (facoltativo, mai mostrato pubblicamente), Categoria (generale, account, abbonamento, privacy, tecnico), Oggetto, Messaggio, piattaforma rilevata; insert in `support_tickets`; conferma a schermo.
- Notifica al proprietario dei nuovi ticket: segui la skill `lead-capture-forms`.
- Nessun indirizzo email in chiaro in interfaccia, footer, FAQ, prompt o risposte.
