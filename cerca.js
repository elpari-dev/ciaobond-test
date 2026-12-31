// Ricerca: capisce nomi, ISIN, Paesi, tassi, date, valute e tipi in italiano e in inglese, con o senza accenti, con punto o virgola.
const CERCA = (() => {
  const ALIAS = {
    AT: 'osterreich', BE: 'belgique belgie', DE: 'deutschland', ES: 'espana', FI: 'suomi', FR: '', GB: 'uk gb great britain england inghilterra gran bretagna sterlina', GR: 'ellada hellas',
    IE: 'eire', IT: '', NL: 'olanda holland nederland', NO: 'norge', PT: '', SI: 'slovenija',
    EUR: 'euro', GBP: 'pound sterling sterlina', NOK: 'krone corona corone', CHF: 'franc swiss franco svizzero',
    fixed: 'fixed fissa fisso', step: 'step-up step crescente', infl: 'inflation inflazione index-linked index linked linker indicizzato indicizzati', float: 'floating variable variabile',
    zero: 'zero coupon senza cedola', single: 'one payment tutta alla scadenza',
    BOT: 'bill t-bill', 'BTP€i': 'btpei btpi', 'OAT€i': 'oatei oati', CCTeu: 'cct'
  };
  const PRODOTTI = ['btp italia', 'btp valore', 'btp futura', 'btp piu'];
  const pulisci = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\d),(?=\d)/g, '$1.');
  const parole = s => pulisci(s).split(/\s+/).map(p => p.replace(/^[^a-z0-9€]+|[^a-z0-9%€]+$/g, '')).filter(p => /[a-z0-9]/.test(p));
  const lingue = ['en-GB', 'it-IT'].map(l => ({ C: new Intl.DisplayNames(l, { type: 'region' }), M: new Intl.DateTimeFormat(l, { month: 'long', timeZone: 'UTC' }) }));
  const pronti = new Map();
  function indice(x) {
    if (!pronti.has(x)) {
      const [y, m, d] = x.m.split('-');
      pronti.set(x, [...new Set(parole([
        x.n, x.i, x.u, x.c, `${+d} ${y} ${x.m} ${d}/${m}/${y} ${+d}/${+m}/${y}`, x.r ? `${x.r}%` : '',
        ...lingue.flatMap(l => [l.C.of(x.c), l.M.format(new Date(x.m))]), ...[x.c, x.u, x.k, x.n].map(k => ALIAS[k] ?? '')
      ].join(' ')))]);
    }
    return pronti.get(x);
  }
  /** Da quello che si scrive a una prova su un titolo: ogni parola deve essere l'inizio di una parola del titolo */
  function prepara(testo) {
    let resto = parole(testo).join(' ');
    // "BTP Italia" e' un prodotto, non tutti i BTP dell'Italia
    const prodotto = PRODOTTI.find(p => (resto + ' ').startsWith(p + ' '));
    if (prodotto) resto = resto.slice(prodotto.length);
    const p = resto.split(' ').filter(Boolean);
    return x => (!prodotto || pulisci(x.n).startsWith(prodotto)) && p.every(a => indice(x).some(b => b.startsWith(a)) || (a.length > 4 && x.i.toLowerCase().includes(a)));
  }
  return { prepara };
})();
