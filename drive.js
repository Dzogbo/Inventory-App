// Accesso a Google Drive in sola lettura. Il permesso resta in memoria e dura circa un'ora.
const API = 'https://www.googleapis.com/drive/v3/files';
let permesso = null; // { token, scade }

/** Va caricato prima del tocco su "Aggiorna", altrimenti il browser blocca la finestra di Google. */
export function preparaAccesso() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = ok;
    s.onerror = () => { s.remove(); no(new Error('accesso Google non raggiungibile')); };
    document.head.append(s);
  });
}

export async function accedi(clientId) {
  if (permesso && permesso.scade > Date.now()) return;
  await preparaAccesso();
  permesso = await new Promise((ok, no) => {
    google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: 'https://www.googleapis.com/auth/drive.readonly',
      callback: (r) => (r.access_token ? ok({ token: r.access_token, scade: Date.now() + (Number(r.expires_in) - 60) * 1000 }) : no(new Error('accesso negato'))),
      error_callback: (e) => no(new Error(e.type === 'popup_closed' ? 'accesso annullato' : 'la finestra di Google non si è aperta')),
    }).requestAccessToken({ prompt: '' });
  });
}

async function chiama(percorso, parametri) {
  const r = await fetch(API + percorso + '?' + new URLSearchParams(parametri), { headers: { Authorization: 'Bearer ' + permesso.token } });
  if (r.status === 401) permesso = null;
  if (!r.ok) throw new Error('Drive risponde ' + r.status);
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

export const scarica = (id) => chiama('/' + encodeURIComponent(id), { alt: 'media' });
export const foglioCsv = (id) => chiama('/' + encodeURIComponent(id) + '/export', { mimeType: 'text/csv' });
