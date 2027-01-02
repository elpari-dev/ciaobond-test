// Rendimento lordo a scadenza (YTM), isolato dal resto: riceve un titolo di dati.js, non tocca la pagina.
// Metodo, ipotesi e limiti: vedi RENDIMENTO.md. Se manca un dato non stima: restituisce il motivo.
const RENDIMENTO = (() => {
  const DAY = 864e5,
    day = s => Date.parse(s + 'T00:00Z') / DAY,
    iso = n => new Date(n * DAY).toISOString().slice(0, 10);
  // Cedole l'anno per i titoli di ogni Stato. x.f, se c'e', vale di piu' (BTP Valore, Futura, Piu').
  const FREQ = { AT: 1, BE: 1, DE: 1, ES: 1, FI: 1, FR: 1, GR: 1, IE: 1, NL: 1, PT: 1, SI: 1, NO: 1, IT: 2, GB: 2 };
  const G360 = new Set(['NOK', 'CHF']); // giorni 30/360; tutti gli altri effettivi/effettivi
  const MINIMO = 30; // giorni dal regolamento. Piu' vicino alla scadenza un solo centesimo di prezzo sposta il risultato di decimi di punto
  const STACCO_GB = 13; // i Gilt staccano la cedola 7 giorni lavorativi prima: vicino alla data non si calcola

  function shift(s, mesi) {
    const [y, m, d] = s.split('-').map(Number),
      ultimo = new Date(Date.UTC(y, m + mesi, 0)).getUTCDate();
    return Date.UTC(y, m - 1 + mesi, Math.min(d, ultimo)) / DAY;
  }
  function pasqua(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1) / DAY;
  }
  function target(n) {
    const d = new Date(n * DAY), w = d.getUTCDay();
    if (w === 0 || w === 6 || ['01-01', '05-01', '12-25', '12-26'].includes(iso(n).slice(5))) return false;
    const p = pasqua(d.getUTCFullYear());
    return n !== p - 2 && n !== p + 1;
  }
  /** Secondo giorno TARGET dopo lo scambio */
  function regolamento(contratto) {
    let n = day(contratto);
    for (let k = 2; k; ) if (target(++n)) k--;
    return n;
  }
  const g360 = (a, b) => {
    const [y, m, d] = iso(a).split('-').map(Number), [Y, M, D] = iso(b).split('-').map(Number);
    return (Y - y) * 360 + (M - m) * 30 + Math.min(D, 30) - Math.min(d, 30);
  };
  /** Tasso annuo composto che eguaglia i flussi [anni, importo] a quanto si paga */
  function tasso(pagato, flussi) {
    const va = r => flussi.reduce((s, [t, x]) => s + x / (1 + r) ** t, 0);
    let lo = -0.9, hi = 5;
    if (va(lo) < pagato || va(hi) > pagato) return null;
    for (let i = 0; i < 100; i++) {
      const m = (lo + hi) / 2;
      if (va(m) > pagato) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }

  const cedoleAnno = x => (['zero', 'single'].includes(x.k) ? 0 : (x.f ?? FREQ[x.c] ?? 0));

  /** Cedola in vigore il giorno oggi: { r, z, k }, da mettere al posto di quelli di dati.js.
      x.a = tasso di ogni anno di vita: il nuovo vale dall'anniversario; z = tassi ancora da venire, k torna 'fixed' quando non sale piu'.
      x.v = giorno in cui la cedola variabile scade: da li' il valore non si conosce, e non si tiene quello vecchio */
  function inVigore(x, oggi) {
    const o = day(oggi);
    if (x.a) {
      let n = x.a.length - 1; // anno di vita in corso
      while (n > 0 && shift(x.m, -12 * (x.a.length - n)) > o) n--;
      const z = [...new Set(x.a.slice(n))].slice(1);
      return { r: x.a[n], z, k: z.length ? 'step' : 'fixed' };
    }
    return { r: x.k === 'float' && !(x.v && o < day(x.v)) ? null : x.r, k: x.k };
  }
  /** Cedole che spettano a chi regola il giorno s: { date, prima (inizio del periodo in corso), cedola(i), rateo, f, manca } oppure { no } */
  function piano(x, s) {
    const fine = day(x.m), f = ['zero', 'single'].includes(x.k) ? 1 : (x.f ?? FREQ[x.c]);
    if (!f || x.r === null || x.r === undefined || (x.k === 'step' && !x.a) || (x.k === 'single' && !x.s)) return { no: 'terms' };
    const date = [];
    let prima = fine;
    for (let k = 1; prima > s; k++) {
      date.unshift(prima);
      prima = shift(x.m, (-12 / f) * k);
    }
    const conta = G360.has(x.u) ? g360 : (a, b) => b - a,
      manca = conta(s, date[0]) / conta(prima, date[0]), // quota del periodo in corso
      ultimo = date.length - 1;
    // Cedola del periodo che finisce i periodi dopo il primo; x.a = tasso di ogni anno di vita, l'ultimo finisce alla scadenza
    const cedola = i =>
      x.k === 'zero' ? 0 : x.k === 'single' ? (i === ultimo ? x.r : 0) : (x.a ? x.a[x.a.length - 1 - Math.floor((ultimo - i) / f)] : x.r) / f;
    // La cedola unica matura in proporzione a tutta la vita del titolo: serve la data di partenza
    const rateo = x.k === 'single' ? (x.r * (s - day(x.s))) / (fine - day(x.s)) : cedola(0) * (1 - manca);
    return { date, prima, cedola, rateo, f, manca };
  }
  const stacco = (x, date, s) => x.c === 'GB' && x.r > 0 && date[0] - s <= STACCO_GB;

  /** { y: % annua lorda, rateo } oppure { no: 'price' | 'inflation' | 'floating' | 'terms' | 'short' | 'exdiv' } */
  function lordo(x) {
    if (x.k === 'infl') return { no: 'inflation' };
    if (x.k === 'float') return { no: 'floating' };
    if (!x.p || !x.t) return { no: 'price' };
    const s = regolamento(x.t.slice(0, 10)), corto = day(x.m) - s < MINIMO;
    if (day(x.m) <= s) return { no: 'short' };
    const q = piano(x, s);
    if (q.no) return q;
    if (corto) return { no: 'short' };
    if (stacco(x, q.date, s)) return { no: 'exdiv' };
    const { date, cedola, rateo, f, manca } = q,
      y = tasso(x.p + rateo, date.map((_, i) => [(manca + i) / f, cedola(i) + (i === date.length - 1 ? 100 : 0)]));
    return y === null ? { no: 'terms' } : { y: y * 100, rateo };
  }

  /** Cedole dopo il giorno oggi, per 100 di nominale: { prima: inizio del periodo in corso, date: [[giorno, importo]] } */
  function cedole(x, oggi) {
    const { date, prima, cedola } = piano({ ...x, r: x.r ?? 0 }, day(oggi));
    return { prima: iso(prima), date: date.map((d, i) => [iso(d), cedola(i)]).filter(([, v]) => x.k !== 'single' || v) };
  }

  /** Quanto si paga e quanto si incassa comprando con una somma, al prezzo secco p, con un ordine dato il giorno quando. Solo cedole note */
  function investi(x, somma, p, quando, lotto) {
    let n = day(quando);
    while (!target(n)) n++; // ordine in un giorno di chiusura: si esegue il primo giorno utile
    const s = regolamento(iso(n));
    if (s >= day(x.m)) return { no: 'late' };
    const q = piano(x, s);
    if (q.no) return q;
    if (stacco(x, q.date, s)) return { no: 'exdiv' };
    const minimo = ((p + q.rateo) * lotto) / 100,
      nominale = Math.floor(somma / minimo + 1e-9) * lotto,
      valori = q.date.map((_, i) => q.cedola(i)).filter(Boolean),
      cedoleTot = (valori.reduce((a, b) => a + b, 0) * nominale) / 100,
      rateo = (q.rateo * nominale) / 100,
      costo = (p * nominale) / 100 + rateo;
    return { regola: iso(s), minimo, nominale, rateo, costo, resto: somma - costo, quante: valori.length, cedole: cedoleTot, incassi: cedoleTot + nominale, utile: cedoleTot + nominale - costo };
  }

  // Quanto fidarsi del prezzo. Soglie provate su 95 schede di Borsa Italiana del 30/12/2026: vedi RENDIMENTO.md
  const VECCHIO = 7, // giorni: con un prezzo piu' vecchio il rendimento non si mostra
    POCHI = 3, // scambi in 5 giorni di Borsa, sotto i quali un prezzo solo non basta
    TANTI = 50, // scambi sopra i quali le oscillazioni sono normale mercato: resta il confronto con i titoli simili
    MOSSO = 0.3, // punti di rendimento tra il prezzo piu' basso e il piu' alto degli stessi giorni
    FUORI = 0.35; // punti di distanza dai titoli simili dello stesso Stato
  // Titoli greci dello scambio del 2012 (4,3%, 24 febbraio): sono tanti e a Milano i loro prezzi si confermano a vicenda anche quando sono fuori mercato.
  // Sei su sei, tra quelli controllati, distavano oltre 0,1 punti dal rendimento di Borsa Italiana
  const greco2012 = x => x.c === 'GR' && x.r === 4.3 && x.m.endsWith('-02-24');
  const mediana = l => {
    const o = [...l].sort((a, b) => a - b), m = o.length >> 1;
    return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
  };
  /** Per ogni titolo { y, rateo, dubbio?: 'gr2012' | 'few' | 'wide' | 'off' } oppure { no }. x.q = [scambi, minimo, massimo] */
  function valuta(titoli, oggi) {
    const esiti = new Map(titoli.map(x => [x, x.p && day(oggi) - day(x.t.slice(0, 10)) > VECCHIO && !['infl', 'float'].includes(x.k) ? { no: 'old' } : lordo(x)])),
      l = titoli.filter(x => 'y' in esiti.get(x)).map(x => ({ x, e: esiti.get(x), anni: (day(x.m) - day(oggi)) / 365.25 }));
    for (const { x, e, anni } of l) {
      const [n, min, max] = x.q;
      if (greco2012(x)) e.dubbio = 'gr2012';
      else if (n < POCHI) e.dubbio = 'few';
      else if (n < TANTI) {
        // Avvicinandosi alla scadenza il prezzo si muove da solo verso 100: quella parte non e' incertezza
        const naturale = (Math.abs(e.y) * (9 / 365)) / anni;
        if (lordo({ ...x, p: min }).y - lordo({ ...x, p: max }).y > MOSSO + naturale) e.dubbio = 'wide';
      }
    }
    // Confronto con i vicini di scadenza; si toglie un titolo alla volta, dal piu' lontano, perche' non falsi gli altri
    for (;;) {
      let peggio, quanto = FUORI;
      for (const a of l) {
        if (a.e.dubbio) continue;
        const vicini = l
          .filter(b => b !== a && b.x.c === a.x.c && b.x.u === a.x.u && (!b.e.dubbio || b.e.dubbio === 'few') && Math.abs(b.anni - a.anni) <= Math.max(1.5, a.anni / 4))
          .sort((b, c) => Math.abs(b.anni - a.anni) - Math.abs(c.anni - a.anni))
          .slice(0, 6);
        if (vicini.length < 3) continue;
        const d = Math.abs(a.e.y - mediana(vicini.map(b => b.e.y)));
        if (d > quanto) [peggio, quanto] = [a, d];
      }
      if (!peggio) return esiti;
      peggio.e.dubbio = 'off';
    }
  }
  return { lordo, valuta, inVigore, cedole, investi, cedoleAnno, regolamento: c => iso(regolamento(c)), FREQ };
})();
