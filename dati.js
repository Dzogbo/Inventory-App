// Lettura dei dati, senza pagina ne' rete: si prova con node --test tests/app.test.js

/** Errore con la chiave del testo da mostrare (testi.js) e i suoi valori. */
export class Errore extends Error {
  constructor(chiave, ...valori) { super([chiave, ...valori].join(' ')); this.chiave = chiave; this.valori = valori; }
}

/** CSV con virgolette, a capo nelle celle e BOM. */
export function leggiCsv(testo) {
  const righe = [];
  let riga = [], cella = '', dentro = false;
  testo = testo.replace(/^\ufeff/, '');
  for (let i = 0; i < testo.length; i++) {
    const c = testo[i];
    if (dentro) {
      if (c !== '"') cella += c;
      else if (testo[i + 1] === '"') { cella += '"'; i++; } else dentro = false;
    } else if (c === '"') dentro = true;
    else if (c === ',') { riga.push(cella); cella = ''; }
    else if (c === '\n') { riga.push(cella.replace(/\r$/, '')); righe.push(riga); riga = []; cella = ''; }
    else cella += c;
  }
  if (cella || riga.length) { riga.push(cella); righe.push(riga); }
  return righe;
}

/** Minuscole, senza accenti ne' spazi doppi: per confrontare e cercare. */
export const piano = (t) => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const percorso = (t) => t.split('>').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean).join(' > ');

/** Elenco di percorsi "Locale > Contenitore" senza ripetizioni, anche con maiuscole o spazi diversi. */
export function unisciLuoghi(...elenchi) {
  const visti = new Map();
  for (const nome of elenchi.flat().map(percorso).filter(Boolean)) {
    let sopra = '';
    for (const parte of nome.split(' > ')) { // il padre tiene la prima grafia vista
      const p = sopra ? sopra + ' > ' + parte : parte;
      if (!visti.has(piano(p))) visti.set(piano(p), p);
      sopra = visti.get(piano(p));
    }
  }
  return [...visti.values()].sort((a, b) => a.localeCompare(b, 'it'));
}

/** Luogo noto indicato da un testo libero; vuoto se non c'e' o se e' ambiguo. Come locale_() in telegram/Codice.gs. */
export function trovaLuogo(luoghi, testo) {
  const detto = piano(percorso(testo || ''));
  if (!detto) return '';
  const esatto = luoghi.find((l) => piano(l) === detto);
  if (esatto) return esatto;
  const foglia = (l) => l.split(' > ').pop();
  const omonimi = luoghi.filter((l) => piano(foglia(l)) === detto);
  if (omonimi.length) return omonimi.length === 1 ? omonimi[0] : '';
  const parole = (t) => ' ' + piano(t).replace(/[^\p{L}\d]+/gu, ' ').trim() + ' ';
  const citati = (elenco) => {
    const si = elenco.filter((l) => parole(detto).includes(parole(foglia(l))));
    return si.filter((l) => !si.some((x) => parole(foglia(x)) !== parole(foglia(l)) && parole(foglia(x)).includes(parole(foglia(l))))); // "Magazzino" dentro "Magazzino piccolo"
  };
  const stanze = citati(luoghi.filter((l) => !l.includes(' > ')));
  if (stanze.length !== 1) return '';
  const contenitori = citati(luoghi.filter((l) => l.startsWith(stanze[0] + ' > ')));
  return contenitori.length === 1 ? contenitori[0] : stanze[0];
}

/** Export CSV dell'app HouseBook: oggetti e luoghi, compresi i contenitori vuoti. Legge anche il foglio
    "Inventario HouseBook con foto": stesse colonne piu' Foto, con il link a un'immagine in Drive. */
export function daHousebook(testo) {
  const [intestazione, ...righe] = leggiCsv(testo);
  if (!intestazione || intestazione[0].trim() !== 'Location' || intestazione[1].trim() !== 'Name') throw new Errore('e_csv');
  const luoghi = [], oggetti = [], visti = {}, fotoLuoghi = [];
  const [iFoto, iQuantita] = ['Foto', 'Quantity'].map((n) => intestazione.findIndex((c) => c.trim() === n));
  righe.forEach((riga) => {
    if (!riga[0].trim() || riga[0] === 'Total Price') return;
    const foto = (/\/d\/([\w-]+)/.exec(riga[iFoto]) || [])[1] || '';
    if (riga.length < intestazione.length || (iFoto >= 0 && !riga[iQuantita].trim())) { // contenitore, con il suo totale, o foto della stanza
      const nome = riga[1].trim() === '(foto della stanza)' ? riga[0] : riga[0] + ' > ' + riga[1];
      luoghi.push(nome);
      if (foto) fotoLuoghi.push([percorso(nome), foto]);
      return;
    }
    const r = Object.fromEntries(intestazione.map((c, i) => [c.trim(), riga[i].trim()]));
    luoghi.push(r.Location);
    // La chiave non dipende dalla riga: le scelte devono restare sull'oggetto giusto dopo un nuovo export.
    const base = 'hb-' + [r.Name, r.Brand, r.Model, r['Serial Number']].map(piano).join('|');
    visti[base] = (visti[base] || 0) + 1;
    oggetti.push({ chiave: base + (visti[base] > 1 ? '|' + visti[base] : ''), fonte: 'HouseBook', nome: r.Name, posizione: r.Location, quantita: r.Quantity, descrizione: [r.Description].filter(Boolean),
      marca: r.Brand, modello: r.Model, seriale: r['Serial Number'], prezzo: r.Price, acquistato: r['Purchase Date'], garanzia: r['Warranty Information'], ...(foto && { foto }) });
  });
  return { luoghi, oggetti, fotoLuoghi };
}

/** Aggiunge all'export le foto del foglio, per luogo e nome. Senza export bastano i dati del foglio. */
export function conFoto(housebook, foglio) {
  if (!housebook || !foglio) return housebook || foglio;
  const chiave = (o) => piano(percorso(o.posizione)) + '|' + piano(o.nome);
  const foto = new Map(foglio.oggetti.filter((o) => o.foto).map((o) => [chiave(o), o.foto]));
  return { ...housebook, fotoLuoghi: foglio.fotoLuoghi, oggetti: housebook.oggetti.map((o) => (foto.has(chiave(o)) ? { ...o, foto: foto.get(chiave(o)) } : o)) };
}

/** Prima scheda del foglio "Inventario Telegram", esportata in CSV. */
export function daBot(testo) {
  const [intestazione, ...righe] = leggiCsv(testo);
  const mancano = ['id', 'stato', 'nome', 'posizione', 'cartella', 'scheda_housebook'].filter((c) => !(intestazione || []).includes(c));
  if (mancano.length) throw new Errore('e_colonne', mancano.join(', '));
  return righe.map((riga) => Object.fromEntries(intestazione.map((c, i) => [c, riga[i] || ''])))
    .filter((r) => r.id && r.stato !== 'eliminato' && r.nome)
    .map((r) => {
      const cartella = (/folders\/([\w-]+)/.exec(r.cartella) || [])[1] || '';
      return { chiave: cartella || r.id, fonte: r.autore === 'HouseBook' ? 'HouseBook' : 'Telegram', codice: r.id, cartella, nome: r.nome.replace(/[\s?]+$/, ''), incompleto: /\?\s*$/.test(r.nome),
        posizione: r.posizione, scelto: r.luogo || '', quantita: r.quantita, marca: r.marca, modello: r.modello, seriale: r.seriale, categoria: r.categoria,
        condizione: r.condizione, funziona: ['si', 'no', 'parziale', 'non_testato'].includes(r.funziona) ? r.funziona : '',
        misure: { l: r.larghezza_cm || '', p: r.profondita_cm || '', a: r.altezza_cm || '' },
        peso: r.peso_kg ? r.peso_kg + ' kg' : '', stima: r.stima_max_chf ? 'CHF ' + r.stima_min_chf + '–' + r.stima_max_chf : '',
        descrizione: r.scheda_housebook.split('\n').slice(1).filter((x) => !/^• Ricardo \(/.test(x)).map((x) => x.replace(/^• /, '')),
        chiarire: (r.da_chiarire || '').split('\n').map((x) => x.replace(/^- /, '')).filter(Boolean), link: /^https:\/\//.test(r.link_ricardo) ? r.link_ricardo : '' };
    });
}

/** Scheda "Luoghi" del foglio del bot (righe: luogo, foto, valore): sostituisce le fonti di HouseBook. */
export function daLuoghi(righe) {
  const [intestazione, ...resto] = righe || [];
  if (intestazione?.[0] !== 'luogo') return undefined;
  const [iFoto] = [intestazione.indexOf('foto')];
  return { luoghi: resto.map((r) => r[0] || '').filter(Boolean), oggetti: [],
    fotoLuoghi: resto.flatMap((r) => { const id = (/\/d\/([\w-]+)/.exec(r[iFoto] || '') || [])[1]; return r[0] && id ? [[percorso(r[0]), id]] : []; }) };
}

/** Mette insieme le fonti: ogni oggetto riceve il luogo e il segno di possibile doppione. */
export function componi({ bot, housebook = { luoghi: [], oggetti: [] }, stanze = [] }) {
  let luoghi = unisciLuoghi(stanze, housebook.luoghi);
  if (!luoghi.length) luoghi = unisciLuoghi(bot.map((o) => o.scelto || o.posizione)); // senza HouseBook i locali sono quelli scritti nella tabella
  const oggetti = [...bot, ...housebook.oggetti].map((o) => ({ ...o, luogo: trovaLuogo(luoghi, o.scelto) || trovaLuogo(luoghi, o.posizione) }));
  const chiave = (o) => (piano(o.seriale) ? piano(o.marca) + '|' + piano(o.seriale) : '');
  for (const o of oggetti) o.doppione = !!chiave(o) && oggetti.some((x) => x !== o && chiave(x) === chiave(o));
  oggetti.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const fotoLuoghi = {};
  for (const [nome, id] of housebook.fotoLuoghi || []) { const l = luoghi.find((x) => piano(x) === piano(nome)); if (l) fotoLuoghi[l] = id; }
  return { luoghi, oggetti, fotoLuoghi };
}

/** Tutte le parole cercate devono comparire, in qualunque campo. */
export function cerca(oggetti, testo) {
  const parole = piano(testo).split(' ').filter(Boolean);
  return oggetti.filter((o) => {
    const tutto = piano([o.nome, o.codice, o.posizione, o.luogo, o.marca, o.modello, o.seriale, o.categoria, o.condizione, ...o.descrizione].join(' '));
    return parole.every((p) => tutto.includes(p));
  });
}

/** Indirizzo del bot nella scheda "App" del foglio. Riceve il permesso di lettura: si accetta solo un'app web di Apps Script. */
export function daApp(righe) {
  const url = ((righe || []).find((r) => r[0] === 'bot') || [])[1] || '';
  return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) ? url : '';
}

const riga = (t) => t.replace(/\s+/g, ' ').trim();
const righe = (t) => t.split('\n').map((x) => riga(x.replace(/^\s*[•-]\s+/, ''))).filter(Boolean);

/** I campi di un oggetto come si scrivono nel modulo; senza oggetto, quelli di uno nuovo. */
export function aCampi(o) {
  if (!o) return { nome: '', luogo: '', posizione: '', quantita: '1', marca: '', modello: '', seriale: '', categoria: '', condizione: '', funziona: 'non_testato',
    larghezza_cm: '', profondita_cm: '', altezza_cm: '', peso_kg: '', descrizione: '', da_chiarire: '' };
  return { nome: o.nome, luogo: o.luogo, posizione: o.posizione, quantita: o.quantita || '', marca: o.marca || '', modello: o.modello || '', seriale: o.seriale || '', categoria: o.categoria || '',
    condizione: o.condizione || '', funziona: o.funziona || 'non_testato', larghezza_cm: o.misure?.l || '', profondita_cm: o.misure?.p || '', altezza_cm: o.misure?.a || '',
    peso_kg: (o.peso || '').replace(/ kg$/, ''), descrizione: o.descrizione.join('\n'), da_chiarire: (o.chiarire || []).join('\n') };
}

/** Solo i campi cambiati, puliti come fa campiApp_() in telegram/Codice.gs. */
export function cambiati(prima, dopo) {
  const diversi = {};
  for (const [k, v] of Object.entries(dopo)) {
    let pulito = ['descrizione', 'da_chiarire'].includes(k) ? righe(v).join('\n') : riga(v);
    if (/_(cm|kg)$/.test(k)) pulito = pulito.replace(',', '.');
    if (k === 'nome') pulito = pulito.replace(/[\s?]+$/, '');
    if (pulito !== prima[k]) diversi[k] = pulito;
  }
  return diversi;
}

/** L'oggetto con i campi nuovi, per mostrarli subito: il foglio si rilegge con Aggiorna. */
export function conCampi(o, campi) {
  const tutti = { ...aCampi(o), ...campi };
  const spostato = campi.luogo && campi.luogo !== o.luogo;
  return { ...o, nome: tutti.nome, luogo: tutti.luogo, scelto: tutti.luogo, posizione: spostato && !campi.posizione ? tutti.luogo : tutti.posizione, quantita: tutti.quantita,
    marca: tutti.marca, modello: tutti.modello, seriale: tutti.seriale, categoria: tutti.categoria, condizione: tutti.condizione, funziona: tutti.funziona,
    misure: { l: tutti.larghezza_cm, p: tutti.profondita_cm, a: tutti.altezza_cm }, peso: tutti.peso_kg && tutti.peso_kg + ' kg',
    descrizione: righe(tutti.descrizione), chiarire: righe(tutti.da_chiarire) };
}
