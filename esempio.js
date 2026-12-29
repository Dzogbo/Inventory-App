// Dati inventati per provare l'app senza collegare Drive. Non vengono salvati.
import { componi } from './dati.js';
const o = (chiave, nome, posizione, altro = {}) => ({ chiave: 'esempio-' + chiave, fonte: 'Telegram', nome, posizione, quantita: '1', descrizione: [], ...altro });
export const esempio = () => ({
  ...componi({ stanze: ['Cucina', 'Cantina', 'Cantina > Scatola blu', 'Studio'], bot: [
    o(1, 'Radio portatile', 'Studio', { marca: 'Onda', modello: 'R-10', seriale: '77', categoria: 'audio', condizione: 'Usata, piccoli graffi', funziona: 'non_testato', misure: { l: '24', a: '15' }, stima: 'CHF 10–25', descrizione: ['Colore nero', 'Antenna estraibile'], chiarire: ['Funziona?'] }),
    o(2, 'Macchina da scrivere', 'Cantina', { marca: 'Lettera', peso: '6 kg', funziona: 'si', descrizione: ['Con custodia rigida'] }),
    o(3, 'Palline di Natale', 'Cantina > Scatola blu', { quantita: '12' }),
    o(4, 'Tostapane', 'Cucina', { marca: 'Crosta', funziona: 'no', condizione: 'Cavo rovinato' }),
    o(5, 'Bicicletta da città', '', { marca: 'Vela', funziona: 'parziale', chiarire: ['In quale locale si trova?'] }),
  ] }), foto: {}, aggiornato: Date.now(), versione: 2,
});
