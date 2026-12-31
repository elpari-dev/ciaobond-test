# ciaoBOND, ambiente di test

Bozza della nuova home. I prezzi sono fermi al 29 dicembre 2026.

Sito vero: https://elpari-dev.github.io/ciaobond-prod/

Market data by Sparcero. Anagrafica dei titoli: ESMA FIRDS.

Questo indirizzo condivide la memoria del browser con il sito vero: prima di mettere qui il portafoglio, usare una chiave di salvataggio diversa.

## Pubblicazione

Il sito di test si pubblica dal ramo `home-ux`, non da `main`: ogni push su `home-ux` va online.

## File

- `testi.js`: tutti i testi, inglese e italiano
- `dati.js`: i titoli
- `rendimento.js`: rendimento lordo a scadenza, metodo e limiti in `RENDIMENTO.md`
- `mock.js`: filtri, ordinamento e lista

Dopo una modifica: `node prerender.mjs`, poi `node --test test/base.test.mjs` e `node test/browser.mjs`.
