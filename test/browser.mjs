// Prove nel vero Chrome: node test/browser.mjs [indirizzo]. Playwright e server sono quelli del progetto principale, nella cartella accanto.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const prod = fileURLToPath(new URL('../../justbtp/', import.meta.url)),
  { chromium } = createRequire(prod + 'package.json')('@playwright/test');
let url = process.argv[2], server;
if (!url) {
  server = spawn(process.execPath, [prod + 'test/browser/server.js', '../ciaobond-test', '5194', '/']);
  url = 'http://127.0.0.1:5194/';
  await new Promise(r => setTimeout(r, 800));
}
const browser = await chromium.launch({ channel: 'chrome' });
async function apri(w = 1280, l = 'en') {
  const p = await browser.newPage({ viewport: { width: w, height: 900 } });
  p.errori = [];
  p.on('pageerror', e => p.errori.push(e.message));
  await p.goto(url + '?l=' + l);
  return p;
}
const isin = p => p.$$eval('.apri', a => a.map(b => b.dataset.i));
const tutti = async p => { const b = p.locator('#piu button'); if (await b.count()) await b.click(); return isin(p); };
// Valori attesi ricalcolati qui dai dati, senza usare le funzioni della pagina
const dati = p => p.evaluate(() => B.map(x => ({ ...x, paese: new Intl.DisplayNames(document.documentElement.lang === 'it' ? 'it-IT' : 'en-GB', { type: 'region' }).of(x.c) })));

const prove = {
  async 'ordine iniziale per scadenza crescente'() {
    const p = await apri(), D = new Map((await dati(p)).map(x => [x.i, x])), l = (await tutti(p)).map(i => D.get(i).m);
    assert.equal(l.length, 650);
    assert.deepEqual(l, [...l].sort());
    assert.equal(await p.locator('[data-verso=su]').getAttribute('data-col'), 'm');
    assert.equal(await p.locator('[data-verso]').count(), 1);
  },
  async 'ordinamento: ogni colonna, due direzioni, mancanti sempre in fondo'() {
    for (const lang of ['en', 'it']) {
      const p = await apri(1280, lang), D = new Map((await dati(p)).map(x => [x.i, x]));
      const val = { c: x => x.paese, u: x => x.u, r: x => (x.k === 'single' ? x.r / 5 : x.r), m: x => Date.parse(x.m), e: x => Date.parse(x.m), p: x => x.p, y: x => x.y, t: x => (x.t ? Date.parse(x.t) : null) };
      for (const [k, v] of Object.entries(val))
        for (const verso of [1, -1]) {
          await p.click(`[data-s=${k}]`);
          assert.equal(await p.locator('[data-verso]').getAttribute('data-verso'), verso > 0 ? 'su' : 'giu');
          const l = (await tutti(p)).map(i => v(D.get(i))), pieni = l.filter(x => x !== null);
          assert.equal(l.length, 650);
          assert.ok(l.slice(pieni.length).every(x => x === null), k + ': mancanti in fondo');
          for (let i = 1; i < pieni.length; i++) {
            const c = typeof pieni[i] === 'string' ? pieni[i - 1].localeCompare(pieni[i], lang) : pieni[i - 1] - pieni[i];
            assert.ok(c * verso <= 0, `${lang} ${k} ${verso}: ${pieni[i - 1]} prima di ${pieni[i]}`);
          }
        }
      await p.click('[data-s=n]');
      const nomi = await p.$$eval('.r .n b', a => a.map(b => b.textContent));
      assert.deepEqual(nomi, [...nomi].sort(new Intl.Collator(lang, { numeric: true }).compare));
      assert.deepEqual(p.errori, []);
    }
  },
  async 'scadenze: le cinque fasce coprono tutto senza doppioni'() {
    const p = await apri(), D = new Map((await dati(p)).map(x => [x.i, x])), visti = [];
    for (const [i, lo, hi] of [[0, '', '2027-12-30'], [1, '2027-12-30', '2029-12-30'], [2, '2029-12-30', '2031-12-30'], [3, '2031-12-30', '2036-12-30'], [4, '2036-12-30', '9']]) {
      await p.selectOption('#m', String(i));
      const l = await tutti(p);
      assert.ok(l.length && l.every(x => D.get(x).m >= lo && D.get(x).m < hi), 'fascia ' + i);
      visti.push(...l);
    }
    assert.equal(visti.length, 650);
    assert.equal(new Set(visti).size, 650);
  },
  async 'filtri da soli e insieme, con ricerca e azzeramento'() {
    const p = await apri(), D = await dati(p);
    const conta = async (atteso, nome) => assert.deepEqual((await tutti(p)).sort(), atteso.map(x => x.i).sort(), nome);
    await p.selectOption('#c', 'FR'); await conta(D.filter(x => x.c === 'FR'), 'Paese');
    await p.selectOption('#k', 'infl'); await conta(D.filter(x => x.c === 'FR' && x.k === 'infl'), 'Paese e tipo');
    await p.selectOption('#m', '3'); await conta(D.filter(x => x.c === 'FR' && x.k === 'infl' && x.m >= '2031-12-30' && x.m < '2036-12-30'), 'tre filtri');
    await p.fill('#q', '2034'); await conta(D.filter(x => x.i === 'FR001400JI88'), 'tre filtri e ricerca');
    assert.match(await p.innerText('#n'), /^1 bond · 1 country · Latest market price: /);
    await p.selectOption('#u', 'GBP'); assert.equal((await isin(p)).length, 0);
    assert.match(await p.innerText('#l'), /No bonds match/);
    await p.click('#x'); await conta(D, 'azzerati');
    await p.selectOption('#u', 'NOK'); await conta(D.filter(x => x.u === 'NOK'), 'valuta');
    await p.selectOption('#lang', 'it'); await conta(D.filter(x => x.u === 'NOK'), 'il filtro resta cambiando lingua');
    await p.fill('#q', 'norvegia 2030'); await conta(D.filter(x => x.c === 'NO' && x.m.startsWith('2030')), 'ricerca con valuta');
    await p.click('#x'); await p.fill('#q', 'IT0005390874'); await conta(D.filter(x => x.i === 'IT0005390874'), 'ISIN');
  },
  async 'riepilogo, spiegazioni e rendimento'() {
    for (const [l, riepilogo, prezzo, legato] of [
      ['en', '650 bonds · 14 countries · Latest market price: 29 Dec 2026, 17:35 (Rome time), not real time', 'Price per 100 of nominal value, excluding accrued interest.', 'Depends on inflation'],
      ['it', '650 titoli · 14 Paesi · Ultimo prezzo di mercato: 29 dic 2026, 17:35, non in tempo reale', 'Prezzo per 100 di valore nominale, cedola maturata esclusa.', "Dipende dall'inflazione"]
    ]) {
      const p = await apri(1280, l);
      assert.equal(await p.innerText('#n'), riepilogo);
      assert.equal(await p.innerText('[data-s=y]'), l === 'en' ? 'Indicative gross yield to maturity' : 'Rendimento lordo indicativo a scadenza');
      assert.equal(await p.isVisible('#come ul'), false);
      await p.focus('#come summary'); await p.keyboard.press('Enter');
      const come = await p.innerText('#come ul');
      for (const s of l === 'en' ? ['Not guaranteed', 'last trade', 'Coupon frequency', 'assume', 'Last updated'] : ['Non è garantito', 'ultimo scambio', 'Frequenza delle cedole', 'presumiamo', 'Aggiornato il']) assert.ok(come.includes(s), s);
      await p.keyboard.press('Enter');
      assert.equal(await p.isVisible('#tip-p'), false);
      await p.hover('[data-s=p]');
      assert.equal(await p.innerText('#tip-p'), prezzo);
      await p.mouse.move(0, 0);
      await p.focus('[data-s=p]'); await p.keyboard.press('Tab');
      assert.equal(await p.isVisible('#tip-y'), true);
      await p.keyboard.press('Enter');
      assert.equal(await p.evaluate(() => document.activeElement.dataset.s), 'y');
      await p.selectOption('#k', 'infl');
      assert.ok((await p.$$eval('.tab .y', a => a.map(x => x.textContent))).every(x => x === legato));
      assert.deepEqual(p.errori, []);
    }
  },
  async 'telefono: dati principali, dettagli apribili, niente scorrimento laterale'() {
    for (const w of [320, 390, 600, 700, 860])
      for (const l of ['en', 'it']) {
        const p = await apri(w, l), i = 'IT0003934657';
        for (const s of ['m1', 'y-1', 'r1', 't1']) {
          await p.selectOption('#s', s);
          await p.locator('.apri').first().click();
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w, `${w} ${l} ${s}`);
          const fuori = await p.$$eval('#l li *, .found *', a => a.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.className + e.textContent.slice(0, 40)));
          assert.deepEqual(fuori, []);
        }
        const piccoli = await p.$$eval('#app *', a => a.filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14 && parseFloat(getComputedStyle(e).fontSize) > 0).map(e => e.outerHTML.slice(0, 80)));
        assert.deepEqual(piccoli, []);
        await p.fill('#q', i);
        assert.ok((await p.locator('#x').boundingBox()).height < 50, 'pulsante su una riga');
        await p.click('#come summary');
        assert.ok(await p.isVisible('#come ul'));
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w);
        const riga = await p.innerText('.tab .r');
        assert.ok([i, '2037', l === 'en' ? '97.94' : '97,94', l === 'en' ? 'Italy' : 'Italia'].every(s => riga.includes(s)), riga);
        const b = p.locator('.apri');
        assert.equal(await p.isVisible('.altro'), false);
        await b.focus(); await p.keyboard.press('Enter');
        assert.equal(await b.getAttribute('aria-expanded'), 'true');
        assert.match(await p.innerText('.altro'), l === 'en' ? /4\.30%[\s\S]*EUR[\s\S]*29 Dec 2026/ : /4,30%[\s\S]*EUR[\s\S]*29 dic 2026/);
        if (w <= 600) await p.click('#f-apri');
        assert.ok(await p.isVisible('#m'));
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w);
        assert.deepEqual(p.errori, []);
      }
  },
  async 'computer: nessun testo fuori posto; indirizzo non puo\' inserire codice'() {
    for (const w of [861, 1000, 1200, 1201, 1280, 1600])
      for (const l of ['en', 'it']) {
        const p = await apri(w, l);
        await tutti(p);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w);
        const fuori = await p.$$eval('.r > *, .cap button', a => a.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 40)));
        assert.deepEqual([...new Set(fuori)], [], `${w} ${l}`);
        assert.equal(await p.locator('.apri').first().isVisible(), false);
      }
    const p = await apri();
    await p.goto(url + '?l=constructor&s=zz&k=toString&c=XX&q=' + encodeURIComponent('"><img src=x onerror=window.colpito=1>'));
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => window.colpito), undefined);
    assert.equal(await p.evaluate(() => localStorage.length), 0);
    assert.deepEqual(p.errori, []);
  }
};
const esiti = await Promise.all(Object.entries(prove).map(async ([n, f]) => { try { await f(); return ['ok  ', n]; } catch (e) { return ['NO  ', n + '\n' + (e.message || e).slice(0, 900)]; } }));
for (const e of esiti) console.log(...e);
await browser.close();
server?.kill();
process.exit(esiti.some(e => e[0] === 'NO  ') ? 1 : 0);
