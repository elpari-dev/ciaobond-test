# ciaoBOND, ambiente di test

Bozza della nuova home. I prezzi si aggiornano ogni giorno di Borsa, vedi sotto.

Sito vero: https://elpari-dev.github.io/ciaobond-prod/

Market data by Sparcero. Anagrafica dei titoli: ESMA FIRDS.

Questo indirizzo condivide la memoria del browser con il sito vero: prima di mettere qui il portafoglio, usare una chiave di salvataggio diversa.

## Pubblicazione

Il sito di test si pubblica dal ramo `home-ux`, non da `main`: ogni push su `home-ux` va online.

## File

- `testi.js`: tutti i testi, inglese e italiano
- `dati.js`: anagrafica dei titoli, senza prezzi
- `cedole.js`: data di emissione e fonte ufficiale delle date delle cedole, generato da `scripts/cedole.py` (istruzioni nel file)
- `prezzi.js`, `storico.json`: generati da `scripts/aggiorna.py`, non si toccano a mano
- `rendimento.js`: rendimento lordo a scadenza, metodo e limiti in `RENDIMENTO.md`
- `cerca.js`: la ricerca, con sinonimi in italiano e inglese
- `scheda.js`: il pannello di un titolo (`#ISIN`), con simulatore e calendario, e "Come funziona"
- `mock.js`: filtri, ordinamento e lista

## Prezzi automatici

`.github/workflows/prezzi.yml` scarica gli scambi del giorno prima, lancia i test e pubblica. GitHub rispetta gli orari solo se il file sta nel ramo principale del repo: finché il principale è `main`, l'aggiornamento non parte da solo. A mano: `python scripts/aggiorna.py`.

Se i prezzi si fermano, dopo 5 giorni la pagina lo scrive in alto, e dopo 7 i rendimenti spariscono.

Non si aggiornano da soli: elenco dei titoli (nuove emissioni) e cedola dei CCTeu. Quella scritta in `dati.js` (`r`) vale fino al giorno `v`: da allora la pagina la dà per non disponibile. Le cedole crescenti invece cambiano da sole, all'anniversario, con i tassi di `a`.

Dopo una modifica: `node prerender.mjs`, poi `node --test test/base.test.mjs` e `node test/browser.mjs`.
