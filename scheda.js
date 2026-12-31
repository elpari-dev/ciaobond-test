// Le due viste oltre all'elenco: la scheda di un titolo (#ISIN) e la spiegazione del metodo. L'elenco resta com'era sotto, pronto per il tasto Indietro.
const METODO = 'metodo';
let dovEro = 0; // scorrimento dell'elenco quando si apre un titolo
const voce = (n, v, nota = '') => `<div><dt>${n}</dt><dd>${v}${nota && `<small>${nota}</small>`}</dd></div>`;
const come = () => `<ul class="metodo">${t.how.map(r => `<li>${r}</li>`).join('')}</ul>`;
const indietro = () => `<p><a href="#" class="indietro">← ${t.back}</a></p>`;

function esempio(x) {
  if (x.y === null) return '';
  const soldi = v => new Intl.NumberFormat(t.loc, { style: 'currency', currency: x.u, useGrouping: 'always' }).format(v), // per 1.000 di nominale
    intero = new Intl.NumberFormat(t.loc, { style: 'currency', currency: x.u, maximumFractionDigits: 0, useGrouping: 'always' }).format(1000);
  return `<h2>${f(t.example, { s: intero })}</h2><dl class="dati">${voce(t.pay, soldi((x.p + x.rateo) * 10), x.rateo ? f(t.payNote, { p: soldi(x.p * 10), a: soldi(x.rateo * 10) }) : '')}${
    RENDIMENTO.cedoleAnno(x) ? voce(t.year, soldi(x.r * 10), x.k === 'step' ? t.yearStep : '') : ''}${
    x.k === 'single' ? voce(t.end, soldi(1000 + x.r * 10), t.endOne) : voce(t.end, soldi(1000))}</dl><p class="hint">${t.exampleNote}</p>`;
}
function scheda(x) {
  const y = rende(x), w = rende(x, 'w'), anno = RENDIMENTO.cedoleAnno(x),
    note = y ? [x.dubbio && [t.unsure, t.why[x.dubbio]], vicino(x) && ['', t.why.near], x.u !== 'EUR' && [t.fx, f(t.why.fx, { u: x.u })]].filter(Boolean) : [['', t.whyNo[x.no]]];
  return `<section class="band paper testa">${indietro()}<h1 tabindex="-1">${nome(x)}</h1><p>${C.of(x.c)} · ${x.i} · ${x.u}</p></section>
<section class="band vista"><div class="rese"><div><p class="etichetta">${t.yield}</p><p class="resa${y ? '' : ' senza'}">${y ?? perche(x)}</p></div>${w ? `<div><p class="etichetta">${t.net}</p><p class="resa">${w}</p></div>` : ''}</div>${y ? `<p class="hint">${t.tipYield} ${t.tipNet}</p>` : ''}${note.map(([a, b]) => `<p class="motivo">${a ? `<b>${a}</b>: ` : ''}${b}</p>`).join('')}
<h2>${t.facts}</h2><dl class="dati">${voce(t.price, x.p ? P.format(x.p) : t.na, x.p ? t.tipPrice : '')}${voce(t.upd, x.t ? quando(x) : t.na, vecchio(x) ? fa(x) : '')}${
    x.p ? voce(t.trades, N.format(x.q[0])) + voce(t.range, x.q[1] === x.q[2] ? P.format(x.q[1]) : f(t.to, { a: P.format(x.q[1]), b: P.format(x.q[2]) })) : ''}${
    voce(t.coupon, cedola(x), ['fixed', 'zero'].includes(x.k) ? '' : tipo(x))}${voce(t.perYear, anno ? N.format(anno) : t.none0)}${voce(t.maturity, D.format(new Date(x.m)), resta(x))}</dl>
${esempio(x)}<details class="come"><summary>${t.howTitle}</summary>${come()}</details></section>`;
}
/** Mostra quello che dice l'indirizzo. nuova = l'utente ha appena cambiato pagina */
function vista(nuova) {
  const a = location.hash.slice(1), x = vivi.find(b => b.i === a), metodo = a === METODO, altra = x || metodo,
    box = $('#scheda'), elenco = $('#elenco');
  if (nuova && altra && !elenco.hidden) dovEro = scrollYPrima;
  box.innerHTML = x ? scheda(x) : metodo ? `<section class="band paper testa">${indietro()}<h1 tabindex="-1">${t.nav[1]}</h1></section><section class="band vista">${come()}</section>` : '';
  box.hidden = !altra;
  elenco.hidden = !!altra;
  document.title = 'TEST | ' + (x ? nome(x) + ' | ' : metodo ? t.nav[1] + ' | ' : '') + 'ciaoBOND';
  document.querySelectorAll('#nav a').forEach((n, i) => (i === (metodo ? 1 : 0) ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current')));
  if (!nuova) return;
  scrollTo(0, altra ? 0 : dovEro);
  if (altra) box.querySelector('h1').focus({ preventScroll: true });
}
// "#" da solo fa saltare la pagina in cima prima di hashchange: la posizione si ricorda mentre si scorre l'elenco
let scrollYPrima = 0;
addEventListener('scroll', () => { if (!document.getElementById('elenco')?.hidden) scrollYPrima = scrollY; }, { passive: true });
