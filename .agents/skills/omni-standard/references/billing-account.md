# Abbonamento ed eliminazione account
- Piano standard: **19,90 €/anno — "Meno di un cappuccino al mese"** (~1,65 €/mese). Prova gratuita se il progetto la prevede (default 15 giorni) poi rinnovo automatico salvo disdetta.
- Logica stati in `src/lib/subscription.ts` con test (trial attiva/giorni rimasti, scaduta, attiva, rinnovo disattivato).
- Schermata acquisto: prezzo, durata, rinnovo automatico, come disdire, clausola no-rimborso, link Termini (EULA) e Privacy, "Ripristina acquisti" per build store.
- Pagamenti reali: web con Stripe o Paddle (chiedi all'utente, usa lo strumento di raccomandazione pagamenti); store con acquisti in-app nel guscio nativo. Finché non collegati, scrivi "pagamento in arrivo" senza simulare addebiti.
- La clausola no-rimborso non esclude diritti inderogabili del consumatore né rimborsi imposti dalla legge o dallo store; richiedi revisione legale prima di dichiarare conformità.
- Disattiva rinnovo ≠ elimina account: due azioni distinte e spiegate.
- `AccountCard` condivisa da Profilo e Impostazioni: "Elimina account" → dialog con avviso irreversibile + no rimborso → verifica sul server che l’account possa essere eliminato (inclusa protezione ultimo admin), gestisci cessazione/rinnovo col provider e spiega ogni limite → elimina file Storage dell'utente e dati locali → revoca sessioni (`signOut`) con JWT catturato prima → RPC `delete_own_account` → rimuovi biometria locale → torna alla home. Verifica con un utente temporaneo, mai con l'account reale.

- Il modello SQL non elimina file Storage né credenziali dei provider esterni da solo: implementa questi passaggi nel gestore autorizzato e verifica revoca token Apple e cancellazione dei dati secondo le policy vigenti. Non promettere di cancellare copie su altri dispositivi irraggiungibili o registri soggetti a conservazione legale.
