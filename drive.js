// Accesso a Google Drive in sola lettura: le modifiche si chiedono al bot, che le scrive nel foglio. Il permesso resta in memoria e dura circa un'ora.
import { Errore } from './dati.js';

const API = 'https://www.googleapis.com/drive/v3/files';
let permesso = null; // { token, scade }

/** Va caricato prima del tocco su "Aggiorna", altrimenti il browser blocca la finestra di Google. */
export function preparaAccesso() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = ok;
    s.onerror = () => { s.remove(); no(new Errore('e_google')); };
    document.head.append(s);
  });
}

export async function accedi(clientId) {
  if (permesso && permesso.scade > Date.now()) return;
  await preparaAccesso();
  permesso = await new Promise((ok, no) => {
    google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: 'https://www.googleapis.com/auth/drive.readonly',
      callback: (r) => (r.access_token ? ok({ token: r.access_token, scade: Date.now() + (Number(r.expires_in) - 60) * 1000 }) : no(new Errore('e_negato'))),
      error_callback: (e) => no(new Errore(e.type === 'popup_closed' ? 'e_annullato' : 'e_finestra')),
    }).requestAccessToken({ prompt: '' });
  });
}

async function chiama(percorso, parametri) {
  const r = await fetch(API + percorso + '?' + new URLSearchParams(parametri), { headers: { Authorization: 'Bearer ' + permesso.token } });
  if (r.status === 401) permesso = null;
  if (!r.ok) throw new Errore('e_drive', r.status);
  return r;
}

export async function elenca(q) {
  const file = [];
  let pagina = '';
  do {
    const r = await (await chiama('', { q: '(' + q + ') and trashed = false', orderBy: 'modifiedTime desc', pageSize: 200,
      fields: 'nextPageToken,files(id,name,mimeType,parents,modifiedTime)', ...(pagina && { pageToken: pagina }) })).json();
    file.push(...r.files);
    pagina = r.nextPageToken;
  } while (pagina);
  return file;
}

/** Righe di una scheda del foglio. Serve la Google Sheets API, attiva nello stesso progetto del client. */
export async function scheda(id, nome) {
  const r = await fetch('https://sheets.googleapis.com/v4/spreadsheets/' + encodeURIComponent(id) + '/values/' + encodeURIComponent(nome),
    { headers: { Authorization: 'Bearer ' + permesso.token } });
  if (!r.ok) throw new Errore('e_drive', r.status);
  return (await r.json()).values || [];
}

export const scarica = (id) => chiama('/' + encodeURIComponent(id), { alt: 'media' });
export const foglioCsv = (id) => chiama('/' + encodeURIComponent(id) + '/export', { mimeType: 'text/csv' });

/** Manda una modifica al bot (doPost in telegram/Codice.gs). Testo semplice: Apps Script non risponde alle richieste CORS preliminari. */
export async function chiediBot(url, richiesta) {
  let esito;
  try {
    const r = await fetch(url, { method: 'POST', credentials: 'omit', body: JSON.stringify({ ...richiesta, token: permesso.token }), signal: AbortSignal.timeout(60000) });
    esito = await r.json();
  } catch (e) { console.error(e); throw new Errore('b_rete'); }
  if (esito.errore === 'token') permesso = null;
  if (esito.errore) throw new Errore(['token', 'accesso', 'pubblico', 'dati', 'sparito', 'luogo', 'lungo'].includes(esito.errore) ? 'b_' + esito.errore : 'b_guasto');
  return esito;
}
