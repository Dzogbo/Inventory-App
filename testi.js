// Testi dell'app nelle tre lingue. Stesse chiavi in ognuna: lo controlla tests/app.test.js.
export const TESTI = {
  it: {
    guida: 'Come creare un ID client Google', guida1: 'Nella Google Cloud Console crea un progetto e attiva Google Drive API e Google Sheets API (non serve la fatturazione).', guida2: 'In Google Auth Platform scegli pubblico «Esterno», lascia lo stato «Test» e aggiungi il tuo indirizzo come utente di test.', guida3: 'Crea un client OAuth di tipo «Applicazione web».', guida4: 'In «Origini JavaScript autorizzate» scrivi {0} senza barra finale.', guida5: 'Copia l\'ID client (il client secret non serve) e incollalo in Impostazioni.', console: 'Apri la Google Cloud Console', istruzioni: 'Istruzioni ufficiali di Google',
    lingua: 'Lingua', automatica: 'Come il telefono', inventario: 'Inventario', impostazioni: 'Impostazioni', oggetto: 'Oggetto', indietro: 'Indietro', aggiorna: 'Aggiorna', cerca: 'Cerca nome, marca, seriale…',
    unOggetto: '1 oggetto', nOggetti: '{0} oggetti', senzaLocale: 'Senza locale', nessuno: 'Nessun oggetto con “{0}”.', dentro: 'in {0}', vuoto: 'Qui non c\'è ancora nulla.', sparito: 'Questo oggetto non c\'è più.',
    copiaDel: 'Copia del {0}', offline: 'senza internet', esempio: 'Dati di esempio, inventati',
    scelta: 'La tua scelta', tenere: 'Tenere', spazzatura: 'Spazzatura', daDecidere: 'Da decidere', scelteSolo: 'La scelta resta su questo dispositivo: in Drive non cambia nulla.', sceltaPersa: 'Scelta non salvata: riprova.',
    accesso: 'Accesso a Google…', leggo: 'Leggo l\'inventario…', foto: 'Foto {0} di {1}…', aggiornatoSenza: 'Aggiornato, ma non ho potuto leggere: {0}.', nonAggiornato: 'Non aggiornato: {0}.', copiaPrecedente: 'Vedi la copia precedente.', sonoOffline: 'Senza internet: vedi la copia salvata.',
    fotoPerse: '{0} foto', exportHb: 'export di HouseBook', fotoHb: 'foto di HouseBook', elencoLocali: 'elenco dei locali',
    benvenuto: 'Su questo dispositivo non c\'è ancora una copia dell\'inventario.', scarica: 'Scarica da Drive', collega: 'Collega Google Drive', prova: 'Prova con dati di esempio',
    client: 'ID client Google', salva: 'Salva', clientErrato: 'L\'ID client finisce con .apps.googleusercontent.com', nonSalvato: 'Il browser non permette di salvare. Esci dalla navigazione in incognito o consenti i dati del sito.', salvato: 'Salvato. Ora tocca Aggiorna.', soloLettura: 'L\'app legge soltanto: non modifica né elimina nulla in Drive.',
    cancella: 'Cancella la copia da questo dispositivo', cancellaSicuro: 'Cancellare da questo dispositivo la copia e le scelte Tenere / Spazzatura? In Drive non cambia nulla.', cancellata: 'Copia e scelte cancellate da questo dispositivo.', aspetta: 'Aspetta la fine dell\'aggiornamento.',
    mancaLocale: 'Locale non indicato: nel gruppo Telegram scrivi /dove_{0}, poi tocca Aggiorna.',
    doppione: 'Possibile doppione: un altro oggetto ha la stessa marca e lo stesso numero di serie.', chiarire: 'Da chiarire', cartella: 'Apri la cartella in Drive', ricardo: 'Vedi su Ricardo', fotoN: 'Foto {0} di {1}',
    locale: 'Locale', posizione: 'Posizione', quantita: 'Quantità', marca: 'Marca', modello: 'Modello', seriale: 'Numero di serie', categoria: 'Categoria', condizione: 'Condizione', funziona: 'Funziona', misure: 'Misure', peso: 'Peso', prezzo: 'Prezzo', acquistato: 'Acquistato', garanzia: 'Garanzia', stima: 'Prezzo stimato', fonte: 'Registrato in', daVerificare: '{0} (IA, da verificare)',
    f_si: 'Sì', f_no: 'No', f_parziale: 'In parte', f_non_testato: 'Non testato', m_l: 'L', m_p: 'P', m_a: 'A',
    e_google: 'accesso Google non raggiungibile', e_negato: 'accesso negato', e_annullato: 'accesso annullato', e_finestra: 'la finestra di Google non si è aperta', e_drive: 'Drive risponde {0}', e_foglio: 'non trovo il foglio "Inventario Telegram" o "Home Inventory" in questo account', e_colonne: 'nel foglio del bot mancano le colonne: {0}', e_csv: 'il CSV di HouseBook ha un formato diverso',
  },
  en: {
    guida: 'How to create a Google client ID', guida1: 'In the Google Cloud Console create a project and enable the Google Drive API and the Google Sheets API (no billing needed).', guida2: 'In Google Auth Platform choose the External audience, leave it in Testing and add your own address as a test user.', guida3: 'Create an OAuth client of type Web application.', guida4: 'Under Authorized JavaScript origins enter {0} with no final slash.', guida5: 'Copy the client ID (you do not need the client secret) and paste it in Settings.', console: 'Open the Google Cloud Console', istruzioni: 'Google\'s official instructions',
    lingua: 'Language', automatica: 'Same as phone', inventario: 'Inventory', impostazioni: 'Settings', oggetto: 'Item', indietro: 'Back', aggiorna: 'Update', cerca: 'Search name, brand, serial…',
    unOggetto: '1 item', nOggetti: '{0} items', senzaLocale: 'No room', nessuno: 'No items matching “{0}”.', dentro: 'in {0}', vuoto: 'Nothing here yet.', sparito: 'This item no longer exists.',
    copiaDel: 'Copy from {0}', offline: 'offline', esempio: 'Made-up sample data',
    scelta: 'Your choice', tenere: 'Keep', spazzatura: 'Trash', daDecidere: 'Undecided', scelteSolo: 'Your choice stays on this device: nothing changes in Drive.', sceltaPersa: 'Choice not saved: try again.',
    accesso: 'Signing in to Google…', leggo: 'Reading the inventory…', foto: 'Photo {0} of {1}…', aggiornatoSenza: 'Updated, but I could not read: {0}.', nonAggiornato: 'Not updated: {0}.', copiaPrecedente: 'You are seeing the previous copy.', sonoOffline: 'Offline: you are seeing the saved copy.',
    fotoPerse: '{0} photos', exportHb: 'HouseBook export', fotoHb: 'HouseBook photos', elencoLocali: 'list of rooms',
    benvenuto: 'There is no copy of the inventory on this device yet.', scarica: 'Download from Drive', collega: 'Connect Google Drive', prova: 'Try with sample data',
    client: 'Google client ID', salva: 'Save', clientErrato: 'The client ID ends with .apps.googleusercontent.com', nonSalvato: 'The browser does not allow saving. Leave private browsing or allow site data.', salvato: 'Saved. Now tap Update.', soloLettura: 'The app only reads: it never changes or deletes anything in Drive.',
    cancella: 'Delete the copy from this device', cancellaSicuro: 'Delete the copy and your Keep / Trash choices from this device? Nothing changes in Drive.', cancellata: 'Copy and choices deleted from this device.', aspetta: 'Wait for the update to finish.',
    mancaLocale: 'No room yet: write /dove_{0} in the Telegram group, then tap Update.',
    doppione: 'Possible duplicate: another item has the same brand and serial number.', chiarire: 'To clarify', cartella: 'Open the folder in Drive', ricardo: 'View on Ricardo', fotoN: 'Photo {0} of {1}',
    locale: 'Room', posizione: 'Position', quantita: 'Quantity', marca: 'Brand', modello: 'Model', seriale: 'Serial number', categoria: 'Category', condizione: 'Condition', funziona: 'Works', misure: 'Size', peso: 'Weight', prezzo: 'Price', acquistato: 'Purchased', garanzia: 'Warranty', stima: 'Estimated price', fonte: 'Recorded in', daVerificare: '{0} (AI, to be checked)',
    f_si: 'Yes', f_no: 'No', f_parziale: 'Partly', f_non_testato: 'Not tested', m_l: 'W', m_p: 'D', m_a: 'H',
    e_google: 'Google sign-in is unreachable', e_negato: 'access denied', e_annullato: 'sign-in cancelled', e_finestra: 'the Google window did not open', e_drive: 'Drive answered {0}', e_foglio: 'I cannot find an "Inventario Telegram" or "Home Inventory" sheet in this account', e_colonne: 'the bot sheet is missing these columns: {0}', e_csv: 'the HouseBook CSV has a different format',
  },
  de: {
    guida: 'So erstellst du eine Google-Client-ID', guida1: 'Erstelle in der Google Cloud Console ein Projekt und aktiviere die Google Drive API und die Google Sheets API (keine Abrechnung nötig).', guida2: 'Wähle in Google Auth Platform die Zielgruppe «Extern», belasse den Status «Test» und füge deine Adresse als Testnutzer hinzu.', guida3: 'Erstelle einen OAuth-Client vom Typ «Webanwendung».', guida4: 'Trage unter «Autorisierte JavaScript-Quellen» {0} ohne Schrägstrich am Ende ein.', guida5: 'Kopiere die Client-ID (das Client-Secret brauchst du nicht) und füge sie in den Einstellungen ein.', console: 'Google Cloud Console öffnen', istruzioni: 'Offizielle Anleitung von Google',
    lingua: 'Sprache', automatica: 'Wie das Telefon', inventario: 'Inventar', impostazioni: 'Einstellungen', oggetto: 'Gegenstand', indietro: 'Zurück', aggiorna: 'Aktualisieren', cerca: 'Name, Marke, Seriennummer…',
    unOggetto: '1 Gegenstand', nOggetti: '{0} Gegenstände', senzaLocale: 'Ohne Raum', nessuno: 'Kein Gegenstand mit «{0}».', dentro: 'in {0}', vuoto: 'Hier ist noch nichts.', sparito: 'Diesen Gegenstand gibt es nicht mehr.',
    copiaDel: 'Kopie vom {0}', offline: 'offline', esempio: 'Erfundene Beispieldaten',
    scelta: 'Deine Wahl', tenere: 'Behalten', spazzatura: 'Abfall', daDecidere: 'Offen', scelteSolo: 'Die Wahl bleibt auf diesem Gerät: In Drive ändert sich nichts.', sceltaPersa: 'Wahl nicht gespeichert: Versuche es nochmals.',
    accesso: 'Anmeldung bei Google…', leggo: 'Inventar wird gelesen…', foto: 'Foto {0} von {1}…', aggiornatoSenza: 'Aktualisiert, aber nicht lesbar: {0}.', nonAggiornato: 'Nicht aktualisiert: {0}.', copiaPrecedente: 'Du siehst die vorherige Kopie.', sonoOffline: 'Offline: Du siehst die gespeicherte Kopie.',
    fotoPerse: '{0} Fotos', exportHb: 'HouseBook-Export', fotoHb: 'HouseBook-Fotos', elencoLocali: 'Liste der Räume',
    benvenuto: 'Auf diesem Gerät gibt es noch keine Kopie des Inventars.', scarica: 'Von Drive laden', collega: 'Google Drive verbinden', prova: 'Mit Beispieldaten ausprobieren',
    client: 'Google-Client-ID', salva: 'Speichern', clientErrato: 'Die Client-ID endet mit .apps.googleusercontent.com', nonSalvato: 'Der Browser erlaubt das Speichern nicht. Verlasse den privaten Modus oder erlaube Websitedaten.', salvato: 'Gespeichert. Tippe jetzt auf Aktualisieren.', soloLettura: 'Die App liest nur: Sie ändert oder löscht nichts in Drive.',
    cancella: 'Kopie von diesem Gerät löschen', cancellaSicuro: 'Die Kopie und deine Wahl Behalten / Abfall von diesem Gerät löschen? In Drive ändert sich nichts.', cancellata: 'Kopie und Wahl von diesem Gerät gelöscht.', aspetta: 'Warte, bis die Aktualisierung fertig ist.',
    mancaLocale: 'Noch kein Raum: Schreibe /dove_{0} in die Telegram-Gruppe und tippe dann auf Aktualisieren.',
    doppione: 'Mögliches Duplikat: Ein anderer Gegenstand hat dieselbe Marke und Seriennummer.', chiarire: 'Zu klären', cartella: 'Ordner in Drive öffnen', ricardo: 'Auf Ricardo ansehen', fotoN: 'Foto {0} von {1}',
    locale: 'Raum', posizione: 'Standort', quantita: 'Menge', marca: 'Marke', modello: 'Modell', seriale: 'Seriennummer', categoria: 'Kategorie', condizione: 'Zustand', funziona: 'Funktioniert', misure: 'Masse', peso: 'Gewicht', prezzo: 'Preis', acquistato: 'Gekauft', garanzia: 'Garantie', stima: 'Geschätzter Preis', fonte: 'Erfasst in', daVerificare: '{0} (KI, zu prüfen)',
    f_si: 'Ja', f_no: 'Nein', f_parziale: 'Teilweise', f_non_testato: 'Nicht getestet', m_l: 'B', m_p: 'T', m_a: 'H',
    e_google: 'Google-Anmeldung nicht erreichbar', e_negato: 'Zugriff verweigert', e_annullato: 'Anmeldung abgebrochen', e_finestra: 'Das Google-Fenster wurde nicht geöffnet', e_drive: 'Drive antwortet {0}', e_foglio: 'Die Tabelle "Inventario Telegram" oder "Home Inventory" fehlt in diesem Konto', e_colonne: 'In der Bot-Tabelle fehlen die Spalten: {0}', e_csv: 'Die HouseBook-CSV hat ein anderes Format',
  },
};
export const NOMI = { it: 'Italiano', en: 'English', de: 'Deutsch' };
export const ZONE = { it: 'it-CH', en: 'en-GB', de: 'de-CH' };

/** Lingua scelta, altrimenti la prima del dispositivo tra quelle disponibili, altrimenti italiano. */
export function scegliLingua(scelta, preferite) {
  return [scelta, ...preferite].map((x) => String(x || '').slice(0, 2).toLowerCase()).find((x) => TESTI[x]) || 'it';
}
export const traduci = (lingua, chiave, ...valori) => TESTI[lingua][chiave].replace(/\{(\d)\}/g, (_, i) => valori[i]);
