// Tutti i testi della pagina, per lingua. Le chiavi devono essere le stesse in ogni lingua: lo controlla test/testi.test.mjs.
const T = {
  en: {
    loc: 'en-GB',
    banner: 'Test version. Not financial advice.',
    stale: 'Prices have not been updated since {d}. They may be out of date.',
    nav: ['Bonds', 'How it works'],
    h1: 'European government bonds',
    sub: '{n} bonds from {c} countries, with the last price traded in Milan. Open one to see its details.',
    search: 'Search', ph: 'Name, ISIN or country',
    country: 'Country', maturity: 'Maturity', currency: 'Currency', type: 'Coupon type',
    allCountry: 'All', allMaturity: 'All', allCurrency: 'All', allType: 'All',
    mat: ['Under 1 year', '1–3 years', '3–5 years', '5–10 years', 'Over 10 years'],
    filters: 'Filters', clear: 'Clear filters', none: 'No bonds match these filters', more: 'Show {n} more',
    sort: 'Sort by', asc: '{k}, ascending', desc: '{k}, descending',
    found: '{n} bonds', found1: '1 bond', countries: '{n} countries', countries1: '1 country',
    last: 'Latest prices: {d}, not real time', lastNo: 'No market price available',
    bond: 'Bond name', coupon: 'Coupon', left: 'Remaining', price: 'Price', yield: 'Gross yield', net: 'Net yield', upd: 'Last updated',
    tipPrice: 'Price per 100 of nominal value, excluding accrued interest.',
    tipYield: 'Yearly return before tax and costs, if you buy at the last traded price and hold to maturity. Indicative, not guaranteed.',
    tipNet: 'The same return after the 12.5% Italian tax. Stamp duty and bank fees are not included.',
    howTitle: 'How yields are calculated, and their limits',
    how: [
      '<b>Gross yield</b>: the compound yearly return, before tax and costs, if you buy at the price shown, hold to maturity and the issuer pays everything on time. It also assumes you reinvest the coupons at the same rate.',
      '<b>Net yield</b>: the same calculation after the 12.5% tax that people resident in Italy pay on these government bonds. It applies to the coupons and to the gain if you buy below 100. If you pay more than 100, we do not count any tax relief on that loss. Stamp duty (0.20% a year) and bank fees are not included.',
      '<b>Coupon and yield</b>: they are not the same. The yield also depends on the price you pay, shown per 100 of face value without accrued interest.',
      '<b>Not guaranteed</b>: it is an indication, not a promise or an offer. The price you get may differ, and if you sell early the result changes.',
      '<b>Price</b>: it uses the last trade in Milan, not a live quote. That trade can be days old or away from the current market: check “Last updated” for each bond. After 7 days without trades we no longer show a yield.',
      '<b>Uncertain price</b>: we mark a yield this way, and list it after the others, when the bond had fewer than 3 trades in 5 market days, when its recent prices give very different yields, or when it is far from similar bonds of the same country. We always do it for the Greek bonds from the 2012 exchange, whose trades in Milan are often off the market. It is an automatic check and can miss some cases.',
      '<b>Close to maturity</b>: a few cents of price change the yield a lot, so under 1 year we show only one decimal.',
      '<b>Coupon frequency</b>: our data does not include it, so we assume each country’s usual rule: two payments a year for Italy and the United Kingdom, one for the others. For Italian retail bonds (BTP Valore, Futura, Più) we use their own schedule.',
      '<b>New bonds</b>: the first coupon can be shorter or longer than usual. We treat it as regular.',
      '<b>Currency</b>: for bonds in GBP, NOK or CHF, exchange-rate gains and losses are not included.',
      '<b>Not calculated</b>: inflation-linked and floating-rate bonds, maturities under 3 months, bonds without a recent price and gilts close to a coupon date.'
    ],
    na: 'Not available',
    noYield: { short: 'Under 3\u00a0months', inflation: 'Depends on inflation', floating: 'Depends on rates', price: 'Not available', old: 'Price too old', terms: 'Not available', exdiv: 'Not available' },
    fixed: 'Fixed', step: 'Step-up', stepz: 'Step-up, then {z}%', infl: 'Inflation-linked', float: 'Floating', floatn: 'Floating, resets every 6 months',
    zero: 'Zero coupon', single: 'One payment at maturity', tot: '{r}% in total', nocoupon: 'No', plus: '{r}% + inflation', plusInfl: '+ inflation',
    matures: 'Matures {d}', details: 'Details of {b}',
    unsure: 'Uncertain price', fx: 'Exchange-rate risk',
    why: {
      gr2012: 'This bond comes from the 2012 Greek debt exchange. Its trades in Milan are often far from the market.',
      few: 'Fewer than 3 trades in the last 5 market days: this price may not reflect the market.',
      wide: 'Recent trades are at quite different prices, so the yield could be noticeably higher or lower.',
      off: 'This yield is far from similar bonds of the same country. The last trade may not reflect the market.',
      near: 'The bond matures in less than a year: a few cents of price change this yield a lot.',
      fx: 'This bond pays in {u}. If the exchange rate moves, your return in euros changes too.'
    },
    whyNo: {
      short: 'It matures in less than 3 months: a yearly yield would be misleading.', inflation: 'Future payments depend on inflation, which nobody knows yet.',
      floating: 'Future coupons depend on market rates, which nobody knows yet.', price: 'We have no recent trade in Milan for this bond.',
      old: 'The last trade is more than 7 days old: a yield based on it could be misleading.', terms: 'We do not have all the terms of this bond.',
      exdiv: 'It is close to a coupon date, and the next coupon may go to the seller.'
    },
    back: 'All bonds', facts: 'Main facts', perYear: 'Coupon payments a year', none0: 'None', trades: 'Trades in the last 5 market days', range: 'Price range in those days', to: '{a} to {b}',
    example: 'Example: {s} of face value', pay: 'You pay about', payNote: 'Price {p}, plus {a} of interest already accrued', year: 'You receive each year', yearStep: 'At the current rate. It rises later', end: 'You get back at maturity', endOne: 'Including the single coupon', exampleNote: 'Before tax and costs, at the last traded price. Some bonds have a larger minimum purchase.',
    foot: [
      ['Prices', 'Market data by Sparcero. Last trades in Milan, on MOT and EuroTLX. Not in real time.'],
      ['Bonds', 'ESMA FIRDS register and Italian Ministry of Economy. We process the data ourselves: these sources have not checked or approved the site.'],
      ['Privacy', 'No account, no cookies, no tracking. We only save the language you choose, in your browser. The site is hosted by GitHub, which records visitors’ IP addresses for security.'],
      ['Found a mistake?', '<a href="https://github.com/elpari-dev/ciaobond-test/issues">Report it on GitHub</a>']
    ],
    footNote: 'For information only: not financial advice, nor an invitation to buy. Check the data with your bank before you invest.'
  },
  it: {
    loc: 'it-IT',
    banner: 'Versione di prova. Non è una consulenza finanziaria.',
    stale: 'I prezzi non si aggiornano dal {d}. Possono essere superati.',
    nav: ['Titoli', 'Come funziona'],
    h1: 'Titoli di Stato europei',
    sub: "{n} titoli di {c} Paesi, con l'ultimo prezzo scambiato a Milano. Apri un titolo per vedere i dettagli.",
    search: 'Cerca', ph: 'Nome, ISIN o Paese',
    country: 'Paese', maturity: 'Scadenza', currency: 'Valuta', type: 'Tipo di cedola',
    allCountry: 'Tutti', allMaturity: 'Tutte', allCurrency: 'Tutte', allType: 'Tutti',
    mat: ['Meno di 1 anno', '1–3 anni', '3–5 anni', '5–10 anni', 'Oltre 10 anni'],
    filters: 'Filtri', clear: 'Togli i filtri', none: 'Nessun titolo con questi filtri', more: 'Mostra altri {n}',
    sort: 'Ordina per', asc: '{k}, crescente', desc: '{k}, decrescente',
    found: '{n} titoli', found1: '1 titolo', countries: '{n} Paesi', countries1: '1 Paese',
    last: 'Ultimi prezzi: {d}, non in tempo reale', lastNo: 'Nessun prezzo di mercato disponibile',
    bond: 'Titolo', coupon: 'Cedola', left: 'Vita residua', price: 'Prezzo', yield: 'Rendimento lordo', net: 'Rendimento netto', upd: 'Aggiornato il',
    tipPrice: 'Prezzo per 100 di valore nominale, cedola maturata esclusa.',
    tipYield: "Quanto rende all'anno, prima di tasse e costi, se compri all'ultimo prezzo scambiato e tieni fino alla scadenza. Indicativo, non garantito.",
    tipNet: "Lo stesso rendimento dopo l'imposta italiana del 12,5%. Bollo e spese della banca non sono compresi.",
    howTitle: 'Come si calcolano i rendimenti, e i loro limiti',
    how: [
      "<b>Rendimento lordo</b>: il rendimento annuo composto, prima di tasse e costi, se compri al prezzo mostrato, tieni fino alla scadenza e lo Stato paga tutto nei tempi. Presume anche di reinvestire le cedole allo stesso tasso.",
      "<b>Rendimento netto</b>: lo stesso conto dopo l'imposta del 12,5% che chi risiede in Italia paga su questi titoli di Stato. Si applica alle cedole e al guadagno di chi compra sotto 100. Se paghi più di 100, non contiamo nessun recupero fiscale su quella perdita. Bollo (0,20% l'anno) e spese della banca non sono compresi.",
      '<b>Cedola e rendimento</b>: non sono la stessa cosa. Il rendimento dipende anche dal prezzo che paghi, indicato per 100 di valore nominale senza la cedola maturata.',
      "<b>Non è garantito</b>: è un'indicazione, non una promessa né un'offerta. Il prezzo che trovi può essere diverso e, se vendi prima, il risultato cambia.",
      "<b>Prezzo</b>: si usa l'ultimo scambio a Milano, non una quotazione in tempo reale. Può essere di giorni fa o lontano dal mercato di adesso: controlla “Aggiornato il” per ogni titolo. Dopo 7 giorni senza scambi non mostriamo più il rendimento.",
      "<b>Prezzo incerto</b>: segniamo così un rendimento, e lo mettiamo dopo gli altri, quando il titolo ha avuto meno di 3 scambi in 5 giorni di Borsa, quando i suoi prezzi recenti danno rendimenti molto diversi, o quando è lontano dai titoli simili dello stesso Stato. Lo facciamo sempre per i titoli greci dello scambio del 2012, che a Milano si scambiano spesso a prezzi lontani dal mercato. È un controllo automatico e qualche caso può sfuggire.",
      '<b>Vicino alla scadenza</b>: pochi centesimi di prezzo spostano molto il rendimento, quindi sotto 1 anno mostriamo un solo decimale.',
      '<b>Frequenza delle cedole</b>: nei nostri dati non c’è, quindi presumiamo la regola abituale di ogni Stato: due pagamenti l’anno per Italia e Regno Unito, uno per gli altri. Per i titoli italiani per risparmiatori (BTP Valore, Futura, Più) usiamo il loro calendario.',
      '<b>Titoli nuovi</b>: la prima cedola può essere più corta o più lunga del normale. La trattiamo come regolare.',
      '<b>Valuta</b>: per i titoli in GBP, NOK o CHF non sono compresi guadagni e perdite sul cambio.',
      "<b>Non si calcola</b>: titoli legati all'inflazione o a tasso variabile, scadenze sotto i 3 mesi, titoli senza un prezzo recente e Gilt vicini allo stacco della cedola."
    ],
    na: 'Non disponibile',
    noYield: { short: 'Meno di 3\u00a0mesi', inflation: "Dipende dall'inflazione", floating: 'Dipende dai tassi', price: 'Non disponibile', old: 'Prezzo troppo vecchio', terms: 'Non disponibile', exdiv: 'Non disponibile' },
    fixed: 'Fissa', step: 'Crescente', stepz: 'Crescente, poi {z}%', infl: "Legata all'inflazione", float: 'Variabile', floatn: 'Variabile, cambia ogni 6 mesi',
    zero: 'Senza cedola', single: 'Tutta alla scadenza', tot: '{r}% in tutto', nocoupon: 'No', plus: '{r}% + inflazione', plusInfl: '+ inflazione',
    matures: 'Scade il {d}', details: 'Dettagli di {b}',
    unsure: 'Prezzo incerto', fx: 'Rischio cambio',
    why: {
      gr2012: 'Questo titolo viene dallo scambio del debito greco del 2012. A Milano i suoi scambi sono spesso lontani dal mercato.',
      few: 'Meno di 3 scambi negli ultimi 5 giorni di Borsa: questo prezzo può non rappresentare il mercato.',
      wide: 'Gli scambi recenti sono a prezzi piuttosto diversi: il rendimento potrebbe essere sensibilmente più alto o più basso.',
      off: "Questo rendimento è lontano dai titoli simili dello stesso Stato. L'ultimo scambio può non rappresentare il mercato.",
      near: 'Il titolo scade tra meno di un anno: pochi centesimi di prezzo spostano molto questo rendimento.',
      fx: 'Questo titolo paga in {u}. Se il cambio si muove, cambia anche quanto ti rende in euro.'
    },
    whyNo: {
      short: 'Scade tra meno di 3 mesi: un rendimento annuo sarebbe fuorviante.', inflation: "I pagamenti futuri dipendono dall'inflazione, che nessuno conosce ancora.",
      floating: 'Le cedole future dipendono dai tassi di mercato, che nessuno conosce ancora.', price: 'Non abbiamo scambi recenti a Milano per questo titolo.',
      old: "L'ultimo scambio ha più di 7 giorni: un rendimento calcolato su quel prezzo potrebbe essere fuorviante.", terms: 'Non abbiamo tutte le condizioni di questo titolo.',
      exdiv: 'È vicino allo stacco della cedola, e la prossima potrebbe spettare a chi vende.'
    },
    back: 'Tutti i titoli', facts: 'Dati principali', perYear: "Pagamenti della cedola all'anno", none0: 'Nessuno', trades: 'Scambi negli ultimi 5 giorni di Borsa', range: 'Prezzi in quei giorni', to: 'da {a} a {b}',
    example: 'Esempio: {s} di valore nominale', pay: 'Paghi circa', payNote: 'Prezzo {p}, più {a} di cedola già maturata', year: 'Ricevi ogni anno', yearStep: 'Al tasso di adesso. Più avanti sale', end: 'Alla scadenza ti restituiscono', endOne: 'Compresa la cedola unica', exampleNote: "Prima di tasse e costi, all'ultimo prezzo scambiato. Per alcuni titoli l'acquisto minimo è più alto.",
    foot: [
      ['Prezzi', 'Market data by Sparcero. Ultimi scambi a Milano, su MOT ed EuroTLX. Non in tempo reale.'],
      ['Titoli', "Registro FIRDS dell'ESMA e Ministero dell'Economia. I dati sono rielaborati da noi: questi enti non hanno verificato né approvato il sito."],
      ['Privacy', 'Nessun account, nessun cookie, nessun tracciamento. Salviamo solo la lingua che scegli, nel tuo browser. Il sito è ospitato da GitHub, che registra gli indirizzi IP dei visitatori per sicurezza.'],
      ['Hai trovato un errore?', '<a href="https://github.com/elpari-dev/ciaobond-test/issues">Segnalalo su GitHub</a>']
    ],
    footNote: 'Strumento informativo: non è una consulenza finanziaria né un invito a comprare. Prima di investire verifica i dati con la tua banca.'
  }
};
/** Fondo pagina, uguale con e senza JavaScript */
const piede = t => `<p>${t.footNote}</p><dl>${t.foot.map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
