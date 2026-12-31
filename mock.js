// La pagina: filtri, ordinamento, lista. Testi in testi.js, titoli in dati.js, prezzi in prezzi.js, calcolo in rendimento.js, ricerca in cerca.js, scheda in scheda.js.
const $ = s => document.querySelector(s),
  f = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const OGGI = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()), // AAAA-MM-GG in Italia
  day = s => Date.parse(s + 'T00:00Z') / 864e5,
  fra = anni => +OGGI.slice(0, 4) + anni + OGGI.slice(4); // data fra N anni: nel formato ISO si confronta come testo
const KT = { fixed: ['fixed'], step: ['step', 'stepx'], infl: ['infl'], float: ['float'], zero: ['zero', 'single'] };
const FASCE = [[0, 1], [1, 3], [3, 5], [5, 10], [10, 200]];
const FERMI = 5; // giorni senza prezzi nuovi dopo i quali si avvisa: i ponti piu' lunghi ne durano 5
const vivi = B.filter(x => x.m > OGGI); // i titoli scaduti spariscono da soli
for (const x of vivi) [x.p, x.t, ...x.q] = PREZZI.p[x.i] ?? [null, null];
for (const [x, r] of RENDIMENTO.valuta(vivi, OGGI)) {
  x.y = r.y ?? null; // lordo
  x.w = r.w ?? null; // netto
  x.no = r.no; // perche' il rendimento non c'e'
  x.dubbio = r.dubbio; // perche' il prezzo e' incerto
  x.rateo = r.rateo;
}

const q = new URLSearchParams(location.search);
// Chiave diversa da quella del sito vero, che sta sullo stesso dominio. Il browser puo' negare la memoria
const memoria = { leggi: () => { try { return localStorage.getItem('ciaobond-test-lingua'); } catch { return null; } }, scrivi: v => { try { localStorage.setItem('ciaobond-test-lingua', v); } catch {} } };
const scelta = [q.get('l'), memoria.leggi(), ...navigator.languages.map(l => l.slice(0, 2).toLowerCase())].find(l => l && Object.hasOwn(T, l));
let L = scelta ?? 'en',
  t = T[L],
  F = { q: q.get('q') || '', c: q.get('c') || '', m: Object.hasOwn(FASCE, q.get('m')) && /^\d$/.test(q.get('m')) ? q.get('m') : '', u: q.get('u') || '', k: Object.hasOwn(KT, q.get('k')) ? q.get('k') : '' },
  S = ['m', 1],
  show = 40;
const aperti = new Set(); // titoli con i dettagli aperti, sul telefono

let N, P, Y, Y1, D, M, C, resta, fa;
function formati() {
  const l = t.loc,
    z = { timeZone: 'UTC' },
    unita = (unit, o) => new Intl.NumberFormat(l, { style: 'unit', unit, unitDisplay: 'long', ...o });
  N = new Intl.NumberFormat(l, { maximumFractionDigits: 3 });
  P = new Intl.NumberFormat(l, { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  Y = new Intl.NumberFormat(l, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  Y1 = new Intl.NumberFormat(l, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const rel = new Intl.RelativeTimeFormat(l);
  fa = x => rel.format(day(x.t.slice(0, 10)) - day(OGGI), 'day');
  D = new Intl.DateTimeFormat(l, { ...z, day: 'numeric', month: 'short', year: 'numeric' });
  M = new Intl.DateTimeFormat(l, { ...z, month: 'short', year: 'numeric' });
  C = new Intl.DisplayNames(l, { type: 'region' });
  const y = unita('year', { maximumFractionDigits: 1 }), m = unita('month'), g = unita('day');
  resta = x => {
    const d = day(x.m) - day(OGGI), k = Math.round((d / 365.25) * 12);
    return d < 31 ? g.format(d) : k < 24 ? m.format(k) : y.format(Math.round(k / 1.2) / 10);
  };
}
const nome = x =>
  `${x.n} ${x.k === 'zero' && x.n === 'BOT' ? D.format(new Date(x.m)) : (x.noRate || ['zero', 'float', 'single'].includes(x.k) ? '' : N.format(x.r) + '% ') + M.format(new Date(x.m))}`;
const cedola = x =>
  x.r === null ? t.na
  : x.k === 'zero' ? t.nocoupon
  : x.k === 'infl' ? f(t.plus, { r: N.format(x.r) })
  : x.k === 'single' ? f(t.tot, { r: N.format(x.r) })
  : N.format(x.r) + '%';
const tipo = x => (x.k === 'step' ? f(t.stepz, { z: N.format(x.z) }) : x.k === 'float' && x.r !== null ? t.floatn : t[x.k]);
const vicino = x => x.m < fra(1);
const vecchio = x => x.t && x.t.slice(0, 10) < PREZZI.giorno;
const rende = (x, k = 'y') => (x[k] === null ? null : (vicino(x) ? Y1 : Y).format(x[k]) + '%'),
  perche = x => t.noYield[x.no];
const quando = x => D.format(new Date(x.t.slice(0, 10)));

// Colonne: valore da ordinare e chiave del nome. null va sempre in fondo, in tutte e due le direzioni.
const COL = {
  n: ['bond', nome],
  c: ['country', x => x.c], // nella lista si legge il codice ISO, quindi si ordina per codice
  u: ['currency', x => x.u],
  r: ['coupon', x => (x.k === 'single' ? x.r / 5 : x.r)], // la cedola unica copre cinque anni
  m: ['maturity', x => day(x.m)],
  p: ['price', x => x.p || null],
  y: ['yield', x => x.y],
  w: ['net', x => x.w],
  t: ['upd', x => (x.t ? day(x.t.slice(0, 10)) : null)]
};
if (Object.hasOwn(COL, q.get('s'))) S = [q.get('s'), q.get('d') === '-1' ? -1 : 1];
function ordina(l) {
  const [k, verso] = S,
    v = COL[k][1],
    testo = new Intl.Collator(L, { numeric: true }),
    // per rendimento, quelli con un prezzo incerto vengono dopo gli altri in tutte e due le direzioni
    incerto = x => ('yw'.includes(k) && x.dubbio ? 1 : 0);
  return l
    .map(x => [x, v(x)])
    .sort(([a, x], [b, y]) =>
      (x === null) - (y === null) ||
      incerto(a) - incerto(b) ||
      (x === null ? 0 : (typeof x === 'string' ? testo.compare(x, y) : x - y) * verso) ||
      a.m.localeCompare(b.m) || a.i.localeCompare(b.i))
    .map(([x]) => x);
}
function filtra() {
  const trova = CERCA.prepara(F.q),
    [lo, hi] = F.m ? FASCE[F.m].map(fra) : ['', '9999'];
  return vivi.filter(x =>
    !((F.m && (x.m < lo || x.m >= hi)) || (F.c && x.c !== F.c) || (F.u && x.u !== F.u) || (F.k && !KT[F.k].includes(x.k))) && trova(x));
}

const sel = (id, l, o, v, c = 'f') =>
  `<label class="${c}">${l}<select id="${id}">${o.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
/** Lingua, filtri e ordine nell'indirizzo: si ricarica, si salva e si condivide */
function indirizzo() {
  const p = new URLSearchParams();
  if (q.has('l')) p.set('l', L);
  for (const k in F) if (F[k]) p.set(k, F[k]);
  if (S.join('') !== 'm1') { p.set('s', S[0]); if (S[1] < 0) p.set('d', '-1'); }
  const s = String(p);
  history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '') + location.hash);
}
function page() {
  t = T[L];
  formati();
  document.documentElement.lang = L;
  $('#lang').value = L;
  $('#avviso-test').textContent = t.banner;
  $('#nav').innerHTML = t.nav.map((n, i) => `<a href="${['#', '#' + METODO][i]}">${n}</a>`).join('');
  $('#pie').innerHTML = piede(t);
  const fermi = day(OGGI) - day(PREZZI.giorno) > FERMI;
  $('#fermi').hidden = !fermi;
  $('#fermi').textContent = fermi ? f(t.stale, { d: D.format(new Date(PREZZI.giorno)) }) : '';
  const quanti = u => vivi.filter(x => x.u === u).length,
    paesi = [...new Set(vivi.map(x => x.c))].map(c => [c, C.of(c)]).sort((a, b) => a[1].localeCompare(b[1])),
    valute = [...new Set(vivi.map(x => x.u))].sort((a, b) => quanti(b) - quanti(a)).map(u => [u, u]);
  if (!paesi.some(([c]) => c === F.c)) F.c = '';
  if (!valute.some(([u]) => u === F.u)) F.u = '';
  $('#app').innerHTML = `<div id="elenco"><section class="band paper testa"><h1>${t.h1}</h1><p>${f(t.sub, { n: vivi.length, c: paesi.length })}</p>
<div class="filters cat" id="box"><label>${t.search}<input id="q" type="search" placeholder="${t.ph}"></label><button class="btn" id="f-apri" aria-expanded="false" aria-controls="box">${t.filters}</button>
${sel('c', t.country, [['', t.allCountry], ...paesi.map(([c, n]) => [c, `${n} (${c})`])], F.c)}${sel('m', t.maturity, [['', t.allMaturity], ...t.mat.map((n, i) => [String(i), n])], F.m)}${sel('u', t.currency, [['', t.allCurrency], ...valute], F.u)}${sel('k', t.type, [['', t.allType], ...Object.keys(KT).map(k => [k, t[k]])], F.k)}
${sel('s', t.sort, Object.entries(COL).flatMap(([k, [n]]) => [[k + '1', t[n] + ' ↑'], [k + '-1', t[n] + ' ↓']]), S.join(''), 'ord')}</div></section>
<section class="band"><div class="found"><p id="n" role="status"></p><button class="btn" id="x">${t.clear}</button></div><details class="come" id="come"><summary>${t.howTitle}</summary><ul>${t.how.map(r => `<li>${r}</li>`).join('')}</ul></details><div class="r cap" id="cap"></div><ul class="tab" id="l"></ul><p id="piu" style="margin:24px 0 0"></p></section></div><div id="scheda" hidden></div>`;
  $('#q').value = F.q;
  $('#q').oninput = e => { F.q = e.target.value; show = 40; lista(); };
  for (const k of 'cmuk') $('#' + k).onchange = e => { F[k] = e.target.value; show = 40; lista(); };
  $('#s').onchange = e => { S = [e.target.value[0], +e.target.value.slice(1)]; lista(); };
  $('#f-apri').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('#box').classList.toggle('aperti'));
  $('#x').onclick = () => { F = { q: '', c: '', m: '', u: '', k: '' }; show = 40; page(); };
  // Intestazioni fisse: si aggiornano solo frecce e stato, cosi' chi usa la tastiera non perde il posto
  $('#cap').innerHTML = [['n', t.bond + ' / ISIN'], ['c'], ['u', , 'cu'], ['r'], ['m'], ['p', , 'p', t.tipPrice], ['y', , 'p y', t.tipYield], ['w', , 'p w', t.tipNet], ['t', , 'p']]
    .map(([k, nomeCol = t[COL[k][0]], classe = '', tip]) =>
      `<div class="${classe}" data-col="${k}"><button data-s="${k}"${tip ? ` class="con-tip" aria-describedby="tip-${k}"` : ''}><span>${nomeCol}</span></button>${tip ? `<span class="tip" role="tooltip" id="tip-${k}">${tip}</span>` : ''}</div>`)
    .join('');
  document.querySelectorAll('[data-s]').forEach(b => {
    b.onclick = () => { S = S[0] === b.dataset.s ? [S[0], -S[1]] : [b.dataset.s, 1]; lista(); };
    b.onkeydown = e => { if (e.key === 'Escape') b.blur(); };
  });
  lista();
  vista();
}
const paese = x => `<abbr title="${C.of(x.c)}">${x.c}</abbr><svg class="flag" aria-hidden="true"><use href="#flag-${x.c}"/></svg>`;
/** Rendimento assente: un trattino, il motivo passando il mouse o con il lettore di schermo */
const vuoto = x => `<span class="na" role="img" title="${perche(x)}" aria-label="${perche(x)}">–</span>`;
const no = (s = t.na) => `<span class="na">${s}</span>`;
function riga(x) {
  const n = nome(x), scade = D.format(new Date(x.m)), y = rende(x), w = rende(x, 'w'), agg = x.t && quando(x), id = 'd-' + x.i, su = aperti.has(x.i);
  // Sul telefono, se si ordina per un dato nascosto, quel dato compare nella riga
  const extra = { u: x.u, r: cedola(x), y: y ?? perche(x), w: w ?? perche(x), t: agg || t.na }[S[0]];
  const nota = y && x.dubbio ? `<small>${t.unsure}</small>` : '';
  // La cedola fissa e' il caso normale: si scrive solo quando e' di un altro tipo
  const [ced, sotto] = x.r === null ? [t.na, t[x.k]] : x.k === 'infl' ? [N.format(x.r) + '%', t.plusInfl] : [cedola(x), { step: t.step, float: t.float, single: t.single }[x.k]];
  return `<li><a class="r" href="#${x.i}">
<span class="n solo-pc"><b>${n}</b><small>${x.i}</small></span><span class="solo-pc">${paese(x)}${x.u === 'EUR' ? '' : `<small class="val">${x.u}</small>`}</span><span class="cu solo-pc">${x.u}</span><span class="solo-pc">${ced}${sotto ? `<small>${sotto}</small>` : ''}</span><span class="solo-pc data">${scade}<small>${resta(x)}</small></span><span class="p solo-pc">${x.p ? P.format(x.p) : no('–')}</span><span class="p y solo-pc">${y ? y + nota : vuoto(x)}</span><span class="p w solo-pc${x.dubbio ? ' dubbio' : ''}">${w ? `<b>${w}</b>` : vuoto(x)}</span><span class="p solo-pc data">${agg || no('–')}</span>
<span class="solo-tel"><span class="a"><b>${n}</b>${x.p ? `<b class="pr">${P.format(x.p)}</b>` : no()}</span><span class="l"><span>${paese(x)}${x.u === 'EUR' ? '' : ' · ' + x.u} · ${x.i}</span></span><span class="l"><span>${f(t.matures, { d: scade })}</span>${extra ? `<b>${extra}</b>` : vecchio(x) ? `<span>${fa(x)}</span>` : ''}</span>${'yw'.includes(S[0]) && nota ? `<span class="l"><span></span><span>${t.unsure}</span></span>` : ''}</span></a>
<button class="apri" data-i="${x.i}" aria-expanded="${su}" aria-controls="${id}" aria-label="${f(t.details, { b: n })}"></button>
<dl class="altro" id="${id}"${su ? '' : ' hidden'}><div><dt>${t.coupon}</dt><dd>${ced}${sotto ? `<small>${sotto}</small>` : ''}</dd></div><div><dt>${t.yield}</dt><dd>${y ?? perche(x)}${nota}</dd></div><div><dt>${t.net}</dt><dd>${w ?? '–'}</dd></div><div><dt>${t.left}</dt><dd>${resta(x)}</dd></div><div><dt>${t.currency}</dt><dd>${x.u}</dd></div><div><dt>${t.upd}</dt><dd>${agg || t.na}</dd></div></dl></li>`;
}
function lista() {
  const r = ordina(filtra()), paesi = new Set(r.map(x => x.c)).size,
    ultimo = r.reduce((a, x) => (x.t && (!a || x.t > a.t) ? x : a), null);
  $('#n').innerHTML = [
    `<b>${r.length === 1 ? t.found1 : f(t.found, { n: r.length })}</b>`,
    ...(r.length ? [paesi === 1 ? t.countries1 : f(t.countries, { n: paesi }), ultimo ? f(t.last, { d: quando(ultimo) }) : t.lastNo, 'Market data by Sparcero'] : [])
  ].join(' · ');
  indirizzo();
  $('#x').hidden = !Object.values(F).some(Boolean);
  const attivi = [F.c, F.m, F.u, F.k].filter(Boolean).length;
  $('#f-apri').textContent = t.filters + (attivi ? ` (${attivi})` : '');
  $('#s').value = S.join('');
  document.querySelectorAll('[data-col]').forEach(d => {
    const k = d.dataset.col, nomeCol = t[COL[k][0]], b = d.firstElementChild;
    if (k === S[0]) {
      d.dataset.verso = S[1] > 0 ? 'su' : 'giu';
      b.setAttribute('aria-label', f(S[1] > 0 ? t.asc : t.desc, { k: nomeCol }));
    } else {
      delete d.dataset.verso;
      b.removeAttribute('aria-label');
    }
  });
  $('#l').innerHTML = r.slice(0, show).map(riga).join('') || `<li><h2>${t.none}</h2></li>`;
  $('#piu').innerHTML = r.length > show ? `<button class="btn main">${f(t.more, { n: r.length - show })}</button>` : '';
  const m = $('#piu button');
  if (m) m.onclick = () => { show = 9999; lista(); };
}
$('#app').addEventListener('click', e => {
  const b = e.target.closest('.apri');
  if (!b) return;
  const su = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', su);
  $('#d-' + b.dataset.i).hidden = !su;
  aperti[su ? 'add' : 'delete'](b.dataset.i);
});
$('#lang').onchange = e => { L = e.target.value; memoria.scrivi(L); page(); };
addEventListener('hashchange', () => vista(true));
page();
window.pronto = true; // da qui in poi l'avviso di caricamento di index.html non serve piu'
