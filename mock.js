// La pagina: filtri, ordinamento, lista. Testi in testi.js, titoli in dati.js, calcolo in rendimento.js.
const $ = s => document.querySelector(s),
  f = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const OGGI = '2026-12-30', // giorno a cui sono fermi i dati
  day = s => Date.parse(s + 'T00:00Z') / 864e5,
  fra = anni => +OGGI.slice(0, 4) + anni + OGGI.slice(4); // data fra N anni: nel formato ISO si confronta come testo
const KT = { fixed: ['fixed'], step: ['step', 'stepx'], infl: ['infl'], float: ['float'], zero: ['zero', 'single'] };
const FASCE = [[0, 1], [1, 3], [3, 5], [5, 10], [10, 200]];
for (const x of B) {
  const r = RENDIMENTO.lordo(x);
  x.y = r.y ?? null;
  x.no = r.no; // perche' il rendimento non c'e'
}

const q = new URLSearchParams(location.search);
let L = Object.hasOwn(T, q.get('l')) ? q.get('l') : 'en',
  t = T[L],
  F = { q: q.get('q') || '', c: q.get('c') || '', m: '', u: '', k: Object.hasOwn(KT, q.get('k')) ? q.get('k') : '' },
  S = ['m', 1],
  show = 40;
const aperti = new Set(); // titoli con i dettagli aperti, sul telefono

let N, P, Y, D, M, H, C, resta;
function formati() {
  const l = t.loc,
    z = { timeZone: 'UTC' },
    unita = (unit, o) => new Intl.NumberFormat(l, { style: 'unit', unit, unitDisplay: 'long', ...o });
  N = new Intl.NumberFormat(l, { maximumFractionDigits: 3 });
  P = new Intl.NumberFormat(l, { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  Y = new Intl.NumberFormat(l, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  D = new Intl.DateTimeFormat(l, { ...z, day: 'numeric', month: 'short', year: 'numeric' });
  M = new Intl.DateTimeFormat(l, { ...z, month: 'short', year: 'numeric' });
  H = new Intl.DateTimeFormat(l, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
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
const rende = x => (x.y === null ? null : Y.format(x.y) + '%'),
  perche = x => t.noYield[x.no];
const quando = x => [D.format(new Date(x.t.slice(0, 10))), H.format(new Date(x.t))];

// Colonne: valore da ordinare e chiave del nome. null va sempre in fondo, in tutte e due le direzioni.
const COL = {
  n: ['bond', nome],
  c: ['country', x => C.of(x.c)],
  u: ['currency', x => x.u],
  r: ['coupon', x => (x.k === 'single' ? x.r / 5 : x.r)], // la cedola unica copre cinque anni
  m: ['maturity', x => day(x.m)],
  e: ['left', x => day(x.m)],
  p: ['price', x => x.p || null],
  y: ['yield', x => x.y],
  t: ['upd', x => (x.t ? Date.parse(x.t) : null)]
};
if (Object.hasOwn(COL, q.get('s'))) S = [q.get('s'), q.get('d') === '-1' ? -1 : 1];
function ordina(l) {
  const [k, verso] = S,
    v = COL[k][1],
    testo = new Intl.Collator(L, { numeric: true });
  return l
    .map(x => [x, v(x)])
    .sort(([a, x], [b, y]) =>
      (x === null) - (y === null) ||
      (x === null ? 0 : (typeof x === 'string' ? testo.compare(x, y) : x - y) * verso) ||
      a.m.localeCompare(b.m) || a.i.localeCompare(b.i))
    .map(([x]) => x);
}
const EN = new Intl.DisplayNames('en', { type: 'region' }), IT = new Intl.DisplayNames('it', { type: 'region' });
function filtra() {
  const parole = F.q.toLowerCase().trim().split(/\s+/).filter(Boolean),
    [lo, hi] = F.m ? FASCE[F.m].map(fra) : ['', '9999'];
  return B.filter(x => {
    if ((F.m && (x.m < lo || x.m >= hi)) || (F.c && x.c !== F.c) || (F.u && x.u !== F.u) || (F.k && !KT[F.k].includes(x.k))) return false;
    const s = `${x.i} ${nome(x)} ${EN.of(x.c)} ${IT.of(x.c)}`.toLowerCase();
    return parole.every(p => s.includes(p));
  });
}

const sel = (id, l, o, v, c = 'f') =>
  `<label class="${c}">${l}<select id="${id}">${o.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
function page() {
  t = T[L];
  formati();
  document.documentElement.lang = L;
  $('#lang').value = L;
  $('#avviso-test').textContent = t.banner;
  $('#nav').innerHTML = t.nav.map((n, i) => `<a href="#"${i ? '' : ' aria-current="page"'}>${n}</a>`).join('');
  const quanti = u => B.filter(x => x.u === u).length,
    paesi = [...new Set(B.map(x => x.c))].map(c => [c, C.of(c)]).sort((a, b) => a[1].localeCompare(b[1])),
    valute = [...new Set(B.map(x => x.u))].sort((a, b) => quanti(b) - quanti(a)).map(u => [u, u]);
  if (!paesi.some(([c]) => c === F.c)) F.c = '';
  $('#app').innerHTML = `<section class="band paper testa"><h1>${t.h1}</h1><p>${f(t.sub, { n: B.length, c: paesi.length })} <a href="#">${t.calc}</a></p>
<div class="filters cat" id="box"><label>${t.search}<input id="q" type="search" placeholder="${t.ph}"></label><button class="btn" id="f-apri" aria-expanded="false" aria-controls="box">${t.filters}</button>
${sel('c', t.country, [['', t.allCountry], ...paesi], F.c)}${sel('m', t.maturity, [['', t.allMaturity], ...t.mat.map((n, i) => [String(i), n])], F.m)}${sel('u', t.currency, [['', t.allCurrency], ...valute], F.u)}${sel('k', t.type, [['', t.allType], ...Object.keys(KT).map(k => [k, t[k]])], F.k)}
${sel('s', t.sort, Object.entries(COL).flatMap(([k, [n]]) => [[k + '1', t[n] + ' ↑'], [k + '-1', t[n] + ' ↓']]), S.join(''), 'ord')}</div></section>
<section class="band"><div class="found"><p id="n" role="status"></p><button class="btn" id="x">${t.clear}</button></div><p class="hint resa-nota">${t.note} <span>Market data by Sparcero</span></p><details class="come" id="come"><summary>${t.howTitle}</summary><ul>${t.how.map(r => `<li>${r}</li>`).join('')}</ul></details><div class="r cap" id="cap"></div><ul class="tab" id="l"></ul><p id="piu" style="margin:24px 0 0"></p></section>`;
  $('#q').value = F.q;
  $('#q').oninput = e => { F.q = e.target.value; show = 40; lista(); };
  for (const k of 'cmuk') $('#' + k).onchange = e => { F[k] = e.target.value; show = 40; lista(); };
  $('#s').onchange = e => { S = [e.target.value[0], +e.target.value.slice(1)]; lista(); };
  $('#f-apri').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('#box').classList.toggle('aperti'));
  $('#x').onclick = () => { F = { q: '', c: '', m: '', u: '', k: '' }; show = 40; page(); };
  // Intestazioni fisse: si aggiornano solo frecce e stato, cosi' chi usa la tastiera non perde il posto
  $('#cap').innerHTML = [['n', t.bond + ' / ISIN'], ['c'], ['u', , 'cu'], ['r'], ['m'], ['e', , 're'], ['p', , 'p', t.tipPrice], ['y', , 'p y', t.tipYield], ['t']]
    .map(([k, nomeCol = t[COL[k][0]], classe = '', tip]) =>
      `<div class="${classe}" data-col="${k}"><button data-s="${k}"${tip ? ` class="con-tip" aria-describedby="tip-${k}"` : ''}><span>${nomeCol}</span></button>${tip ? `<span class="tip" role="tooltip" id="tip-${k}">${tip}</span>` : ''}</div>`)
    .join('');
  document.querySelectorAll('[data-s]').forEach(b => {
    b.onclick = () => { S = S[0] === b.dataset.s ? [S[0], -S[1]] : [b.dataset.s, 1]; lista(); };
    b.onkeydown = e => { if (e.key === 'Escape') b.blur(); };
  });
  lista();
}
const no = (s = t.na) => `<span class="na">${s}</span>`;
function riga(x) {
  const n = nome(x), scade = D.format(new Date(x.m)), y = rende(x), agg = x.t && quando(x), id = 'd-' + x.i, su = aperti.has(x.i);
  // Sul telefono, se si ordina per un dato nascosto, quel dato compare nella riga
  const extra = { u: x.u, r: cedola(x), e: resta(x), y: y ?? perche(x), t: agg ? agg[0] : t.na }[S[0]];
  return `<li><a class="r" href="#">
<span class="n solo-pc"><b>${n}</b><small>${x.i}</small></span><span class="solo-pc">${C.of(x.c)}</span><span class="cu solo-pc">${x.u}</span><span class="solo-pc"><b>${cedola(x)}</b><small>${tipo(x)}</small></span><span class="solo-pc">${scade}</span><span class="re solo-pc">${resta(x)}</span><span class="p solo-pc">${x.p ? `<b>${P.format(x.p)}</b>` : no()}</span><span class="p y solo-pc">${y ? `<b>${y}</b>` : no(perche(x))}</span><span class="solo-pc">${agg ? `${agg[0]}<small>${agg[1]}</small>` : no()}</span>
<span class="solo-tel"><span class="a"><b>${n}</b>${x.p ? `<b class="pr">${P.format(x.p)}</b>` : no()}</span><span class="l">${C.of(x.c)} · ${x.i}</span><span class="l"><span>${f(t.matures, { d: scade })}</span>${extra ? `<b>${extra}</b>` : ''}</span></span></a>
<button class="apri" data-i="${x.i}" aria-expanded="${su}" aria-controls="${id}" aria-label="${f(t.details, { b: n })}"></button>
<dl class="altro" id="${id}"${su ? '' : ' hidden'}><div><dt>${t.coupon}</dt><dd>${cedola(x)}<small>${tipo(x)}</small></dd></div><div><dt>${t.yield}</dt><dd>${y ?? perche(x)}</dd></div><div><dt>${t.left}</dt><dd>${resta(x)}</dd></div><div><dt>${t.currency}</dt><dd>${x.u}</dd></div><div><dt>${t.upd}</dt><dd>${agg ? agg.join(', ') : t.na}</dd></div></dl></li>`;
}
function lista() {
  const r = ordina(filtra()), paesi = new Set(r.map(x => x.c)).size,
    ultimo = r.reduce((a, x) => (x.t && (!a || x.t > a.t) ? x : a), null);
  $('#n').innerHTML = [
    `<b>${r.length === 1 ? t.found1 : f(t.found, { n: r.length })}</b>`,
    ...(r.length ? [paesi === 1 ? t.countries1 : f(t.countries, { n: paesi }), ultimo ? f(t.last, { d: quando(ultimo)[0], h: quando(ultimo)[1] }) : t.lastNo] : [])
  ].join(' · ');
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
$('#lang').onchange = e => { L = e.target.value; page(); };
page();
