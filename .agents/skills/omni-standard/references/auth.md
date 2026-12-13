# Accesso a 4 vie
- Pulsanti nell'ordine: **Continua con Apple** (nero, logo Apple ufficiale), **Continua con Google** (bianco, "G" multicolore), poi email+password, poi "Accedi con passkey" se supportato. Stessa dimensione e rilievo (Apple 4.8). Leggi le skill `apple-sign-in-button` e `google-sign-in-button`.
- Configura Google e Apple con lo strumento di configurazione social del backend nello stesso turno. Se Apple gestito non è disponibile, il pulsante resta solo quando le credenziali Apple Developer (Services ID, Team ID, Key ID, chiave .p8) sono configurate; altrimenti se non disponibile segnala lo stato reale, non offrire un pulsante inutilizzabile, e annota la richiesta nella roadmap. Mai un pulsante che fallisce.
- `redirect_uri`: `window.location.origin`; dopo la sessione naviga al percorso salvato.
- Email: registrazione con conferma email, regola password (≥8, lettera+numero), mostra/nascondi, "Password dimenticata?" → `resetPasswordForEmail` con redirect a `/reset-password` (pagina pubblica con `updateUser`).
- Biometria/Passkey (WebAuthn): `PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()`; se false nascondi l'opzione senza errori.
  - Sblocco rapido sul dispositivo: `navigator.credentials.create` con `authenticatorAttachment: "platform"`, `userVerification: "required"`, rp.id = hostname; memorizza solo l'id credenziale per utente sul dispositivo; all'avvio `credentials.get` prima di mostrare l'app, con "Esci e accedi in altro modo".
  - Login passkey senza password richiede verifica lato server (edge function con challenge monouso salvata e verifica firma, es. `@simplewebauthn/server`) e tabella `user_passkeys`. Non emettere sessioni senza verifica crittografica.
  - Capacitor nativo: Face ID/impronta tramite plugin biometrico nel progetto esterno; in Info.plist `NSFaceIDUsageDescription` con spiegazione chiara.
- Il pulsante "Esci" revoca la sessione; all'eliminazione account rimuovi anche la credenziale biometrica locale.
