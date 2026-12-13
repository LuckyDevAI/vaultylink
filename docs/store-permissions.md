# Vaulty Link — permessi e revisione store

## Permessi attualmente richiesti

- **Internet / rete:** necessari per account, Cloud Sync, pagamenti e assistenza. Non vengono richiesti per leggere il vault Solo Locale già presente sul dispositivo.
- **Biometria / passkey:** l'opzione viene mostrata soltanto quando il dispositivo dichiara un autenticatore di piattaforma. L'app spiega che serve a sbloccare il vault locale o ad accedere con una passkey verificata. Non vengono aggiunti permessi nativi se il guscio non usa un plugin biometrico dedicato.
- **File:** importazione ed esportazione avvengono solo dopo un'azione esplicita dell'utente.

Non sono richiesti fotocamera, microfono, posizione, contatti, notifiche o tracciamento pubblicitario.

## Testi da usare quando un guscio nativo abilita Face ID

In `ios/App/App/Info.plist`, soltanto se il guscio nativo integra realmente un plugin biometrico:

```xml
<key>NSFaceIDUsageDescription</key>
<string>Usa Face ID per sbloccare il tuo vault Vaulty Link su questo dispositivo.</string>
```

Su Android, il testo pre-autorizzazione nell'app deve spiegare: "Usa l'impronta o il riconoscimento del dispositivo per sbloccare Vaulty Link". Il permesso biometrico va aggiunto solo insieme al plugin effettivo.

## OAuth e deep link

La webapp usa un redirect HTTPS sulla stessa origine pubblica. I gusci Capacitor devono aprire l'accesso nel browser di sistema e registrare il ritorno deep link prima di dichiarare il flusso pronto. La configurazione del provider e il test su dispositivo sono obbligatori; il solo file di configurazione non dimostra che il ritorno funzioni.

## Acquisti

Il checkout web usa Stripe. Prima della distribuzione con acquisti digitali negli store, il guscio nativo deve collegare il sistema di billing richiesto dallo store e offrire un ripristino reale. Finché non è collegato, il pannello admin mostra "Non collegato" e nessun acquisto store viene simulato.

## Verifica esterna obbligatoria

Firma, pacchetti AAB/APK/IPA, permessi effettivi, schede privacy, account reviewer e approvazione vanno verificati nel progetto Capacitor esterno e sui rispettivi store. Queste note non costituiscono approvazione o conformità automatica.
