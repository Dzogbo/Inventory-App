import { cerca, componi, daBot, daHousebook, piano } from './dati.js';
import * as drive from './drive.js';
import * as copia from './copia.js';

const $ = (id) => document.getElementById(id);
const SENZA = 'Senza locale';
const LATO_FOTO = 1280;
let dati = null; // { luoghi, oggetti, foto: { cartella: [id] }, aggiornato }
let occupato = false;
let indirizzi = []; // URL delle foto mostrate, da liberare al cambio di pagina
let giro = 0;

/** Crea un elemento. I testi passano solo da textContent: nel foglio scrivono anche altri. */
function el(tag, attributi = {}, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attributi)) if (v !== undefined && v !== false) k in e ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...figli.flat().filter((f) => f !== null && f !== undefined && f !== '' && f !== false));
  return e;
}

// ---- Aggiornamento da Drive ----

async function aggiorna() {
  if (occupato) return;
  const clientId = localStorage.getItem('clientId');
  if (!clientId) { location.hash = '#/impostazioni'; return; }
  if (!navigator.onLine) return avviso('Senza internet: vedi la copia salvata.');
  occupato = true;
  $('aggiorna').disabled = true;
  try {
    avviso('Accesso a Google…');
    await drive.accedi(clientId);
    avviso('Leggo l\'inventario…');
    const note = [];
    const [foglio] = await drive.elenca("name = 'Inventario Telegram' and mimeType = 'application/vnd.google-apps.spreadsheet'");
    if (!foglio) throw new Error('non trovo il foglio "Inventario Telegram" in questo account');
    const bot = daBot(await (await drive.foglioCsv(foglio.id)).text());
    const housebook = await facoltativo(note, 'export di HouseBook', async () => {
      const [file] = await drive.elenca("name contains 'HouseBook_My House' and mimeType = 'text/csv'");
      return file && daHousebook(await (await drive.scarica(file.id)).text());
    });
    const stanze = await facoltativo(note, 'elenco dei locali', async () => {
      for (const f of (await drive.elenca("name = 'data.json'")).slice(0, 10)) {
        const j = await (await drive.scarica(f.id)).json().catch(() => null);
        if (j?.houseName && Array.isArray(j.rooms)) return j.rooms.map((s) => String(s.name || ''));
      }
    });
    const nuovi = { ...componi({ bot, housebook, stanze }), foto: await elencoFoto(bot), aggiornato: Date.now() };
    await copia.scrivi('dati', 'tutto', nuovi); // fino a qui la copia precedente resta intatta
    dati = nuovi;
    mostra();
    const perse = await scaricaFoto(Object.values(nuovi.foto).flat());
    if (perse) note.push(perse + ' foto');
    mostra();
    avviso(note.length ? 'Aggiornato, ma non ho potuto leggere: ' + note.join(', ') + '.' : 'Aggiornato.');
  } catch (e) {
    console.error(e);
    avviso('Non aggiornato: ' + e.message + '.' + (dati ? ' Vedi la copia precedente.' : ''));
  } finally {
    occupato = false;
    $('aggiorna').disabled = false;
  }
}

async function facoltativo(note, nome, azione) {
  try { return (await azione()) || undefined; } catch (e) { console.error(e); note.push(nome); }
}

async function elencoFoto(bot) {
  const cartelle = bot.map((o) => o.cartella).filter(Boolean);
  const foto = {};
  for (let i = 0; i < cartelle.length; i += 20) {
    const file = await drive.elenca("mimeType contains 'image/' and (" + cartelle.slice(i, i + 20).map((c) => "'" + c + "' in parents").join(' or ') + ')');
    for (const f of file.sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true }))) (foto[f.parents[0]] ||= []).push(f.id);
  }
  return foto;
}

/** Scarica solo le foto nuove e toglie quelle non piu' usate. Restituisce quante non sono riuscite. */
async function scaricaFoto(ids) {
  const presenti = new Set(await copia.chiavi('foto'));
  for (const id of presenti) if (!ids.includes(id)) await copia.togli('foto', id);
  const mancano = ids.filter((id) => !presenti.has(id));
  let perse = 0, fatte = 0;
  const coda = [...mancano];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let id; (id = coda.shift());) {
      try { await copia.scrivi('foto', id, await riduci(await (await drive.scarica(id)).blob())); } catch (e) { console.error(id, e); perse++; }
      avviso('Foto ' + ++fatte + ' di ' + mancano.length + '…');
    }
  }));
  return perse;
}

async function riduci(blob) {
  const b = await createImageBitmap(blob);
  const scala = Math.min(1, LATO_FOTO / Math.max(b.width, b.height));
  const tela = el('canvas', { width: Math.round(b.width * scala), height: Math.round(b.height * scala) });
  tela.getContext('2d').drawImage(b, 0, 0, tela.width, tela.height);
  b.close();
  return new Promise((ok, no) => tela.toBlob((x) => (x ? ok(x) : no(new Error('foto non convertita'))), 'image/jpeg', 0.8));
}

// ---- Pagine ----

function mostra() {
  const mio = ++giro;
  indirizzi.forEach(URL.revokeObjectURL);
  indirizzi = [];
  const [, tipo, resto] = /^#\/(\w+)(?:\/(.*))?$/.exec(location.hash) || [];
  const arg = resto ? decodeURIComponent(resto) : '';
  const testo = $('cerca').value;
  const casa = !tipo;
  $('indietro').hidden = casa;
  $('barra').hidden = !casa || !dati;
  let titolo = 'Inventario', corpo;
  if (tipo === 'impostazioni') [titolo, corpo] = ['Impostazioni', impostazioni()];
  else if (!dati) corpo = benvenuto();
  else if (tipo === 'luogo') [titolo, corpo] = [arg.split(' > ').pop(), luogo(arg)];
  else if (tipo === 'oggetto') {
    const o = dati.oggetti.find((x) => x.chiave === arg);
    [titolo, corpo] = o ? [o.nome, oggetto(o)] : ['Oggetto', [el('p', { className: 'vuoto' }, 'Questo oggetto non c\'è più.')]];
  } else corpo = testo.trim() ? risultati(testo) : locali();
  $('titolo').textContent = titolo;
  document.title = titolo;
  $('pagina').replaceChildren(...corpo);
  $('quando').textContent = dati ? 'Copia del ' + new Date(dati.aggiornato).toLocaleString('it-CH', { dateStyle: 'medium', timeStyle: 'short' }) + (navigator.onLine ? '' : ' · senza internet') : '';
  caricaImmagini(mio);
}

const conta = (n) => n + (n === 1 ? ' oggetto' : ' oggetti');
const dentro = (l) => dati.oggetti.filter((o) => (l === SENZA ? !o.luogo : o.luogo === l || o.luogo.startsWith(l + ' > ')));

function rigaLuogo(l) {
  return el('li', {}, el('a', { href: '#/luogo/' + encodeURIComponent(l), className: 'luogo' }, el('span', {}, l.split(' > ').pop()), el('small', {}, conta(dentro(l).length))));
}

function rigaOggetto(o, conLuogo) {
  const foto = dati.foto[o.cartella]?.[0];
  return el('li', {}, el('a', { href: '#/oggetto/' + encodeURIComponent(o.chiave), className: 'oggetto' },
    foto ? el('img', { alt: '', 'data-foto': foto }) : el('span', { className: 'senzafoto', 'aria-hidden': 'true' }, o.nome.slice(0, 1).toUpperCase()),
    el('span', {}, el('b', {}, o.nome), el('small', {}, [[o.marca, o.modello].filter(Boolean).join(' '), Number(o.quantita) > 1 && '× ' + o.quantita, conLuogo && (o.luogo || SENZA)].filter(Boolean).join(' · ')))));
}

function locali() {
  const stanze = dati.luoghi.filter((l) => !l.includes(' > '));
  if (dentro(SENZA).length) stanze.push(SENZA);
  return [el('p', { className: 'conto' }, conta(dati.oggetti.length)), el('ul', {}, stanze.map(rigaLuogo))];
}

function risultati(testo) {
  const trovati = cerca(dati.oggetti, testo);
  return [el('p', { className: 'conto' }, trovati.length ? conta(trovati.length) : 'Nessun oggetto con “' + testo.trim() + '”.'), el('ul', {}, trovati.map((o) => rigaOggetto(o, true)))];
}

function luogo(l) {
  const contenitori = dati.luoghi.filter((x) => x.startsWith(l + ' > ') && !x.slice(l.length + 3).includes(' > '));
  const qui = dati.oggetti.filter((o) => (l === SENZA ? !o.luogo : o.luogo === l));
  return [l.includes(' > ') && el('p', { className: 'conto' }, 'in ' + l.split(' > ').slice(0, -1).join(' › ')),
    contenitori.length > 0 && el('ul', {}, contenitori.map(rigaLuogo)),
    qui.length > 0 && el('ul', {}, qui.map((o) => rigaOggetto(o))),
    !contenitori.length && !qui.length && el('p', { className: 'vuoto' }, 'Qui non c\'è ancora nulla.')].filter(Boolean);
}

function oggetto(o) {
  const foto = dati.foto[o.cartella] || [];
  const campi = [['Locale', o.luogo.replaceAll(' > ', ' › ')], ['Posizione', piano(o.posizione) !== piano(o.luogo) && o.fonte === 'Telegram' && o.posizione], ['Quantità', o.quantita], ['Marca', o.marca], ['Modello', o.modello],
    ['Numero di serie', o.seriale], ['Categoria', o.categoria], ['Condizione', o.condizione], ['Funziona', o.funziona], ['Misure', o.misure], ['Peso', o.peso],
    ['Prezzo', o.prezzo], ['Acquistato', o.acquistato], ['Garanzia', o.garanzia], ['Prezzo stimato', o.stima], ['Registrato in', o.fonte + (o.codice ? ' · ' + o.codice : '')]].filter(([, v]) => v);
  const esterno = (href, t) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, t);
  return [foto.length > 0 && el('div', { className: 'foto', tabIndex: 0, role: 'group', ariaLabel: foto.length + ' foto' }, foto.map((id, i) => el('img', { alt: 'Foto ' + (i + 1) + ' di ' + foto.length, 'data-foto': id }))),
    o.doppione && el('p', { className: 'nota' }, 'Possibile doppione: un altro oggetto ha la stessa marca e lo stesso numero di serie.'),
    o.descrizione.length > 0 && el('ul', { className: 'punti' }, o.descrizione.map((x) => el('li', {}, x))),
    el('dl', {}, campi.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])),
    o.chiarire?.length > 0 && el('section', {}, el('h2', {}, 'Da chiarire'), el('ul', { className: 'punti' }, o.chiarire.map((x) => el('li', {}, x)))),
    el('p', { className: 'link' }, o.cartella && esterno('https://drive.google.com/drive/folders/' + o.cartella, 'Apri la cartella in Drive'), o.link && esterno(o.link, 'Vedi su Ricardo'))].filter(Boolean);
}

function benvenuto() {
  return [el('div', { className: 'vuoto' }, el('p', {}, 'Su questo dispositivo non c\'è ancora una copia dell\'inventario.'),
    localStorage.getItem('clientId') ? el('button', { onclick: aggiorna }, 'Scarica da Drive') : el('a', { href: '#/impostazioni' }, 'Collega Google Drive'))];
}

function impostazioni() {
  const campo = el('input', { id: 'client', value: localStorage.getItem('clientId') || '', placeholder: '….apps.googleusercontent.com', autocomplete: 'off', spellcheck: false });
  const salva = (e) => {
    e.preventDefault();
    const v = campo.value.trim();
    if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(v)) return avviso('L\'ID client finisce con .apps.googleusercontent.com');
    localStorage.setItem('clientId', v);
    drive.preparaAccesso().catch(() => {});
    avviso('Salvato. Ora tocca Aggiorna.');
    location.hash = '#/';
  };
  const cancella = async () => {
    if (occupato) return avviso('Aspetta la fine dell\'aggiornamento.');
    if (!confirm('Cancellare la copia da questo dispositivo? In Drive non cambia nulla.')) return;
    await copia.svuota();
    dati = null;
    avviso('Copia cancellata da questo dispositivo.');
    location.hash = '#/';
  };
  return [el('form', { onsubmit: salva }, el('label', { htmlFor: 'client' }, 'ID client Google'), campo, el('button', {}, 'Salva')),
    el('p', {}, 'L\'app legge soltanto: non modifica né elimina nulla in Drive.'),
    dati && el('button', { className: 'secondario', onclick: cancella }, 'Cancella la copia da questo dispositivo')].filter(Boolean);
}

async function caricaImmagini(mio) {
  for (const img of document.querySelectorAll('img[data-foto]')) {
    const blob = await copia.leggi('foto', img.dataset.foto).catch(() => null);
    if (mio !== giro) return;
    if (!blob) { img.classList.add('manca'); continue; }
    const url = URL.createObjectURL(blob);
    indirizzi.push(url);
    img.src = url;
  }
}

function avviso(testo) { $('avviso').textContent = testo; }

$('aggiorna').onclick = aggiorna;
$('indietro').onclick = () => (history.length > 1 ? history.back() : (location.hash = '#/'));
$('cerca').oninput = mostra;
addEventListener('hashchange', () => { mostra(); scrollTo(0, 0); });
addEventListener('online', () => { mostra(); if (localStorage.getItem('clientId')) drive.preparaAccesso().catch(() => {}); });
addEventListener('offline', mostra);

dati = (await copia.leggi('dati', 'tutto').catch(() => null)) || null;
mostra();
navigator.serviceWorker?.register('./sw.js').catch(console.error);
navigator.storage?.persist?.(); // chiede al browser di non buttare la copia quando manca spazio
if (navigator.onLine && localStorage.getItem('clientId')) drive.preparaAccesso().catch(() => {});
