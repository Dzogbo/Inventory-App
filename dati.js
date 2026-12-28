// Lettura dei dati, senza pagina ne' rete: si prova con node --test tests/app.test.js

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

/** Luogo noto indicato da un testo libero; vuoto se non c'e' o se e' ambiguo. */
export function trovaLuogo(luoghi, testo) {
  const detto = piano(percorso(testo || ''));
  if (!detto) return '';
  const esatto = luoghi.find((l) => piano(l) === detto);
  if (esatto) return esatto;
  const citati = luoghi.filter((l) => !l.includes(' > ') && (' ' + detto.replace(/[^\p{L}\d]+/gu, ' ') + ' ').includes(' ' + piano(l) + ' '));
  return citati.length === 1 ? citati[0] : '';
}

/** Export CSV dell'app HouseBook: oggetti e luoghi, compresi i contenitori vuoti. */
export function daHousebook(testo) {
  const [intestazione, ...righe] = leggiCsv(testo);
  if (!intestazione || intestazione[0].trim() !== 'Location' || intestazione[1].trim() !== 'Name') throw new Error('il CSV di HouseBook ha un formato diverso');
  const luoghi = [], oggetti = [];
  righe.forEach((riga, n) => {
    if (!riga[0].trim() || riga[0] === 'Total Price') return;
    if (riga.length < intestazione.length) { luoghi.push(riga[0] + ' > ' + riga[1]); return; } // contenitore, con il suo totale
    const r = Object.fromEntries(intestazione.map((c, i) => [c.trim(), riga[i].trim()]));
    luoghi.push(r.Location);
    oggetti.push({ chiave: 'hb-' + n, fonte: 'HouseBook', nome: r.Name, posizione: r.Location, quantita: r.Quantity, descrizione: [r.Description].filter(Boolean),
      marca: r.Brand, modello: r.Model, seriale: r['Serial Number'], prezzo: r.Price, acquistato: r['Purchase Date'], garanzia: r['Warranty Information'] });
  });
  return { luoghi, oggetti };
}

/** Prima scheda del foglio "Inventario Telegram", esportata in CSV. */
export function daBot(testo) {
  const [intestazione, ...righe] = leggiCsv(testo);
  const mancano = ['id', 'stato', 'nome', 'posizione', 'cartella', 'scheda_housebook'].filter((c) => !(intestazione || []).includes(c));
  if (mancano.length) throw new Error('nel foglio del bot mancano le colonne: ' + mancano.join(', '));
  return righe.map((riga) => Object.fromEntries(intestazione.map((c, i) => [c, riga[i] || ''])))
    .filter((r) => r.id && r.stato !== 'eliminato' && r.nome)
    .map((r) => {
      const cartella = (/folders\/([\w-]+)/.exec(r.cartella) || [])[1] || '';
      return { chiave: cartella || r.id, fonte: 'Telegram', codice: r.id, cartella, nome: r.nome.replace(/[\s?]+$/, ''), incompleto: /\?\s*$/.test(r.nome),
        posizione: r.posizione, quantita: r.quantita, marca: r.marca, modello: r.modello, seriale: r.seriale, categoria: r.categoria,
        condizione: r.condizione, funziona: { si: 'Sì', no: 'No', parziale: 'In parte', non_testato: 'Non testato' }[r.funziona] || '',
        misure: [['larghezza_cm', 'L'], ['profondita_cm', 'P'], ['altezza_cm', 'A']].filter(([c]) => r[c]).map(([c, n]) => n + ' ' + r[c] + ' cm').join(' × '),
        peso: r.peso_kg ? r.peso_kg + ' kg' : '', stima: r.stima_max_chf ? 'CHF ' + r.stima_min_chf + '–' + r.stima_max_chf + ' (IA, da verificare)' : '',
        descrizione: r.scheda_housebook.split('\n').slice(1).filter((x) => !/^• Ricardo \(/.test(x)).map((x) => x.replace(/^• /, '')),
        chiarire: (r.da_chiarire || '').split('\n').map((x) => x.replace(/^- /, '')).filter(Boolean), link: /^https:\/\//.test(r.link_ricardo) ? r.link_ricardo : '' };
    });
}

/** Mette insieme le fonti: ogni oggetto riceve il luogo e il segno di possibile doppione. */
export function componi({ bot, housebook = { luoghi: [], oggetti: [] }, stanze = [] }) {
  const luoghi = unisciLuoghi(stanze, housebook.luoghi);
  const oggetti = [...bot, ...housebook.oggetti].map((o) => ({ ...o, luogo: trovaLuogo(luoghi, o.posizione) }));
  const chiave = (o) => (piano(o.seriale) ? piano(o.marca) + '|' + piano(o.seriale) : '');
  for (const o of oggetti) o.doppione = !!chiave(o) && oggetti.some((x) => x !== o && chiave(x) === chiave(o));
  oggetti.sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  return { luoghi, oggetti };
}

/** Tutte le parole cercate devono comparire, in qualunque campo. */
export function cerca(oggetti, testo) {
  const parole = piano(testo).split(' ').filter(Boolean);
  return oggetti.filter((o) => {
    const tutto = piano([o.nome, o.codice, o.posizione, o.luogo, o.marca, o.modello, o.seriale, o.categoria, o.condizione, ...o.descrizione].join(' '));
    return parole.every((p) => tutto.includes(p));
  });
}
