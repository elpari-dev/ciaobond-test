// Scrive in index.html il testo della pagina, per chi la legge senza JavaScript (ChatGPT, motori di ricerca).
// Con JavaScript mock.js lo sostituisce subito. Da rilanciare quando cambia dati.js: node prerender.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const B = new Function(readFileSync('dati.js', 'utf8') + ';return B')();
const C = new Intl.DisplayNames('en-GB', { type: 'region' }),
  N = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 }),
  P = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 3 }),
  D = s => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(s)),
  T = s => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(s));
const K = { fixed: 'fixed', step: 'step-up', stepx: 'step-up', infl: 'inflation-linked', float: 'floating', zero: 'zero coupon', single: 'one payment at maturity' };
const cedola = x =>
  x.k === 'zero' ? 'No coupon'
  : x.r === null ? `Not available (${K[x.k]})`
  : x.k === 'infl' ? `${N.format(x.r)}% + inflation`
  : x.k === 'single' ? `${N.format(x.r)}% in total, one payment at maturity`
  : `${N.format(x.r)}% (${K[x.k]}${x.k === 'step' ? `, then ${N.format(x.z)}%` : ''})`;
const righe = [...B].sort((a, b) => a.m.localeCompare(b.m)).map(x => {
  if (!K[x.k]) throw new Error(`${x.i}: tipo ${x.k} sconosciuto`);
  return `<tr><td>${x.n}</td><td>${x.i}</td><td>${C.of(x.c)}</td><td>${x.u}</td><td>${cedola(x)}</td><td>${D(x.m)}</td><td>${x.p ? P.format(x.p) : 'Not available'}</td><td>${x.t ? T(x.t) : 'Not available'}</td></tr>`;
});
const paesi = new Set(B.map(x => x.c)).size;
const statico = `<section class="band"><h1>European government bonds</h1>
<p>${B.length} bonds from ${paesi} countries, with the last price traded in Milan. Test version: prices frozen at 29 December 2026. Not financial advice.</p>
<p>Price: clean price per 100 of face value, accrued interest not included. The coupon is not the yield: that also depends on the price you pay. Market data by Sparcero.</p>
<table><thead><tr><th>Bond</th><th>ISIN</th><th>Country</th><th>Currency</th><th>Coupon</th><th>Maturity</th><th>Price</th><th>Last updated (Rome time)</th></tr></thead><tbody>
${righe.join('\n')}
</tbody></table></section>`;
const html = readFileSync('index.html', 'utf8'), re = /<main id="app">[\s\S]*?<\/main>/;
if (!re.test(html)) throw new Error('main non trovato');
writeFileSync('index.html', html.replace(re, () => `<main id="app">${statico}</main>`));
console.log(B.length, 'titoli scritti');
