# Dashboard /admin (stile TopTickets / Gemello AGI)
Ruoli: **admin** (tutto, nomina/revoca admin e manager), **manager** (panoramica, utenti in sola lettura, abbonamenti in lettura, ticket: assegna e cambia stato), **user**.

- `useRoles()` hook: `has_role`/`is_staff` via RPC dopo `supabase.auth.getUser()`; serve solo per mostrare menu. L'autorizzazione vera è nelle RPC security definer.
- Route `/admin` dentro la route protetta; non staff → schermata "Accesso riservato". Voce menu e icona solo per staff.
- Sezioni (tab con stato nell'URL):
  1. Panoramica: utenti totali, nuovi 7/30 gg, abbonamenti attivi/prova/scaduti, ticket aperti, grafico iscrizioni (recharts).
  2. Utenti e ruoli: ricerca, paginazione 25, badge ruolo; admin vede "Rendi manager", "Rendi admin", "Revoca" con conferma; revoca ultimo admin disabilitata (`canRevokeAdmin` con test) e rifiutata dal server.
  3. Abbonamenti: stato, scadenza prova, rinnovo.
  4. Assistenza: elenco ticket, filtro stato, dettaglio, cambio stato con `staff_update_ticket`; contatto di risposta oscurato salvo azione esplicita.
  5. Registro azioni: `admin_audit_log` (solo admin).
  6. Impostazioni: stato integrazioni (pagamenti, email, Apple), mostrate come "non collegato" se mancanti; mai segreti in chiaro.
- Mobile: tabelle diventano card, nessuno scorrimento orizzontale a 390 px.
- Primo admin: chiedi all'utente l'indirizzo; se non registrato, aspetta la registrazione e poi assegna via SQL. Mai auto-promozione dal browser.
- Dati sensibili del progetto (es. clinici) esclusi dalla dashboard se la memoria del progetto lo stabilisce.
