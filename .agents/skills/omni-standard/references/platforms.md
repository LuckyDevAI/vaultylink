# Pronto per gli store
- Lovable pubblica la webapp; il pacchetto nativo si crea fuori da Lovable avvolgendo l'URL pubblicato con Capacitor (iOS/Android), Electron o Tauri (Windows/macOS/Linux), oppure PWA (skill `pwa`). Dillo chiaramente all'utente.
- Layout responsive, `viewport-fit=cover`, `env(safe-area-inset-*)` per barre in alto/basso, nessun hover indispensabile, tap ≥44 px.
- `manifest.webmanifest` con nome, colori, icone 192/512 e maskable; favicon coerente col logo.
- Deep link/OAuth: redirect sullo stesso dominio pubblicato; nel guscio nativo usare browser di sistema per OAuth.
- Permessi (fotocamera, microfono, notifiche, biometria, posizione): spiegazione nell'app prima della richiesta di sistema; testi Info.plist/Android pronti in `docs/store-permissions.md`.
- Nessun tracciamento pubblicitario non dichiarato; banner cookie solo se servono analytics/ads (skill `lovable-cookie-consent-banner`).
- Per la revisione Apple usa la skill `apple-developer-ios-review`.
