# Inventario di casa

Web app in sola lettura: mostra locali, contenitori, oggetti e foto di un inventario tenuto in Google
Drive, anche senza internet. Qui c'è solo il programma: nessun dato e nessuna chiave.

## Installazione (una volta)

1. **Indirizzo web.** In Settings → Pages scegli "Deploy from a branch", ramo `main`, cartella `/ (root)`.
   Con il piano gratuito di GitHub il repo deve essere pubblico.
   L'indirizzo è <https://dzogbo.github.io/Inventory-App/>.
2. **Drive API.** Su <https://console.cloud.google.com> scegli un progetto, meglio uno nuovo, e attiva
   **Google Drive API**. Non serve la fatturazione.
3. **Schermata di consenso** (Google Auth Platform): tipo **Esterno**, stato **Test**. Aggiungi tra gli
   utenti di test solo l'account che possiede i file in Drive.
4. **Client.** Crea un ID client OAuth di tipo **Applicazione web**. In "Origini JavaScript autorizzate"
   metti `https://dzogbo.github.io`, senza percorso né barra finale. Copia l'**ID client**: il client
   secret non serve e non va messo da nessuna parte.
5. **Telefono.** Apri l'indirizzo in Chrome, vai in Impostazioni, incolla l'ID client e tocca Aggiorna.
   Google avvisa che l'app non è verificata: è la tua. Poi menu ⋮ → Aggiungi a schermata Home.

## Limiti

- **Tenere / Spazzatura** si salva solo sul dispositivo, anche offline: non elimina nulla e non arriva in Drive.
  Si perde cancellando la copia o i dati di Chrome.
- Lingue: italiano, inglese, tedesco (Impostazioni). I testi degli oggetti restano nella lingua originale.
- Il permesso richiesto vale in lettura per tutto il Drive e dura circa un'ora; la copia sul dispositivo resta.
- La copia non è cifrata dall'app: la protegge il blocco del telefono.
- Una versione nuova del programma si vede alla seconda apertura.
