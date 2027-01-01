import { NOMI, ZONE, scegliLingua, traduci } from './testi.js';
import { esempio } from './esempio.js';
import { Errore, aCampi, cambiati, cerca, componi, conCampi, conFoto, daApp, daBot, daHousebook, daLuoghi, piano } from './dati.js';
import * as drive from './drive.js';
import * as copia from './copia.js';

const $ = (id) => document.getElementById(id);
const SENZA = '-'; // nell'indirizzo: oggetti senza locale
const VERSIONE_DATI = 2; // da cambiare quando cambiano i campi salvati: una copia diversa va riscaricata
const LATO_FOTO = 1280;
let dati = null; // { luoghi, oggetti, foto: { chiave dell'oggetto: [id] }, fotoLuoghi: { luogo: id }, aggiornato }
let scelte = {}; // chiave dell'oggetto: 'tenere' o 'spazzatura'
let finti = false; // dati di esempio: non si salva nulla
let lingua = 'it';
let occupato = false;
let indirizzi = []; // URL delle foto mostrate, da liberare al cambio di pagina
let giro = 0;
let modulo = null; // { pagina, corpo }: il modulo aperto, da non ricreare mentre si scrive

const t = (chiave, ...valori) => traduci(lingua, chiave, ...valori);
const spiega = (e) => (e instanceof Errore ? t(e.chiave, ...e.valori) : e.message);
const nomeLuogo = (l) => (l === SENZA || !l ? t('senzaLocale') : l);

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
  if (!navigator.onLine) return avviso(t('sonoOffline'));
  occupato = true;
  $('aggiorna').disabled = true;
  try {
    avviso(t('accesso'));
    await drive.accedi(clientId);
    avviso(t('leggo'));
    const note = [];
    const fogli = await drive.elenca("(name = 'Inventario Telegram' or name = 'Home Inventory') and mimeType = 'application/vnd.google-apps.spreadsheet'");
    const foglio = fogli.find((f) => f.name === 'Inventario Telegram') || fogli[0];
    if (!foglio) throw new Errore('e_foglio');
    const bot = daBot(await (await drive.foglioCsv(foglio.id)).text());
    // Dopo l'importazione nel foglio del bot (righe con autore HouseBook) le vecchie fonti darebbero doppioni.
    const importato = bot.some((o) => o.fonte === 'HouseBook');
    let luoghiFoglio;
    try { luoghiFoglio = daLuoghi(await drive.scheda(foglio.id, 'Luoghi')); } catch (e) {
      console.error(e); // prima dell'importazione la scheda non c'e': non e' un errore
      if (importato) note.push(t('elencoLocali'));
    }
    let { housebook, stanze } = { housebook: luoghiFoglio };
    if (!housebook && !importato) ({ housebook, stanze } = await daHouseBook(note));
    let indirizzoBot = '';
    try { indirizzoBot = daApp(await drive.scheda(foglio.id, 'App')); } catch (e) { console.error(e); } // senza la scheda "App" resta la sola lettura
    const tutto = componi({ bot, housebook, stanze });
    const nuovi = { ...tutto, foto: { ...await elencoFoto(bot), ...Object.fromEntries(tutto.oggetti.filter((o) => o.foto).map((o) => [o.chiave, [o.foto]])) }, aggiornato: Date.now(), versione: VERSIONE_DATI, bot: indirizzoBot };
    await copia.scrivi('dati', 'tutto', nuovi); // fino a qui la copia precedente resta intatta
    if (finti) scelte = (await copia.leggi('dati', 'scelte')) || {};
    finti = false;
    dati = nuovi;
    mostra();
    const perse = await scaricaFoto([...new Set([...Object.values(nuovi.foto).flat(), ...Object.values(nuovi.fotoLuoghi)])]);
    if (perse) note.push(t('fotoPerse', perse));
    mostra();
    avviso(note.length ? t('aggiornatoSenza', note.join(', ')) : '');
  } catch (e) {
    console.error(e);
    avviso(t('nonAggiornato', spiega(e)) + (dati && !finti ? ' ' + t('copiaPrecedente') : ''));
  } finally {
    occupato = false;
    $('aggiorna').disabled = false;
  }
}

/** Le fonti di HouseBook in Drive, per chi non le ha ancora importate nel foglio. */
async function daHouseBook(note) {
    const esportato = await facoltativo(note, t('exportHb'), async () => {
      const [file] = await drive.elenca("name contains 'HouseBook_My House' and mimeType = 'text/csv'");
      return file && daHousebook(await (await drive.scarica(file.id)).text());
    });
    const illustrato = await facoltativo(note, t('fotoHb'), async () => {
      const [file] = await drive.elenca("name contains 'Inventario HouseBook con foto' and mimeType = 'application/vnd.google-apps.spreadsheet'");
      return file && daHousebook(await (await drive.foglioCsv(file.id)).text());
    });
    const housebook = conFoto(esportato, illustrato);
    const stanze = await facoltativo(note, t('elencoLocali'), async () => {
      for (const f of (await drive.elenca("name = 'data.json'")).slice(0, 10)) {
        const j = await (await drive.scarica(f.id)).json().catch(() => null);
        if (j?.houseName && Array.isArray(j.rooms)) return j.rooms.map((s) => String(s.name || ''));
      }
    });
    return { housebook, stanze };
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
      avviso(t('foto', ++fatte, mancano.length));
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
  document.documentElement.lang = lingua;
  $('aggiorna').textContent = t('aggiorna');
  $('vai').textContent = t('impostazioni');
  $('indietro').ariaLabel = t('indietro');
  $('cerca').placeholder = $('cerca').ariaLabel = t('cerca');
  indirizzi.forEach(URL.revokeObjectURL);
  indirizzi = [];
  const [, tipo, resto] = /^#\/(\w+)(?:\/(.*))?$/.exec(location.hash) || [];
  const arg = resto ? decodeURIComponent(resto) : '';
  const testo = $('cerca').value;
  const casa = !tipo;
  $('indietro').hidden = casa;
  $('barra').hidden = !casa || !dati;
  let titolo = t('inventario'), corpo;
  if (modulo && modulo.pagina !== location.hash) {
    modulo = null;
    if (!occupato) avviso(''); // un errore del modulo non riguarda la pagina nuova
  }
  if (tipo === 'impostazioni') [titolo, corpo] = [t('impostazioni'), impostazioni()];
  else if (!dati) corpo = benvenuto();
  else if (tipo === 'nuovo' && siModifica()) [titolo, corpo] = [t('aggiungi'), apriModulo(null, arg)];
  else if (tipo === 'modifica' && modificabile(dati.oggetti.find((x) => x.chiave === arg))) [titolo, corpo] = [t('modifica'), apriModulo(dati.oggetti.find((x) => x.chiave === arg))];
  else if (tipo === 'luogo') [titolo, corpo] = [nomeLuogo(arg).split(' > ').pop(), luogo(arg)];
  else if (tipo === 'scelta') [titolo, corpo] = [t(arg in GRUPPI ? arg : 'daDecidere'), [el('ul', {}, dati.oggetti.filter(GRUPPI[arg] || GRUPPI.daDecidere).map((o) => rigaOggetto(o, true)))]];
  else if (tipo === 'oggetto') {
    const o = dati.oggetti.find((x) => x.chiave === arg);
    [titolo, corpo] = o ? [o.nome, oggetto(o)] : [t('oggetto'), [el('p', { className: 'vuoto' }, t('sparito'))]];
  } else corpo = testo.trim() ? risultati(testo) : locali();
  $('titolo').textContent = titolo;
  document.title = titolo;
  $('pagina').replaceChildren(...corpo);
  $('quando').textContent = !dati ? '' : finti ? t('esempio') : t('copiaDel', new Date(dati.aggiornato).toLocaleString(ZONE[lingua], { dateStyle: 'medium', timeStyle: 'short' })) + (navigator.onLine ? '' : ' · ' + t('offline'));
  caricaImmagini(mio);
}

const conta = (n) => (n === 1 ? t('unOggetto') : t('nOggetti', n));
const GRUPPI = { tenere: (o) => scelte[o.chiave] === 'tenere', spazzatura: (o) => scelte[o.chiave] === 'spazzatura', daDecidere: (o) => !scelte[o.chiave] };
const dentro = (l) => dati.oggetti.filter((o) => (l === SENZA ? !o.luogo : o.luogo === l || o.luogo.startsWith(l + ' > ')));

/** Un luogo senza oggetti ne' foto, nemmeno nei contenitori, non si elenca. */
const daMostrare = (l) => dentro(l).length > 0 || Object.keys(dati.fotoLuoghi || {}).some((x) => x === l || x.startsWith(l + ' > '));

function rigaLuogo(l) {
  const foto = dati.fotoLuoghi?.[l];
  const n = dentro(l).length;
  return el('li', {}, el('a', { href: '#/luogo/' + encodeURIComponent(l), className: 'luogo' },
    foto && el('img', { alt: '', 'data-foto': foto }),
    el('span', {}, nomeLuogo(l).split(' > ').pop()), n > 0 && el('small', {}, conta(n))));
}

function rigaOggetto(o, conLuogo) {
  const foto = dati.foto[o.chiave]?.[0];
  return el('li', {}, el('a', { href: '#/oggetto/' + encodeURIComponent(o.chiave), className: 'oggetto' },
    foto ? el('img', { alt: '', 'data-foto': foto }) : el('span', { className: 'senzafoto', 'aria-hidden': 'true' }, o.nome.slice(0, 1).toUpperCase()),
    el('span', {}, el('b', {}, o.nome), el('small', {}, [[o.marca, o.modello].filter(Boolean).join(' '), Number(o.quantita) > 1 && '× ' + o.quantita, conLuogo && nomeLuogo(o.luogo)].filter(Boolean).join(' · '))),
    scelte[o.chiave] && el('span', { className: 'segno ' + scelte[o.chiave] }, t(scelte[o.chiave]))));
}

function locali() {
  const stanze = dati.luoghi.filter((l) => !l.includes(' > ') && daMostrare(l));
  if (dentro(SENZA).length) stanze.push(SENZA);
  return [aggiungiQui('') || '', el('ul', {}, stanze.map(rigaLuogo)), el('h2', {}, t('scelta')),
    el('ul', {}, Object.keys(GRUPPI).map((g) => el('li', {}, el('a', { href: '#/scelta/' + g, className: 'luogo' }, el('span', {}, t(g)), el('small', {}, conta(dati.oggetti.filter(GRUPPI[g]).length))))))];
}

function risultati(testo) {
  const trovati = cerca(dati.oggetti, testo);
  return [el('p', { className: 'conto' }, trovati.length ? conta(trovati.length) : t('nessuno', testo.trim())), el('ul', {}, trovati.map((o) => rigaOggetto(o, true)))];
}

function luogo(l) {
  const contenitori = dati.luoghi.filter((x) => x.startsWith(l + ' > ') && !x.slice(l.length + 3).includes(' > ') && daMostrare(x));
  const qui = dati.oggetti.filter((o) => (l === SENZA ? !o.luogo : o.luogo === l));
  const foto = dati.fotoLuoghi?.[l];
  return [l.includes(' > ') && el('p', { className: 'conto' }, t('dentro', l.split(' > ').slice(0, -1).join(' › '))),
    foto && el('div', { className: 'foto' }, el('img', { alt: t('fotoN', 1, 1), 'data-foto': foto })),
    contenitori.length > 0 && el('ul', {}, contenitori.map(rigaLuogo)),
    qui.length > 0 && el('ul', {}, qui.map((o) => rigaOggetto(o))),
    !contenitori.length && !qui.length && el('p', { className: 'vuoto' }, t('vuoto')), aggiungiQui(l === SENZA ? '' : l)].filter(Boolean);
}

function oggetto(o) {
  const foto = dati.foto[o.chiave] || [];
  const misure = o.misure && Object.entries(o.misure).filter(([, v]) => v).map(([k, v]) => t('m_' + k) + ' ' + v + ' cm').join(' × ');
  const campi = [['locale', o.luogo.replaceAll(' > ', ' › ')], ['posizione', piano(o.posizione) !== piano(o.luogo) && o.posizione], ['quantita', o.quantita], ['marca', o.marca], ['modello', o.modello],
    ['seriale', o.seriale], ['categoria', o.categoria], ['condizione', o.condizione], ['funziona', o.funziona && t('f_' + o.funziona)], ['misure', misure], ['peso', o.peso], ['prezzo', o.prezzo],
    ['acquistato', o.acquistato], ['garanzia', o.garanzia], ['stima', o.stima && t('daVerificare', o.stima)], ['fonte', !finti && o.fonte + (o.codice ? ' · ' + o.codice : '')]].filter(([, v]) => v);
  const esterno = (href, t) => el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, t);
  return [foto.length > 0 && el('div', { className: 'foto', tabIndex: 0, role: 'group', ariaLabel: t('fotoPerse', foto.length) }, foto.map((id, i) => el('img', { alt: t('fotoN', i + 1, foto.length), 'data-foto': id }))),
    interruttore(o),
    !o.luogo && /^TG_/.test(o.codice || '') && el('p', { className: 'nota' }, modificabile(o) ? t('mancaLocaleApp') : t('mancaLocale', o.codice)),
    o.doppione && el('p', { className: 'nota' }, t('doppione')),
    o.descrizione.length > 0 && el('ul', { className: 'punti' }, o.descrizione.map((x) => el('li', {}, x))),
    el('dl', {}, campi.flatMap(([k, v]) => [el('dt', {}, t(k)), el('dd', {}, v)])),
    o.chiarire?.length > 0 && el('section', {}, el('h2', {}, t('chiarire')), el('ul', { className: 'punti' }, o.chiarire.map((x) => el('li', {}, x)))),
    el('p', { className: 'link' }, o.cartella && esterno('https://drive.google.com/drive/folders/' + o.cartella, t('cartella')), o.link && esterno(o.link, t('ricardo'))),
    modificabile(o) && el('div', { className: 'azioni' }, el('a', { className: 'bottone', href: '#/modifica/' + encodeURIComponent(o.chiave) }, t('modifica')),
      el('button', { className: 'secondario pericolo', onclick: (e) => confermaElimina(o, e.target.parentElement) }, t('elimina')))].filter(Boolean);
}

// ---- Modifiche: l'app le chiede, il bot le scrive ----

/** Serve l'indirizzo del bot. Gli oggetti fuori dal suo foglio restano in sola lettura. */
const siModifica = () => !finti && !!dati?.bot;
const modificabile = (o) => siModifica() && !!o?.codice;
const aggiungiQui = (l) => siModifica() && el('p', {}, el('a', { className: 'bottone', href: '#/nuovo' + (l && '/' + encodeURIComponent(l)) }, '+ ' + t('aggiungi')));

let esitoIncerto = false; // la rete e' caduta: il bot potrebbe averla ricevuta

/** Manda la richiesta e poi applica il cambiamento alla copia. Restituisce l'esito del bot, o undefined se non e' riuscita. */
async function manda(richiesta, applica) {
  esitoIncerto = false;
  if (occupato) return avviso(t('aspetta'));
  if (!navigator.onLine) return avviso(t('serveInternet'));
  occupato = true;
  $('aggiorna').disabled = true;
  try {
    avviso(t('accesso'));
    await drive.accedi(localStorage.getItem('clientId'));
    avviso(t('mando'));
    const esito = await drive.chiediBot(dati.bot, richiesta);
    const nuovi = { ...dati, oggetti: applica(esito).sort((a, b) => a.nome.localeCompare(b.nome, 'it')) };
    await copia.scrivi('dati', 'tutto', nuovi).catch(console.error); // nel foglio c'e' gia': si rilegge con Aggiorna
    dati = nuovi;
    avviso(t(esito.inCoda ? 'inCoda' : 'fatto'));
    return esito;
  } catch (e) {
    console.error(e);
    esitoIncerto = e.chiave === 'b_rete';
    avviso(t('nonFatto', spiega(e)));
  } finally {
    occupato = false;
    $('aggiorna').disabled = false;
  }
}

/** Conferma nella pagina: dopo una finestra confirm() il browser puo' bloccare quella di Google. */
function confermaElimina(o, azioni) {
  const si = el('button', { className: 'pericoloso', onclick: async () => {
    si.disabled = true;
    const pagina = location.hash;
    if (await manda({ id: crypto.randomUUID(), azione: 'elimina', chiave: o.chiave }, () => dati.oggetti.filter((x) => x.chiave !== o.chiave))) location.hash === pagina ? indietro() : mostra();
    else si.disabled = false;
  } }, t('siElimina'));
  const no = el('button', { className: 'secondario', onclick: mostra }, t('annulla'));
  azioni.replaceWith(el('div', { className: 'conferma' }, el('p', { className: 'nota', role: 'alert' }, t('eliminaSicuro', o.nome)), el('div', { className: 'azioni' }, no, si)));
  no.focus();
  no.scrollIntoView({ block: 'nearest' });
}

function apriModulo(o, luogo) {
  if (modulo) return modulo.corpo;
  const prima = { ...aCampi(o), ...(!o && dati.luoghi.includes(luogo) && { luogo }) };
  let inviata = null; // stessa richiesta, stesso id: dopo un errore di rete il bot non la applica due volte
  const campo = (k, altro = {}, tag = 'input') => el('div', { className: 'campo' }, el('label', { htmlFor: 'c_' + k }, t(altro.testo || k) + (altro.required ? ' *' : '')),
    el(tag, { id: 'c_' + k, name: k, value: prima[k], autocomplete: 'off', ...altro, testo: undefined }));
  const scelta = (k, voci) => el('div', { className: 'campo' }, el('label', { htmlFor: 'c_' + k }, t(k === 'luogo' ? 'locale' : k)),
    el('select', { id: 'c_' + k, name: k }, voci.map(([v, n]) => el('option', { value: v, selected: v === prima[k] }, n))));
  const numero = (k, testo) => campo(k, { testo, inputMode: 'decimal', pattern: '\\d{1,5}([.,]\\d+)?' });
  const errore = el('p', { className: 'errore', role: 'alert' });
  const salva = el('button', {}, t('salva'));
  const invia = async (e) => {
    e.preventDefault();
    const scritti = Object.fromEntries(new FormData(e.target));
    const campi = cambiati(o ? prima : aCampi(), scritti);
    if (!Object.keys(campi).length) return indietro();
    if (!o && !campi.nome) return;
    const contenuto = JSON.stringify(campi);
    if (inviata?.contenuto !== contenuto) inviata = { contenuto, id: crypto.randomUUID() };
    errore.textContent = '';
    salva.disabled = true;
    const pagina = location.hash;
    const base = { chiave: '', fonte: 'Telegram', codice: '', cartella: '', ...conCampi({ nome: '', luogo: '', posizione: '', descrizione: [] }, { ...aCampi(), ...campi }) };
    const esito = await manda({ id: inviata.id, azione: o ? 'modifica' : 'aggiungi', campi, ...(o && { chiave: o.chiave }) }, (x) => (o
      ? dati.oggetti.map((y) => (y.chiave === o.chiave ? conCampi(y, campi) : y))
      : x.chiave ? [...dati.oggetti.filter((y) => y.chiave !== x.chiave), { ...base, chiave: x.chiave, cartella: x.chiave, codice: x.codice }] : [...dati.oggetti]));
    salva.disabled = false;
    if (!esito) { errore.textContent = $('avviso').textContent; if (!esitoIncerto) inviata = null; return; }
    if (location.hash !== pagina) return mostra();
    modulo = null;
    if (o) indietro();
    else location.replace('#/' + (esito.chiave ? 'oggetto/' + encodeURIComponent(esito.chiave) : ''));
  };
  const corpo = [el('form', { className: 'modulo', onsubmit: invia },
    campo('nome', { required: true, maxLength: 120 }),
    scelta('luogo', [...(prima.luogo && o ? [] : [['', t('senzaLocale')]]), ...dati.luoghi.map((l) => [l, l.replaceAll(' > ', ' › ')])]),
    campo('posizione', { maxLength: 300 }),
    campo('quantita', { inputMode: 'numeric', pattern: '[1-9]\\d{0,3}', required: true }),
    campo('marca', { maxLength: 200 }), campo('modello', { maxLength: 200 }), campo('seriale', { maxLength: 200 }), campo('categoria', { maxLength: 200 }),
    campo('condizione', { maxLength: 1000 }), scelta('funziona', ['non_testato', 'si', 'parziale', 'no'].map((v) => [v, t('f_' + v)])),
    el('div', { className: 'tre' }, numero('larghezza_cm', 'larghezza'), numero('profondita_cm', 'profondita'), numero('altezza_cm', 'altezza')), numero('peso_kg', 'pesoKg'),
    campo('descrizione', { rows: 5, maxLength: 3000 }, 'textarea'), campo('da_chiarire', { testo: 'chiarire', rows: 3, maxLength: 1500 }, 'textarea'),
    !o && el('p', { className: 'conto' }, t('fotoDopo')),
    salva, errore)];
  modulo = { pagina: location.hash, corpo };
  return corpo;
}

/** Due pulsanti; toccare quello attivo toglie la scelta. */
function interruttore(o) {
  const scegli = async (valore) => {
    const nuove = { ...scelte };
    if (nuove[o.chiave] === valore) delete nuove[o.chiave]; else nuove[o.chiave] = valore;
    try { if (!finti) await copia.scrivi('dati', 'scelte', nuove); } catch (e) { console.error(e); return avviso(t('sceltaPersa')); }
    scelte = nuove;
    for (const b of document.querySelectorAll('.interruttore button')) b.ariaPressed = String(b.value === scelte[o.chiave]);
  };
  return el('div', { className: 'scelta' }, el('div', { className: 'interruttore', role: 'group', ariaLabel: t('scelta') },
    ['tenere', 'spazzatura'].map((v) => el('button', { value: v, className: v, ariaPressed: String(scelte[o.chiave] === v), onclick: () => scegli(v) }, t(v)))), el('small', {}, t('scelteSolo')));
}

function benvenuto() {
  return [el('div', { className: 'vuoto' }, el('p', {}, t('benvenuto')),
    localStorage.getItem('clientId') ? el('button', { onclick: aggiorna }, t('scarica')) : el('a', { href: '#/impostazioni' }, t('collega')),
    el('p', {}, el('button', { className: 'secondario', onclick: () => { finti = true; scelte = {}; dati = esempio(); mostra(); } }, t('prova')))), guida()];
}

/** Come si crea l'ID client Google. L'origine e' quella di chi ospita questa copia dell'app. */
function guida() {
  const link = (href, chiave) => el('p', { className: 'link' }, el('a', { href, target: '_blank', rel: 'noopener noreferrer' }, t(chiave)));
  return el('details', { className: 'guida' }, el('summary', {}, t('guida')),
    el('ol', {}, [1, 2, 3, 4, 5].map((n) => el('li', {}, t('guida' + n, location.origin)))),
    link('https://console.cloud.google.com/', 'console'),
    link('https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid', 'istruzioni'));
}

function impostazioni() {
  const campo = el('input', { id: 'client', value: localStorage.getItem('clientId') || '', placeholder: '….apps.googleusercontent.com', autocomplete: 'off', spellcheck: false, 'aria-describedby': 'errore', oninput: () => { errore.textContent = ''; campo.removeAttribute('aria-invalid'); } });
  const errore = el('p', { id: 'errore', className: 'errore', role: 'alert' });
  const rifiuta = (testo) => { avviso(''); errore.textContent = testo; campo.setAttribute('aria-invalid', 'true'); };
  const salva = (e) => {
    e.preventDefault();
    // Copiando dal telefono arrivano spazi, a capo, caratteri invisibili o l'indirizzo intero.
    const v = campo.value.replace(/[\s\p{Cf}]/gu, '').replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(v)) return rifiuta(t('clientErrato'));
    try { localStorage.setItem('clientId', v); } catch (x) { console.error(x); return rifiuta(t('nonSalvato')); }
    drive.preparaAccesso().catch(() => {});
    avviso(t('salvato'));
    location.hash = '#/';
  };
  const cancella = async () => {
    if (occupato) return avviso(t('aspetta'));
    if (!confirm(t('cancellaSicuro'))) return;
    await copia.svuota();
    dati = null;
    scelte = {};
    avviso(t('cancellata'));
    location.hash = '#/';
  };
  const attuale = localStorage.getItem('lingua') || '';
  const lingue = el('select', { id: 'lingua', onchange: (e) => { localStorage.setItem('lingua', e.target.value); impostaLingua(); avviso(''); mostra(); $('lingua').focus(); } },
    [['', t('automatica')], ...Object.entries(NOMI)].map(([v, n]) => el('option', { value: v, selected: v === attuale }, n)));
  return [el('div', { className: 'campo' }, el('label', { htmlFor: 'lingua' }, t('lingua')), lingue),
    el('form', { className: 'campo', onsubmit: salva }, el('label', { htmlFor: 'client' }, t('client')), campo, el('button', {}, t('salva')), errore),
    el('p', {}, t(dati?.bot ? 'scriveBot' : 'soloLettura')),
    dati && !finti && el('button', { className: 'secondario', onclick: cancella }, t('cancella'))].filter(Boolean);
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
const indietro = () => (history.length > 1 ? history.back() : (location.hash = '#/'));
$('indietro').onclick = indietro;
$('cerca').oninput = mostra;
addEventListener('hashchange', () => { mostra(); scrollTo(0, 0); });
addEventListener('online', () => { mostra(); if (localStorage.getItem('clientId')) drive.preparaAccesso().catch(() => {}); });
addEventListener('offline', mostra);

function impostaLingua() { lingua = scegliLingua(localStorage.getItem('lingua'), navigator.languages); }

impostaLingua();
dati = (await copia.leggi('dati', 'tutto').catch(() => null)) || null;
if (dati?.versione !== VERSIONE_DATI) dati = null;
scelte = (await copia.leggi('dati', 'scelte').catch(() => null)) || {};
mostra();
navigator.serviceWorker?.register('./sw.js').catch(console.error);
navigator.storage?.persist?.(); // chiede al browser di non buttare la copia quando manca spazio
if (navigator.onLine && localStorage.getItem('clientId')) drive.preparaAccesso().catch(() => {});
