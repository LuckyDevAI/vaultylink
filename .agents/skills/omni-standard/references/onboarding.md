# Primo avvio: un unico cancello (`AccessGate`) attorno all'area protetta
Ordine: sblocco biometrico (se attivo sul dispositivo) → consenso bloccante → tutorial.

Consenso (al primo accesso con qualsiasi metodo):
- Modale non chiudibile, checkbox non pre-spuntata, link a Termini e Privacy (IT/EN, leggibili senza login a `/legal`).
- Testo IT: "Accetto Termini e Condizioni e Privacy Policy, e prendo atto che l'eliminazione dell'account è definitiva e non dà diritto ad alcun rimborso, né totale né parziale, dell'abbonamento in corso."
- Testo EN: "I accept the Terms and Conditions and Privacy Policy, and I acknowledge that deleting my account is permanent and does not entitle me to any full or partial refund of the current subscription."
- Salva `terms_accepted`, `no_refund_policy_accepted`, `terms_accepted_at`, `terms_version`; poi `start_trial()`. Se cambia `terms_version` richiedi di nuovo il consenso.

Tutorial: 4–6 passaggi (benvenuto, funzioni principali, privacy, abbonamento/prova, dove trovare l'aiuto), Avanti/Indietro/Salta, indicatore di avanzamento, salva `onboarding_completed`; riapribile da Impostazioni → "Rivedi tutorial".
Per i non utenti: sezione "Come funziona" in landing + chatbot accessibile anche senza login.
