// node --test test/base.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
const leggi = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { B, T, R, PREZZI, CERCA, CEDOLE } = new Function(['dati.js', 'cedole.js', 'prezzi.js', 'testi.js', 'rendimento.js', 'cerca.js'].map(leggi).join(';') + ';return { B, T, R: RENDIMENTO, PREZZI, CERCA, CEDOLE }')();
const vivi = B.filter(b => b.m > PREZZI.giorno);
for (const b of vivi) [b.p, b.t, ...b.q] = PREZZI.p[b.i] ?? [null, null];
const vicino = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} invece di ${b}`);
const x = o => ({ i: 'X', c: 'DE', u: 'EUR', k: 'fixed', r: 3, m: '2030-12-31', p: 100, t: '2026-12-29T12:00Z', ...o });

test('regolamento: due giorni TARGET, saltando feste e fine settimana', () => {
  assert.equal(R.regolamento('2026-12-29'), '2026-12-31');
  assert.equal(R.regolamento('2026-12-30'), '2027-01-04');
  assert.equal(R.regolamento('2026-12-23'), '2026-12-28');
});
test('a 100 il giorno della cedola il rendimento e la cedola coincidono; due cedole si compongono', () => {
  vicino(R.lordo(x()).y, 3);
  vicino(R.lordo(x({ c: 'IT', r: 4 })).y, (1.02 ** 2 - 1) * 100);
});
test('zero coupon: formula chiusa', () => vicino(R.lordo(x({ k: 'zero', r: 0, p: 80 })).y, ((100 / 80) ** (1 / 4) - 1) * 100));
test('un anno e mezzo a mano: rateo, sconto e rimborso', () => {
  // regolamento 31/12/2026, scadenza 30/6/2028, cedola annua 5: maturati 184 giorni su 365
  const { y } = R.lordo(x({ r: 5, m: '2028-06-30', p: 98 })), w = 181 / 365, v = 1 + y / 100;
  vicino(5 / v ** w + 105 / v ** (w + 1), 98 + 5 * (184 / 365), 1e-6);
});
test('cedole crescenti: usa i tassi degli anni che restano', () => {
  const { y } = R.lordo(x({ c: 'IT', k: 'step', f: 1, r: 2, z: 4, a: [2, 2, 2, 3, 4], m: '2028-12-31' })), v = 1 + y / 100;
  vicino(3 / v + 104 / v ** 2, 100);
});
test('senza dati certi non da\' un numero', () => {
  assert.deepEqual(R.lordo(x({ k: 'infl' })), { no: 'inflation' });
  assert.deepEqual(R.lordo(x({ k: 'float' })), { no: 'floating' });
  assert.deepEqual(R.lordo(x({ p: null })), { no: 'price' });
  assert.deepEqual(R.lordo(x({ r: null })), { no: 'terms' });
  assert.deepEqual(R.lordo(x({ c: 'PL' })), { no: 'terms' });
  assert.deepEqual(R.lordo(x({ k: 'step' })), { no: 'terms' });
  assert.deepEqual(R.lordo(x({ m: '2027-01-29' })), { no: 'short' });
  assert.ok('y' in R.lordo(x({ m: '2027-01-30' })));
  assert.deepEqual(R.lordo(x({ c: 'GB', u: 'GBP', m: '2030-01-07' })), { no: 'exdiv' });
});
test('simulatore: conto a mano con rateo, lotti interi e cedole che restano', () => {
  // BTP 2,55% 25/2/2027, ordine 4/1/2027, regolamento 6/1: dal 25/8 sono 134 giorni su 184
  const r = R.investi(x({ c: 'IT', r: 2.55, m: '2027-02-25' }), 10000, 99.955, '2027-01-04', 1000), rateo = (1.275 * 134) / 184;
  assert.equal(r.regola, '2027-01-06');
  assert.equal(r.nominale, 9000); // per 10.000 servirebbero 10.088 euro
  vicino(r.costo, 90 * (99.955 + rateo));
  vicino(r.cedole, 90 * 1.275);
  vicino(r.utile, 90 * (101.275 - 99.955 - rateo));
  vicino(r.resto, 10000 - r.costo);
});
test('simulatore: piu\' cedole, zero coupon, perdita, casi in cui non si calcola', () => {
  const a = R.investi(x({ r: 3, m: '2030-12-31' }), 10000, 100, '2026-12-29', 1000); // regola il giorno della cedola
  assert.deepEqual([a.nominale, a.quante, a.rateo], [10000, 4, 0]);
  vicino(a.utile, 1200);
  vicino(R.investi(x({ k: 'zero', r: 0 }), 1000, 80, '2026-12-29', 1000).utile, 200);
  assert.ok(R.investi(x({ r: 0.5, m: '2027-12-31' }), 10000, 101, '2026-12-29', 100).utile < 0);
  vicino(R.investi(x({ c: 'IT', k: 'step', f: 1, r: 2, a: [2, 2, 2, 3, 4], m: '2028-12-31' }), 1000, 100, '2026-12-29', 1000).cedole, 70);
  assert.equal(R.investi(x(), 999, 100, '2026-12-29', 1000).nominale, 0);
  assert.equal(R.investi(x(), 1000, 100, '2027-01-02', 1000).regola, '2027-01-06'); // sabato: si esegue lunedi'
  assert.deepEqual(R.investi(x({ m: '2026-12-31' }), 1000, 100, '2026-12-29', 1000), { no: 'late' });
  assert.deepEqual(R.investi(x({ c: 'GB', m: '2030-01-07' }), 1000, 100, '2026-12-29', 1000), { no: 'exdiv' });
});
test('calendario: fine mese, date dopo oggi, titoli con fonte ufficiale', () => {
  assert.deepEqual(R.cedole(x({ c: 'IT', r: 2, m: '2028-08-31' }), '2027-02-28').date, [['2027-08-31', 1], ['2028-02-29', 1], ['2028-08-31', 1]]);
  for (const b of B) {
    const [emesso, fonte] = CEDOLE[b.i] ?? [];
    assert.ok(!emesso || emesso < b.m, b.i);
    assert.ok(!fonte || (b.k !== 'zero' && T.en.sources[fonte] && R.cedole(b, PREZZI.giorno).date.every(([d]) => d > PREZZI.giorno && d <= b.m)), b.i);
  }
  assert.deepEqual(R.cedole(B.find(b => b.i === 'IT0005633794'), '2026-12-30').date, [['2027-02-25', 1.275]]);
});
test('cedole crescenti: la fase cambia il giorno dell\'anniversario', () => {
  const b = i => B.find(x => x.i === i), v = (i, d) => { const { r, z, k } = R.inVigore(b(i), d); return [r, z, k]; };
  assert.deepEqual(v('IT0005583486', '2027-03-04'), [3.25, [4], 'step']);
  assert.deepEqual(v('IT0005583486', '2027-03-05'), [4, [], 'fixed']);
  assert.deepEqual(v('IT0005594483', '2027-05-13'), [3.35, [3.9], 'step']);
  assert.deepEqual(v('IT0005594483', '2027-05-14'), [3.9, [], 'fixed']);
  assert.deepEqual(v('IT0005672024', '2027-01-02'), [2.6, [3.1, 4], 'step']); // tre fasi
  for (const x of B.filter(x => x.a)) {
    const e = CEDOLE[x.i][0];
    assert.equal(+x.m.slice(0, 4) - +e.slice(0, 4), x.a.length, x.i); // un tasso per anno, emissione e scadenza lo stesso giorno
    assert.equal(x.m.slice(5), e.slice(5), x.i);
    x.a.forEach((tasso, n) => {
      const inizio = +e.slice(0, 4) + n + e.slice(4), prima = new Date(Date.parse(inizio) - 864e5).toISOString().slice(0, 10);
      assert.equal(R.inVigore(x, inizio).r, tasso, x.i + inizio);
      if (n) assert.equal(R.inVigore(x, prima).r, x.a[n - 1], x.i + prima);
    });
    // la cedola mostrata e' quella che paga il periodo in corso
    for (const d of ['2027-01-02', '2027-03-05', '2027-05-14', '2029-01-01'].filter(d => d < x.m)) assert.ok(Math.abs(R.cedole(x, d).date[0][1] * x.f - R.inVigore(x, d).r) < 1e-9, x.i + d);
  }
});
test('CCTeu: la cedola vale solo nel suo periodo, poi non e\' disponibile', () => {
  const l = B.filter(x => x.n === 'CCTeu');
  assert.equal(l.length, 9);
  const spread = { IT0005534984: 0.8, IT0005451361: 0.65, IT0005491250: 0.75, IT0005554982: 1.15, IT0005594467: 1.05, IT0005620460: 1.1, IT0005652828: 1.05, IT0005680753: 0.8, IT0005707689: 0.8 };
  for (const x of l) {
    // senza un giorno di fine una cedola variabile non si mostra; quel giorno e' un pagamento del titolo
    assert.ok([4, 10].includes(+x.v.slice(5, 7)) && x.v.endsWith('-15'), x.i);
    if (x.v === '2027-04-15') assert.equal(x.r, +(2.905 + spread[x.i]).toFixed(3), x.i);
    const prima = new Date(Date.parse(x.v) - 864e5).toISOString().slice(0, 10);
    assert.equal(R.inVigore(x, prima).r, x.r);
    assert.equal(R.inVigore(x, x.v).r, null);
  }
  assert.equal(R.inVigore(x({ k: 'float', r: 3 }), '2027-01-01').r, null);
});
test('importi scritti a mano: all\'italiana e all\'inglese', () => {
  const s = leggi('scheda.js'), i = s.indexOf('function numero'), numero = new Function(s.slice(i, s.indexOf('\nconst voce')) + ';return numero')();
  for (const [a, b] of [['10.000', 10000], ['10,000', 10000], ['10000', 10000], ['10 000', 10000], ['10.000,50', 10000.5], ['10,000.50', 10000.5], ['1.000.000', 1e6], ['2500,5', 2500.5], ['€ 10.000', 10000]]) assert.equal(numero(a, true), b, a);
  for (const a of ['', 'abc', '-5', '10.00.000', '1.0000', '10.000.00']) assert.ok(Number.isNaN(numero(a, true)), a);
  for (const [a, b] of [['99,955', 99.955], ['99.955', 99.955], ['101,2', 101.2], ['100', 100]]) assert.equal(numero(a, false), b, a);
});
test('dati: rendimenti plausibili, titoli unici, indicizzati riconosciuti', () => {
  assert.equal(new Set(B.map(b => b.i)).size, B.length);
  const e = R.valuta(vivi, PREZZI.giorno);
  assert.ok([...e.values()].filter(r => 'y' in r && !r.dubbio).length > vivi.length / 2);
  for (const b of B) {
    const r = e.get(b);
    assert.ok(!r || r.no || r.dubbio || (r.y > -2 && r.y < 15), `${b.i}: ${r?.y}`);
    if (b.c === 'FR' && ['03-01', '07-25'].includes(b.m.slice(5))) assert.equal(b.k, 'infl', b.i);
    if (b.c === 'GB' && ['03-22', '11-22'].includes(b.m.slice(5))) assert.equal(b.k, 'infl', b.i);
  }
});
test('testi: stesse chiavi e stessi segnaposto in ogni lingua', () => {
  const forma = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.length : typeof v === 'object' ? forma(v) : (v.match(/\{\w+\}/g) || []).sort().join()]).sort());
  for (const l in T) assert.deepEqual(forma(T[l]), forma(T.en), l);
  for (const n of ['mock.js', 'scheda.js']) assert.ok(!/['"`>][A-Z][a-z]+ [a-z]+/.test(leggi(n).replace(/\/\/.*/g, '').replace('Market data by Sparcero', '')), 'testo scritto fuori da testi.js');
});
test('bandiere: una per ogni Paese', () => { for (const c of new Set(B.map(b => b.c))) assert.ok(leggi('index.html').includes(`<symbol id="flag-${c}"`), c); });
test('pagina senza JavaScript: allineata ai dati', () => assert.equal((leggi('index.html').match(/^<tr><td>/gm) || []).length, vivi.length));

// Dieci titoli tedeschi in regola al 3%, scadenze ogni sei mesi; poi se ne altera uno
const gruppo = (cambia, k = 4) => {
  const l = Array.from({ length: 10 }, (_, i) => x({ i: 'X' + i, m: `${2030 + (i >> 1)}-${i % 2 ? '12-31' : '06-30'}`, q: [20, 99.9, 100.1] }));
  Object.assign(l[k], cambia);
  return [R.valuta(l, '2026-12-30'), l];
};
test('prezzo incerto: pochi scambi, prezzi troppo diversi, lontano dai titoli simili', () => {
  const dubbi = ([e, l]) => l.map(b => e.get(b).dubbio ?? '-').join(' ');
  const solo = d => Array.from({ length: 10 }, (_, i) => (i === 4 ? d : '-')).join(' ');
  assert.equal(dubbi(gruppo({})), solo('-'));
  assert.equal(dubbi(gruppo({ q: [2, 100, 100] })), solo('few'));
  assert.equal(dubbi(gruppo({ q: [3, 100, 100] })), solo('-'));
  assert.equal(dubbi(gruppo({ q: [20, 98, 101] })), solo('wide'));
  assert.equal(dubbi(gruppo({ q: [500, 98, 101] })), solo('-'));
  assert.equal(dubbi(gruppo({ p: 97 })), solo('off')); // e non rende sospetti i vicini
  assert.equal(dubbi(gruppo({ c: 'GR', r: 4.3, m: '2032-02-24' })), solo('gr2012'));
  assert.equal(dubbi(gruppo({ c: 'FR', p: 97 })), solo('-')); // un altro Stato non si confronta
});
test('prezzo vecchio: dopo 7 giorni niente rendimento', () => {
  const y = t => { const [e, l] = gruppo({ t }); return e.get(l[4]); };
  assert.ok('y' in y('2026-12-23T12:00Z'));
  assert.deepEqual(y('2026-12-22T12:00Z'), { no: 'old' });
  assert.equal(gruppo({ k: 'infl', t: '2026-12-01T12:00Z' })[0].size, 10);
});
test('ricerca: punto o virgola, accenti, mesi, sinonimi, prodotti, valute', () => {
  const conta = s => B.filter(CERCA.prepara(s)).length, quanti = g => B.filter(g).length;
  for (const [a, b] of [['0,85', '0.85'], ['febbraio 2037', 'February 2037'], ['feb 2037', 'febbraio 2037'], ['01/02/2037', '2037-02-01'], ['btp piu', 'BTP Più'], ['obligación', 'OBLIGACION'], [' IT0003934657. ', 'it0003934657']]) {
    assert.ok(conta(a) > 0, a);
    assert.equal(conta(a), conta(b), a);
  }
  assert.equal(conta('BTP Italia'), quanti(b => b.n === 'BTP Italia'));
  assert.equal(conta('btp valore insieme'), quanti(b => b.n === 'BTP Valore Insieme'));
  for (const [s, c] of [['UK', 'GB'], ['Regno Unito', 'GB'], ['olanda', 'NL'], ['Holland', 'NL'], ['Deutschland', 'DE'], ['España', 'ES'], ['germania', 'DE']]) assert.equal(conta(s), quanti(b => b.c === c), s);
  assert.equal(conta('GBP'), quanti(b => b.u === 'GBP'));
  assert.equal(conta('inflazione'), quanti(b => b.k === 'infl'));
  assert.equal(conta('index-linked'), conta('inflation'));
  assert.equal(conta('   '), B.length);
  for (const s of ['zzz', '<b>x', '\\', 'a'.repeat(5000)]) assert.ok(conta(s) === 0 || s === '\\', s);
});
test('aggiornamento dei prezzi: regole in Python', () => {
  const r = ['python3', 'python'].map(p => spawnSync(p, [fileURLToPath(new URL('regole.py', import.meta.url))], { encoding: 'utf8' })).find(r => r.status !== null && !/was not found/.test(r.stderr));
  assert.equal(r?.status, 0, r?.stderr);
});
