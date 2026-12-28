// La copia sul telefono: IndexedDB con i dati (una voce) e le foto ridotte.
let aperto = null;
const apri = () => (aperto ||= new Promise((ok, no) => {
  const r = indexedDB.open('inventario', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('dati'); r.result.createObjectStore('foto'); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { aperto = null; no(r.error); };
}));

async function fai(archivio, modo, azione) {
  const t = (await apri()).transaction(archivio, modo);
  const r = azione(t.objectStore(archivio));
  return new Promise((ok, no) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); });
}

export const leggi = (archivio, chiave) => fai(archivio, 'readonly', (a) => a.get(chiave));
export const scrivi = (archivio, chiave, valore) => fai(archivio, 'readwrite', (a) => a.put(valore, chiave));
export const togli = (archivio, chiave) => fai(archivio, 'readwrite', (a) => a.delete(chiave));
export const chiavi = (archivio) => fai(archivio, 'readonly', (a) => a.getAllKeys());
export async function svuota() { for (const a of ['dati', 'foto']) await fai(a, 'readwrite', (x) => x.clear()); }
