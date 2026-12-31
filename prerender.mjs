// Scrive in index.html il testo della pagina, per chi la legge senza JavaScript (ChatGPT, motori di ricerca).
// Con JavaScript mock.js lo sostituisce subito. Da rilanciare quando cambiano dati, testi o calcolo: node prerender.mjs
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const leggi = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const { B: tutti, T, RENDIMENTO, PREZZI, piede } = new Function(['dati.js', 'prezzi.js', 'testi.js', 'rendimento.js'].map(leggi).join(';') + ';return { B, T, RENDIMENTO, PREZZI, piede }')();
// Al giorno dei prezzi, non a oggi: cosi' a dati uguali la pagina scritta e' uguale
const B = tutti.filter(x => x.m > PREZZI.giorno);
for (const x of B) [x.p, x.t, ...x.q] = PREZZI.p[x.i] ?? [null, null];
const esiti = RENDIMENTO.valuta(B, PREZZI.giorno);
const t = T.en,
  f = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]),
  C = new Intl.DisplayNames(t.loc, { type: 'region' }),
  num = (min, max) => new Intl.NumberFormat(t.loc, { minimumFractionDigits: min, maximumFractionDigits: max }),
  N = num(0, 3), P = num(2, 3), Y = num(2, 2), Y1 = num(1, 1),
  D = s => new Intl.DateTimeFormat(t.loc, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(s)),
  H = s => new Intl.DateTimeFormat(t.loc, { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }).format(new Date(s));
const cedola = x =>
  x.k === 'zero' ? t.nocoupon
  : x.r === null ? `${t.na} (${t[x.k]})`
  : x.k === 'infl' ? f(t.plus, { r: N.format(x.r) })
  : x.k === 'single' ? `${f(t.tot, { r: N.format(x.r) })} (${t.single})`
  : `${N.format(x.r)}% (${x.k === 'step' ? f(t.stepz, { z: N.format(x.z) }) : t[x.k]})`;
const righe = [...B].sort((a, b) => a.m.localeCompare(b.m) || a.i.localeCompare(b.i)).map(x => {
  if (!t[x.k]) throw new Error(`${x.i}: tipo ${x.k} sconosciuto`);
  const { y, no, dubbio } = esiti.get(x), meno = Date.parse(x.m) - Date.parse(PREZZI.giorno) < 365.25 * 864e5;
  return `<tr><td>${[x.n, x.i, C.of(x.c), x.u, cedola(x), D(x.m), x.p ? P.format(x.p) : t.na, y === undefined ? t.noYield[no] : (meno ? Y1 : Y).format(y) + '%' + (dubbio ? ` (${t.unsure})` : ''), x.t ? `${D(x.t.slice(0, 10))}, ${H(x.t)}` : t.na].join('</td><td>')}</td></tr>`;
});
const ultimo = B.map(x => x.t || '').sort().at(-1);
const statico = `<section class="band"><h1>${t.h1}</h1>
<p>${f(t.sub, { n: B.length, c: new Set(B.map(x => x.c)).size })}</p>
<p>${t.banner} ${f(t.last, { d: D(ultimo.slice(0, 10)), h: H(ultimo) })}.</p>
<p>${t.note} Market data by Sparcero.</p>
<h2>${t.howTitle}</h2><ul>${t.how.map(r => `<li>${r}</li>`).join('')}</ul>
<table><thead><tr>${[t.bond, 'ISIN', t.country, t.currency, t.coupon, t.maturity, t.price, t.yield, t.upd].map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>
${righe.join('\n')}
</tbody></table></section>`;
const html = leggi('index.html'), re = /<main id="app">[\s\S]*?<\/main>/, pie = /(<footer[^>]*id="pie">)[\s\S]*?<\/footer>/;
if (!re.test(html) || !pie.test(html)) throw new Error('main o footer non trovato');
// ?v= cambia quando cambia il file: il browser non mescola versioni vecchie e nuove
const versione = n => createHash('sha256').update(leggi(n)).digest('hex').slice(0, 8);
writeFileSync(new URL('index.html', import.meta.url), html
  .replace(re, () => `<main id="app">${statico}</main>`)
  .replace(pie, (_, a) => `${a}${piede(t)}</footer>`)
  .replace(/<script src="(\w+\.js)[^"]*">/g, (_, n) => `<script src="${n}?v=${versione(n)}">`));
console.log(B.length, 'titoli scritti');
