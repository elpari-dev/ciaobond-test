// node --test test/base.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const leggi = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { B, T, R } = new Function(['dati.js', 'testi.js', 'rendimento.js'].map(leggi).join(';') + ';return { B, T, R: RENDIMENTO }')();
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
  assert.deepEqual(R.lordo(x({ m: '2027-02-17' })), { no: 'short' });
  assert.deepEqual(R.lordo(x({ c: 'GB', u: 'GBP', m: '2030-01-07' })), { no: 'exdiv' });
});
test('dati: rendimenti plausibili, titoli unici, indicizzati riconosciuti', () => {
  assert.equal(new Set(B.map(b => b.i)).size, B.length);
  for (const b of B) {
    const r = R.lordo(b);
    assert.ok(r.no || (r.y > 1 && r.y < 8), `${b.i}: ${r.y}`);
    if (b.c === 'FR' && ['03-01', '07-25'].includes(b.m.slice(5))) assert.equal(b.k, 'infl', b.i);
    if (b.c === 'GB' && ['03-22', '11-22'].includes(b.m.slice(5))) assert.equal(b.k, 'infl', b.i);
  }
});
test('testi: stesse chiavi e stessi segnaposto in ogni lingua', () => {
  const forma = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.length : typeof v === 'object' ? forma(v) : (v.match(/\{\w+\}/g) || []).sort().join()]).sort());
  for (const l in T) assert.deepEqual(forma(T[l]), forma(T.en), l);
  assert.ok(!/['"`>][A-Z][a-z]+ [a-z]+/.test(leggi('mock.js').replace(/\/\/.*/g, '').replace('Market data by Sparcero', '')), 'testo scritto fuori da testi.js');
});
test('pagina senza JavaScript: allineata ai dati', () => assert.equal((leggi('index.html').match(/^<tr><td>/gm) || []).length, B.length));
