// Prove nel vero Chrome: node test/browser.mjs [indirizzo]. Playwright e server sono quelli del progetto principale, nella cartella accanto.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const prod = fileURLToPath(new URL('../../justbtp/', import.meta.url)),
  { chromium } = createRequire(prod + 'package.json')('@playwright/test');
let url = process.argv[2], server;
if (!url) {
  server = spawn(process.execPath, [prod + 'test/browser/server.js', '../ciaobond-test', process.env.PORTA ?? '5194', '/']);
  url = `http://127.0.0.1:${process.env.PORTA ?? 5194}/`;
  await new Promise(r => setTimeout(r, 800));
}
// L'orologio delle prove sta il giorno dopo gli ultimi prezzi: l'esito non dipende da quando si lanciano
const leggi = n => readFileSync(new URL('../' + n, import.meta.url), 'utf8'),
  PREZZI = new Function(leggi('prezzi.js') + ';return PREZZI')(),
  OGGI = new Date(Date.parse(PREZZI.giorno) + 864e5).toISOString().slice(0, 10),
  fra = n => +OGGI.slice(0, 4) + n + OGGI.slice(4),
  TOT = new Function(leggi('dati.js') + ';return B')().filter(x => x.m > OGGI).length;
const browser = await chromium.launch({ channel: 'chrome' });
async function apri(w = 1280, l = 'en', { giorno = OGGI, coda = '', ...o } = {}) {
  const p = await browser.newPage({ viewport: { width: w, height: 900 }, ...o });
  await p.clock.setFixedTime(new Date(giorno + 'T10:00Z'));
  p.setDefaultTimeout(8000);
  p.errori = [];
  p.on('pageerror', e => p.errori.push(e.message));
  await p.goto(url + (l ? '?l=' + l : '') + coda);
  return p;
}
const isin = p => p.$$eval('.apri', a => a.map(b => b.dataset.i));
const tutti = async p => { const b = p.locator('#piu button'); if (await b.count()) await b.click(); return isin(p); };
// Valori attesi ricalcolati qui dai dati, senza usare le funzioni della pagina
const dati = p => p.evaluate(() => vivi.map(x => ({ ...x, paese: new Intl.DisplayNames(document.documentElement.lang === 'it' ? 'it-IT' : 'en-GB', { type: 'region' }).of(x.c) })));

const prove = {
  async 'ordine iniziale per scadenza crescente'() {
    const p = await apri(), D = new Map((await dati(p)).map(x => [x.i, x])), l = (await tutti(p)).map(i => D.get(i).m);
    assert.equal(l.length, TOT);
    assert.deepEqual(l, [...l].sort());
    assert.equal(await p.locator('[data-verso=su]').getAttribute('data-col'), 'm');
    assert.equal(await p.locator('[data-verso]').count(), 1);
  },
  async 'ordinamento: ogni colonna, due direzioni, mancanti sempre in fondo'() {
    for (const lang of ['en', 'it']) {
      const p = await apri(1280, lang), D = new Map((await dati(p)).map(x => [x.i, x]));
      const val = { c: x => x.c, u: x => x.u, r: x => (x.k === 'single' ? x.r / 5 : x.r), m: x => Date.parse(x.m), p: x => x.p, y: x => x.y, t: x => (x.t ? Date.parse(x.t.slice(0, 10)) : null) };
      for (const [k, v] of Object.entries(val))
        for (const verso of [1, -1]) {
          await p.click(`[data-s=${k}]`);
          assert.equal(await p.locator('[data-verso]').getAttribute('data-verso'), verso > 0 ? 'su' : 'giu');
          const ordine = (await tutti(p)).map(i => D.get(i)), l = ordine.map(v), pieni = l.filter(x => x !== null),
            incerti = k === 'y' ? ordine.map((x, i) => (x.dubbio ? i : -1)).filter(i => i >= 0) : [];
          if (k === 'y') assert.deepEqual(incerti, incerti.map((_, i) => pieni.length - incerti.length + i), 'prezzi incerti dopo gli altri');
          assert.equal(l.length, TOT);
          assert.ok(l.slice(pieni.length).every(x => x === null), k + ': mancanti in fondo');
          for (let i = 1; i < pieni.length; i++) {
            if (i === incerti[0]) continue;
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
    for (const [i, lo, hi] of [[0, '', fra(1)], [1, fra(1), fra(3)], [2, fra(3), fra(5)], [3, fra(5), fra(10)], [4, fra(10), '9']]) {
      await p.selectOption('#m', String(i));
      const l = await tutti(p);
      assert.ok(l.length && l.every(x => D.get(x).m >= lo && D.get(x).m < hi), 'fascia ' + i);
      visti.push(...l);
    }
    assert.equal(visti.length, TOT);
    assert.equal(new Set(visti).size, TOT);
  },
  async 'filtri da soli e insieme, con ricerca e azzeramento'() {
    const p = await apri(), D = await dati(p);
    const conta = async (atteso, nome) => assert.deepEqual((await tutti(p)).sort(), atteso.map(x => x.i).sort(), nome);
    await p.selectOption('#c', 'FR'); await conta(D.filter(x => x.c === 'FR'), 'Paese');
    await p.selectOption('#k', 'infl'); await conta(D.filter(x => x.c === 'FR' && x.k === 'infl'), 'Paese e tipo');
    await p.selectOption('#m', '3'); await conta(D.filter(x => x.c === 'FR' && x.k === 'infl' && x.m >= fra(5) && x.m < fra(10)), 'tre filtri');
    await p.fill('#q', '2034'); await conta(D.filter(x => x.i === 'FR001400JI88'), 'tre filtri e ricerca');
    assert.match(await p.innerText('#n'), /^1 bond$/);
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
      ['en', /^(\d+) bonds$/, 'Price per 100 of nominal value, excluding accrued interest.', 'Depends on inflation'],
      ['it', /^(\d+) titoli$/, 'Prezzo per 100 di valore nominale, cedola maturata esclusa.', "Dipende dall'inflazione"]
    ]) {
      const p = await apri(1280, l);
      assert.equal(+(await p.innerText('#n')).match(riepilogo)?.[1], TOT);
      assert.equal(await p.innerText('h1'), l === 'en' ? 'European government bonds. Made simple.' : 'Titoli di Stato europei. Resi semplici.');
      assert.equal(await p.$eval('h1 span', e => getComputedStyle(e).color), await p.$eval('.logo b', e => getComputedStyle(e).color));
      assert.equal(await p.innerText('[data-s=y]'), l === 'en' ? 'Gross yield' : 'Rendimento lordo');
      assert.equal(await p.locator('.tab abbr').first().getAttribute('title'), l === 'en' ? 'Italy' : 'Italia');
      assert.ok(await p.$$eval('.tab .solo-pc .flag use', a => a.length === 40 && a.every(u => u.getBBox().width >= 18)), 'bandiere disegnate');
      // Nella lista niente orari e niente "Fissa": si scrive solo il tipo di cedola diverso dal normale
      await tutti(p);
      assert.ok(!/\d\d:\d\d|Fixed|Fissa/.test(await p.innerText('#l')));
      // La citazione della fonte e' una condizione d'uso dei prezzi
      assert.match(await p.innerText('#pie'), /Market data by Sparcero/);
      assert.equal(await p.getAttribute('#pie dd a', 'href'), 'https://sparcero.com/');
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
      assert.ok((await p.$$eval('.tab .p.y', a => a.map(x => x.textContent + x.firstElementChild.title))).every(x => x === '–' + legato));
      assert.deepEqual(p.errori, []);
    }
  },
  async 'telefono: dati principali, dettagli apribili, niente scorrimento laterale'() {
    for (const w of [320, 390, 600, 700, 1080])
      for (const l of ['en', 'it']) {
        const p = await apri(w, l), i = 'IT0003934657';
        for (const s of ['m1', 'y-1', 'r1', 't1']) {
          await p.selectOption('#s', s);
          await p.locator('.apri').first().click();
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w, `${w} ${l} ${s}`);
          const fuori = await p.$$eval('#l li *, #x', a => a.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.className + e.textContent.slice(0, 40)));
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
        assert.ok([i, '2037', new Intl.NumberFormat(l === 'en' ? 'en-GB' : 'it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 3 }).format(PREZZI.p[i][0]), 'IT ·'].every(s => riga.includes(s)), riga);
        const b = p.locator('.apri');
        assert.equal(await p.isVisible('.altro'), false);
        await b.focus(); await p.keyboard.press('Enter');
        assert.equal(await b.getAttribute('aria-expanded'), 'true');
        assert.match(await p.innerText('.altro'), l === 'en' ? /4%[\s\S]*\d\.\d\d%[\s\S]*EUR[\s\S]*\d{4}/ : /4%[\s\S]*\d,\d\d%[\s\S]*EUR[\s\S]*\d{4}/);
        if (w <= 600) await p.click('#f-apri');
        assert.ok(await p.isVisible('#m'));
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w);
        assert.deepEqual(p.errori, []);
      }
  },
  async 'computer: nessun testo fuori posto; indirizzo non puo\' inserire codice'() {
    for (const w of [1081, 1200, 1201, 1280, 1600])
      for (const l of ['en', 'it']) {
        const p = await apri(w, l);
        await tutti(p);
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w);
        const fuori = await p.$$eval('.r > *, .cap button', a => a.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 40)));
        assert.deepEqual([...new Set(fuori)], [], `${w} ${l}`);
        assert.equal(await p.locator('.apri').first().isVisible(), false);
        // Distanze: la stessa fra tutte le colonne, e date su una riga sola
        const b = await p.$$eval('#cap > div', a => a.filter(e => e.offsetParent).map(e => e.getBoundingClientRect()).map(r => [r.left, r.right])),
          vuoti = b.slice(1).map((c, i) => c[0] - b[i][1]);
        assert.ok(Math.min(...vuoti) >= 12 && Math.max(...vuoti) - Math.min(...vuoti) < 1, `${w} ${l} ${vuoti}`);
      }
    const p = await apri();
    await p.goto(url + '?l=constructor&s=zz&k=toString&c=XX&q=' + encodeURIComponent('"><img src=x onerror=window.colpito=1>'));
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => window.colpito), undefined);
    assert.deepEqual(p.errori, []);
  },
  async 'pannello: si apre, cambia titolo, si chiude in ogni modo, lista ferma'() {
    for (const [w, l] of [[1280, 'en'], [390, 'it']]) {
      const p = await apri(w, l), aperto = () => p.isVisible('#drawer');
      if (w <= 600) await p.click('#f-apri');
      await p.selectOption('#c', 'DE');
      const riga = p.locator('.tab .r').nth(15), altra = p.locator('.tab .r').nth(16), i = (await riga.getAttribute('href')).slice(1), i2 = (await altra.getAttribute('href')).slice(1);
      await riga.scrollIntoViewIfNeeded();
      await p.waitForTimeout(100);
      const dove = await p.evaluate(() => scrollY);
      assert.ok(dove > 100);
      const modi = [() => p.goBack(), () => p.click('.chiudi'), () => p.keyboard.press('Escape'), ...(w > 600 ? [() => p.mouse.click(8, 400)] : [])];
      for (const chiudi of modi) {
        await riga.click({ position: { x: 60, y: 12 } });
        assert.ok(await aperto());
        assert.match(await p.innerText('#drawer'), new RegExp(i));
        assert.equal(await p.evaluate(() => document.activeElement.id), 'd-nome');
        assert.equal(new URL(p.url()).hash, '#' + i);
        assert.equal((await p.locator('#drawer').boundingBox()).width, w > 600 ? 500 : w);
        if (w > 600) {
          await altra.click({ position: { x: 60, y: 12 } });
          assert.ok(await aperto());
          assert.match(await p.innerText('#drawer'), new RegExp(i2));
          assert.equal(await altra.getAttribute('aria-current'), 'true');
          assert.equal(await p.locator('.r[aria-current]').count(), 1);
        } else assert.equal(await p.evaluate(() => document.querySelector('#elenco').inert), true);
        await p.click('#sim label'); // un clic dentro non chiude
        await p.evaluate(() => { const d = document.querySelector('#drawer'); d.scrollTop = d.scrollHeight; });
        assert.ok((await p.locator('.chiudi').boundingBox()).y < 40, 'X sempre a portata');
        assert.ok(await aperto());
        await chiudi();
        await p.waitForTimeout(150);
        assert.equal(await aperto(), false);
        assert.equal(new URL(p.url()).hash, '');
        assert.equal(await p.evaluate(() => document.querySelector('#elenco').inert), false);
        assert.ok(Math.abs((await p.evaluate(() => scrollY)) - dove) < 5, 'stesso punto della lista');
        assert.equal(await p.inputValue('#c'), 'DE');
      }
      await p.click('#nav a >> nth=1');
      await p.waitForSelector('#scheda .metodo');
      assert.match(await p.innerText('#scheda'), l === 'en' ? /Uncertain price/ : /Prezzo incerto/);
      await p.click('#nav a >> nth=0');
      await p.waitForSelector('#elenco', { state: 'visible' });
      assert.deepEqual(p.errori, []);
    }
    const p = await apri(1280, 'en', { coda: '#IT0003934657' });
    assert.match(await p.innerText('#drawer'), /IT0003934657/);
    await p.keyboard.press('Escape');
    assert.equal(await p.isVisible('#drawer'), false);
    assert.equal(new URL(p.url()).hash, '');
  },
  async 'simulatore: prezzo incerto, vecchio o mancante; cifre italiane; selezione di testo'() {
    for (const l of ['en', 'it']) {
      const p = await apri(1280, l, { giorno: '2027-01-02' });
      const casi = await p.evaluate(() => {
        const out = [], apriT = x => { history.replaceState(null, '', '#' + x.i); vista(true); };
        for (const x of vivi.filter(x => !['infl', 'float'].includes(x.k))) {
          apriT(x);
          const campo = document.querySelector('#s-p').value, conto = document.querySelector('#esito .tot'), avviso = !!document.querySelector('#esito .avviso');
          if (!x.p || x.no === 'old') { if (campo || conto) out.push(x.i + ' usa un prezzo vecchio o mancante'); }
          else if (!campo) out.push(x.i + ' senza prezzo');
          else if (conto && (avviso !== !!x.dubbio || conto.classList.contains('incerto') !== !!x.dubbio)) out.push(x.i + ' avviso');
        }
        const di = g => vivi.find(x => x.k === 'fixed' && g(x))?.i;
        return { out, incerto: di(x => x.dubbio), vecchio: di(x => x.no === 'old'), manca: di(x => x.no === 'price'), buono: di(x => x.y && !x.dubbio && x.p < 99 && x.u === 'EUR') };
      });
      assert.deepEqual(casi.out, []);
      const vai = i => p.evaluate(i => { history.replaceState(null, '', '#' + i); vista(true); }, i), esito = () => p.innerText('#esito'),
        colore = () => p.$eval('#esito .tot', e => getComputedStyle(e).color), verde = await p.$eval('.logo b', e => getComputedStyle(e).color);
      await vai(casi.incerto);
      assert.ok((await esito()).startsWith(l === 'en' ? 'Uncertain price' : 'Prezzo incerto'));
      assert.match(await esito(), l === 'en' ? /Indicative result/ : /Risultato indicativo/);
      assert.doesNotMatch(await esito(), /Gross profit|Guadagno lordo|\+/);
      assert.notEqual(await colore(), verde);
      await p.fill('#s-p', l === 'en' ? '97.5' : '97,5'); // col prezzo dell'utente l'avviso sul nostro non serve
      assert.equal(await p.locator('#esito .avviso').count(), 0);
      await vai(casi.vecchio);
      assert.match(await esito(), l === 'en' ? /too old to use/ : /troppo vecchio per usarlo/);
      await p.fill('#s-p', '97,5');
      assert.match(await esito(), l === 'en' ? /Purchase cost/ : /Costo d'acquisto/);
      await vai(casi.manca);
      assert.match(await esito(), l === 'en' ? /no recent price/ : /prezzo recente/);
      await vai(casi.buono);
      assert.equal(await colore(), verde);
      const risultati = [];
      for (const s of ['10.000', '10,000', '10000', '10 000']) { await p.fill('#s-a', s); risultati.push(await esito()); assert.equal(await p.getAttribute('[data-v="10000"]', 'aria-pressed'), 'true'); }
      assert.equal(new Set(risultati).size, 1);
      assert.doesNotMatch(risultati[0], /not enough|non basta/);
      await p.click('[data-v="5000"]');
      assert.equal(await p.inputValue('#s-a'), l === 'en' ? '5,000' : '5.000');
      // si seleziona del testo nel pannello e si rilascia fuori: resta aperto; un clic fuori lo chiude ancora
      const b = await p.locator('#s-a').boundingBox();
      await p.mouse.move(b.x + 60, b.y + 20); await p.mouse.down(); await p.mouse.move(600, b.y + 20, { steps: 4 }); await p.mouse.up();
      await p.waitForTimeout(100);
      assert.ok(await p.isVisible('#drawer'));
      await p.mouse.click(8, 400);
      await p.waitForTimeout(150);
      assert.equal(await p.isVisible('#drawer'), false);
      assert.deepEqual(p.errori, []);
    }
  },
  async 'cedole nel tempo: lista e pannello cambiano il giorno giusto'() {
    await Promise.all([
      ['2027-03-04', 'IT0005583486', '3.25%', 'Step-up, then 4%'], ['2027-03-05', 'IT0005583486', '4%', 'Fixed'],
      ['2027-05-13', 'IT0005594483', '3.35%', 'Step-up, then 3.9%'], ['2027-05-14', 'IT0005594483', '3.9%', 'Fixed'],
      ['2027-01-02', 'IT0005672024', '2.6%', 'Step-up, then 3.1%, 4%'],
      ['2027-04-14', 'IT0005534984', '3.705%', 'Floating, resets every 6 months'], ['2027-04-15', 'IT0005534984', 'Not available', 'Floating']
    ].map(async ([giorno, i, ced, tipo]) => {
      const p = await apri(1280, 'en', { giorno, coda: '#' + i }), righe = (await p.innerText('#drawer .dati')).split('\n').map(s => s.trim());
      assert.equal(righe[righe.indexOf('Coupon type') + 1], tipo, giorno + i);
      assert.equal(righe[righe.indexOf('Coupon') + 1], ced, giorno + i);
      await p.keyboard.press('Escape');
      await p.fill('#q', i);
      assert.match(await p.innerText('.tab .r'), new RegExp('EUR\\s+' + ced.replace('.', '\\.')), giorno + i);
      assert.deepEqual(p.errori, []);
    }));
  },
  async 'pannello: ogni titolo, nelle due lingue, senza buchi ne\' testi fuori posto'() {
    await Promise.all([[1280, 'en'], [320, 'it']].map(async ([w, l]) => {
      const p = await apri(w, l);
      const male = await p.evaluate(() => {
        const out = [], d = document.querySelector('#drawer');
        for (const x of vivi) {
          history.replaceState(null, '', '#' + x.i); vista(true);
          d.querySelectorAll('details').forEach(e => { e.open = true; });
          const s = d.innerText, n = d.querySelectorAll('tbody tr').length, [, fonte] = CEDOLE[x.i] ?? [];
          if (!s.includes(x.i) || /undefined|NaN|null|Infinity|\{\w\}/.test(s)) out.push(x.i + ' testo');
          if (d.scrollWidth > d.clientWidth || [...d.querySelectorAll('dd,dt,td,h2,p,.btn,label')].some(e => e.offsetParent && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1)) out.push(x.i + ' largo');
          if (!!n !== !!(fonte && x.k !== 'zero')) out.push(x.i + ' date senza fonte');
          if (!!d.querySelector('#sim') === ['infl', 'float'].includes(x.k)) out.push(x.i + ' simulatore');
        }
        return out;
      });
      assert.deepEqual(male, []);
      assert.deepEqual(p.errori, []);
    }));
  },
  async 'pannello: simulatore e calendario'() {
    const p = await apri(1280, 'en', { coda: '#IT0005633794' }), conto = () => p.innerText('#esito');
    const soldi = v => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR' }).format(v);
    await p.fill('#s-d', '2027-01-04');
    await p.fill('#s-p', '99.955');
    // a mano: 9 lotti, 134 giorni di rateo su 184, una cedola da 1,275
    const costo = 90 * (99.955 + (1.275 * 134) / 184);
    for (const s of [soldi(9000), soldi(costo), soldi(114.75), soldi(9114.75), '+' + soldi(9114.75 - costo), '6 Jan 2027', '1 payment']) assert.ok((await conto()).includes(s), s + '\n' + (await conto()));
    await p.fill('#s-p', '105');
    assert.match(await conto(), /Gross loss/);
    await p.click('[data-v="1000"]');
    assert.match(await conto(), /not enough/);
    await p.fill('#s-a', '');
    assert.match(await conto(), /Enter an amount/);
    await p.fill('#s-a', '5000'); await p.fill('#s-d', '2027-02-24');
    assert.match(await conto(), /Too close to maturity/);
    assert.match(await p.innerText('#drawer table'), /25 Feb 2027\s+1\.275/);
    assert.match(await p.innerText('#drawer'), /Twice a year/);
    assert.equal(await p.innerText('#drawer .isin'), 'IT0005633794');
    assert.deepEqual(p.errori, []);
  },
  async 'lingua e filtri: dal browser, ricordati, nell\'indirizzo'() {
    for (const [locale, l] of [['it-IT', 'it'], ['de-DE', 'en'], ['en-US', 'en']]) assert.equal(await (await apri(1280, '', { locale })).getAttribute('html', 'lang'), l);
    const p = await apri(1280, '', { locale: 'it-IT' });
    await p.selectOption('#lang', 'en');
    for (const [k, v] of [['c', 'DE'], ['m', '3'], ['u', 'EUR'], ['k', 'fixed']]) await p.selectOption('#' + k, v);
    await p.fill('#q', '2034'); await p.click('[data-s=y]'); await p.click('[data-s=y]');
    const prima = await isin(p);
    await p.reload();
    assert.equal(await p.getAttribute('html', 'lang'), 'en');
    assert.deepEqual(await isin(p), prima);
    assert.ok(prima.length > 0 && prima.length < 10);
    await p.click('#x');
    assert.deepEqual([...new URL(p.url()).searchParams.keys()].sort(), ['d', 's']);
    assert.deepEqual(p.errori, []);
  },
  async 'prezzi fermi: avviso, niente rendimenti vecchi, scaduti tolti'() {
    const p = await apri(), dopo = new Date(Date.parse(OGGI) + 40 * 864e5).toISOString().slice(0, 10), v = await apri(1280, 'en', { giorno: dopo });
    assert.equal(await p.isVisible('#fermi'), false);
    assert.match(await v.innerText('#fermi'), /not been updated since/);
    const D = await dati(v);
    assert.ok(D.length < TOT && D.every(x => x.m > dopo && x.y === null));
  },
  async 'file mancante: lo dice e offre di riprovare'() {
    for (const n of ['testi', 'dati', 'cedole', 'prezzi', 'rendimento', 'cerca', 'scheda', 'mock']) {
      const p = await browser.newPage({ locale: 'it-IT' });
      await p.route(`**/${n}.js*`, r => r.abort());
      await p.goto(url);
      assert.match(await p.innerText('#fermi'), /Non riusciamo a caricare/, n);
      assert.ok(await p.isVisible('#fermi button'));
      assert.ok(await p.locator('main table tr, #q').count() > 0);
      await p.unroute(`**/${n}.js*`);
      await p.click('#fermi button');
      await p.waitForSelector('#q');
      assert.equal(await p.isVisible('#fermi button'), false);
      await p.close();
    }
  }
};
const esiti = await Promise.all(Object.entries(prove).filter(([n]) => n.includes(process.env.PROVA ?? '')).map(async ([n, f]) => { try { await f(); return ['ok  ', n]; } catch (e) { return ['NO  ', n + '\n' + (e.message || e).slice(0, 900)]; } }));
for (const e of esiti) console.log(...e);
await browser.close();
server?.kill();
process.exit(esiti.some(e => e[0] === 'NO  ') ? 1 : 0);
