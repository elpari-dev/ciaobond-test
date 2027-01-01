// Le viste oltre all'elenco: il pannello di un titolo (#ISIN), che si apre sopra la lista, e la spiegazione del metodo (#metodo).
const METODO = 'metodo', LOTTO = 1000, // taglio minimo del simulatore: il piu' comune tra i titoli in lista
  IMPORTI = [1000, 5000, 10000], PRIME = 6; // cedole mostrate prima di "tutte"
let dovEro = 0, // scorrimento dell'elenco quando si apre il metodo
  aperto = null, // titolo nel pannello
  spinta = false, // il pannello ha aggiunto una voce alla cronologia: chiudendo si torna indietro
  importo = 10000;
const voce = (n, v, nota = '') => `<div><dt>${n}</dt><dd>${v}${nota && `<small>${nota}</small>`}</dd></div>`;
const come = () => `<ul class="metodo">${t.how.map(r => `<li>${r}</li>`).join('')}</ul>`;
const indietro = () => `<p><a href="#" class="indietro">← ${t.back}</a></p>`;
const data = s => D.format(new Date(s));
const soldi = (v, u) => new Intl.NumberFormat(t.loc, { style: 'currency', currency: u, useGrouping: 'always' }).format(v);

function informazioni(x) {
  const anno = RENDIMENTO.cedoleAnno(x);
  return `<h3>${t.facts}</h3><dl class="dati">${[
    ['ISIN', x.i], [t.country, C.of(x.c)], [t.currency, x.u], [t.type, tipo(x)],
    x.r !== null && x.k !== 'zero' && [t.coupon, cedola(x)],
    anno && [t.freq, t.freqs[anno], x.fonte ? '' : t.freqRule],
    x.emesso && [t.issued, data(x.emesso)], [t.maturity, data(x.m), resta(x)],
    x.p && [t.price, P.format(x.p)], x.t && [t.upd, quando(x), vecchio(x) ? fa(x) : '']
  ].filter(Boolean).map(r => voce(...r)).join('')}</dl>`;
}
function simulatore(x) {
  const no = { infl: 'inflation', float: 'floating' }[x.k];
  if (no) return `<h3>${t.sim}</h3><p>${t.whyNo[no]} ${t.simNo}</p>`;
  return `<h3>${t.sim}</h3><form id="sim" novalidate><label>${t.amount} (${x.u})<input id="s-a" type="number" inputmode="decimal" min="0" step="any" value="${importo}"></label>
<div class="tagli">${IMPORTI.map(v => `<button type="button" class="btn" data-v="${v}">${new Intl.NumberFormat(t.loc, { style: 'currency', currency: x.u, maximumFractionDigits: 0, useGrouping: 'always' }).format(v)}</button>`).join('')}</div>
<div class="due"><label>${t.buyPrice}<input id="s-p" type="number" inputmode="decimal" min="0" step="any" value="${x.p ?? ''}"></label><label>${t.buyDate}<input id="s-d" type="date" min="${OGGI}" max="${x.m}" value="${OGGI}"></label></div></form>
<div id="esito" aria-live="polite"></div><p class="hint">${t.simNote}</p>`;
}
function calcola() {
  const x = aperto, box = $('#esito');
  if (!x || !box) return;
  const a = $('#s-a').valueAsNumber, p = $('#s-p').valueAsNumber, d = $('#s-d').value;
  document.querySelectorAll('.tagli button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === a));
  if (a > 0) importo = a;
  const r = a > 0 && p > 0 && d >= OGGI ? RENDIMENTO.investi(x, a, p, d, LOTTO) : { no: 'input' };
  if (r.no) { box.innerHTML = `<p class="motivo">${t.simWhy[r.no]}</p>`; return; }
  const s = v => soldi(v, x.u);
  if (!r.nominale) { box.innerHTML = `<p class="motivo">${f(t.simMin, { l: s(LOTTO), s: s(r.minimo) })}</p>`; return; }
  box.innerHTML = `<dl class="conto">${[
    [t.nominal, s(r.nominale), r.resto >= 0.01 ? f(t.rest, { s: s(r.resto) }) : ''],
    [t.cost, s(r.costo), f(t.costNote, { a: s(r.rateo), d: data(r.regola) })],
    [t.coupons, s(r.cedole), r.quante ? (r.quante === 1 ? t.pay1 : f(t.pays, { n: r.quante })) : t.noCoupons],
    [t.redeem, s(r.nominale), data(x.m)],
    [t.proceeds, s(r.incassi)]
  ].map(v => voce(...v)).join('')}<div class="tot${r.utile < 0 ? ' perdita' : ''}"><dt>${r.utile < 0 ? t.loss : t.profit}</dt><dd>${(r.utile > 0 ? '+' : '') + s(r.utile)}</dd></div></dl>`;
}
function calendario(x) {
  const titolo = `<h3>${t.schedule}</h3>`;
  if (x.k === 'zero') return `${titolo}<p>${t.noCoupons}</p>`;
  const variabile = ['infl', 'float'].includes(x.k), chi = x.fonte,
    avviso = variabile ? `<p>${x.k === 'infl' ? t.schedInfl : t.schedFloat}</p>` : '';
  if (!chi) return `${titolo}${avviso}<p>${f(t.schedNo, { d: data(x.m) })}</p>`;
  const l = RENDIMENTO.cedole(x, OGGI),
    // emesso durante il periodo in corso: la prima cedola puo' non essere intera
    nuovo = !variabile && x.k !== 'single' && x.emesso > l.prima,
    righe = a => a.map(([d, v], i) => `<tr><td>${data(d)}</td><td>${variabile ? t.unknown : P.format(v) + (nuovo && l.date[0][0] === d ? ' *' : '')}</td></tr>`).join(''),
    tab = a => `<table><thead><tr><th>${t.payDate}</th><th>${f(t.per100, { u: x.u })}</th></tr></thead><tbody>${righe(a)}</tbody></table>`;
  return `${titolo}${avviso}${tab(l.date.slice(0, PRIME))}${l.date.length > PRIME ? `<details class="come"><summary>${f(t.schedAll, { n: l.date.length - PRIME })}</summary>${tab(l.date.slice(PRIME))}</details>` : ''}
<p class="hint">${nuovo ? '* ' + t.firstOdd + ' ' : ''}${f(t.schedSource, { s: t.sources[chi] })}</p>`;
}
function pannello(x) {
  const y = rende(x),
    note = y ? [x.dubbio && t.why[x.dubbio]].filter(Boolean) : [t.whyNo[x.no]],
    avvisi = [...t.info, vicino(x) && y && t.why.near, x.u !== 'EUR' && f(t.why.fx, { u: x.u })].filter(Boolean);
  return `<button class="chiudi" aria-label="${t.close}">×</button><div class="cima"><h2 id="d-nome" tabindex="-1">${nome(x)}</h2><p>${C.of(x.c)} · ${t.gov}</p><p class="isin">${x.i} <button class="testo" id="copia">${t.copy}</button><span class="sr" role="status" id="copiato"></span></p></div>
<section><div class="capo"><div><p class="etichetta">${t.ytm}</p><p class="resa${y ? '' : ' senza'}">${y ?? perche(x)}</p></div>${x.p ? `<div class="prezzo"><p class="etichetta">${t.price100}</p><p><b>${P.format(x.p)}</b></p></div>` : ''}</div>${y && x.dubbio ? `<p class="badge">${t.unsure}</p>` : ''}${note.map(n => `<p class="motivo">${n}</p>`).join('')}</section>
<section>${informazioni(x)}</section><section>${simulatore(x)}</section><section>${calendario(x)}</section>
<section><details class="come"><summary>${t.important}</summary><ul>${avvisi.map(a => `<li>${a}</li>`).join('')}</ul><p><a href="#${METODO}">${t.nav[1]}</a></p></details></section>`;
}
const stretto = matchMedia('(max-width:600px)');
/** Sul telefono il pannello copre tutto: quello che sta sotto non deve ricevere ne' tocchi ne' tastiera */
const blocca = () => document.querySelectorAll('header,#elenco,#pie').forEach(e => { e.inert = !!aperto && stretto.matches; });
stretto.addEventListener('change', blocca);

/** Mostra quello che dice l'indirizzo. nuova = l'utente ha appena cambiato pagina */
function vista(nuova) {
  const a = location.hash.slice(1), x = vivi.find(b => b.i === a) ?? null, metodo = a === METODO, prima = aperto,
    box = $('#scheda'), elenco = $('#elenco'), d = $('#drawer'), eraMetodo = !box.hidden;
  if (nuova && metodo && !elenco.hidden) dovEro = scrollYPrima;
  aperto = x;
  if (!x) spinta = false;
  d.innerHTML = x ? pannello(x) : '';
  d.hidden = $('#velo').hidden = !x;
  d.scrollTop = 0;
  box.innerHTML = metodo ? `<section class="band paper testa">${indietro()}<h1 tabindex="-1">${t.nav[1]}</h1></section><section class="band vista">${come()}</section>` : '';
  box.hidden = !metodo;
  elenco.hidden = metodo;
  blocca();
  calcola();
  document.querySelectorAll('.r[aria-current]').forEach(r => r.removeAttribute('aria-current'));
  if (x) document.querySelector(`.r[href="#${x.i}"]`)?.setAttribute('aria-current', 'true');
  document.title = 'TEST | ' + (x ? nome(x) + ' | ' : metodo ? t.nav[1] + ' | ' : '') + 'ciaoBOND';
  document.querySelectorAll('#nav a').forEach((n, i) => (i === (metodo ? 1 : 0) ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current')));
  if (!nuova) return;
  indirizzo(); // tornando indietro l'indirizzo riprende filtri e ordine di adesso
  if (metodo || eraMetodo) scrollTo(0, metodo ? 0 : dovEro);
  if (x) $('#d-nome').focus({ preventScroll: true });
  else if (metodo) box.querySelector('h1').focus({ preventScroll: true });
  else if (prima && document.activeElement === document.body) document.querySelector(`.r[href="#${prima.i}"]`)?.focus({ preventScroll: true });
}
function chiudi() {
  if (!aperto) return;
  if (spinta) return history.back();
  history.replaceState(null, '', location.pathname + location.search);
  vista(true);
}
document.addEventListener('click', e => {
  const riga = e.target.closest('a.r');
  if (riga && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) {
    e.preventDefault();
    const i = riga.hash;
    if (aperto) { if (i !== '#' + aperto.i) { history.replaceState(null, '', i); vista(true); } return; }
    history.pushState(null, '', i);
    spinta = true;
    return vista(true);
  }
  if (!aperto) return;
  if (e.target.closest('.chiudi')) return chiudi();
  const taglio = e.target.closest('.tagli button');
  if (taglio) { $('#s-a').value = taglio.dataset.v; return calcola(); }
  if (e.target.id === 'copia') {
    const { i } = aperto, b = e.target, esito = s => { b.textContent = s; $('#copiato').textContent = s; };
    return void Promise.resolve().then(() => navigator.clipboard.writeText(i)).then(() => esito(t.copied), () => esito(t.copyNo));
  }
  // un clic fuori chiude; i collegamenti verso altre pagine fanno gia' da soli
  if (e.target.isConnected && !e.target.closest('#drawer,a[href]')) chiudi();
});
document.addEventListener('input', e => { if (e.target.closest('#sim')) calcola(); });
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('keydown', e => { if (e.key === 'Escape') chiudi(); });
// "#" da solo fa saltare la pagina in cima prima di hashchange: la posizione si ricorda mentre si scorre l'elenco
let scrollYPrima = 0;
addEventListener('scroll', () => { if (!document.getElementById('elenco')?.hidden) scrollYPrima = scrollY; }, { passive: true });
