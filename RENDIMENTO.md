# Rendimento lordo e netto a scadenza, indicativi

Non è garantito e non è un dato in tempo reale: parte dall'ultimo scambio. La spiegazione per chi usa il sito è sopra la tabella, nelle chiavi `howTitle` e `how` di `testi.js`.

Il calcolo è in `rendimento.js`, separato dalla pagina: `RENDIMENTO.lordo(titolo)` restituisce `{ y, w }`, lordo e netto in percentuale, oppure `{ no }` con il motivo. Non stima mai un dato mancante.

## Metodo

È il tasso annuo composto che eguaglia cedole future e rimborso a 100 al prezzo secco più il rateo. È annuo per tutti i Paesi, così BTP e Gilt (due cedole l'anno) si confrontano con Bund e OAT (una). Per BTP e Gilt è quindi un po' più alto del rendimento semestrale usato da alcuni siti.

- **Regolamento:** secondo giorno TARGET dopo l'ultimo scambio, non dopo la data di oggi.
- **Giorni:** effettivi/effettivi (ICMA); 30/360 per la Norvegia.
- **Cedole crescenti:** si usano i tassi già fissati per ogni anno. Premi fedeltà e premi legati al PIL esclusi: non spettano a chi compra sul mercato.

## Netto

Stesso calcolo, con l'imposta italiana del 12,5% su cedole, rateo e guadagno di chi compra sotto 100. È la regola del sito principale (`analyse` in `acquisto.ts`), senza commissione. Vale per una persona che risiede in Italia.

- Chi paga più di 100 ha una perdita alla scadenza: non si conta nessun recupero fiscale.
- Bollo (0,20% l'anno), spese della banca e cambio non sono compresi.
- Imposte trattenute all'estero: si presume che non ce ne siano.

## Ipotesi

La frequenza delle cedole non è nel registro ESMA: si usa la regola di ogni Stato, due l'anno per Italia e Regno Unito, una per gli altri.

| Stati | Fonte |
| --- | --- |
| Area euro e Regno Unito | [Convenzioni di mercato, EFC](https://economic-financial-committee.europa.eu/system/files/2020-01/5%20-%20Market%20conventions.pdf), 2019 |
| Belgio | [Agenzia del debito](https://news.belgium.be/en/node/42867/pdf): cedola annuale nei comunicati di emissione |
| Norvegia | [Norges Bank](https://www.norges-bank.no/contentassets/1c6c3a21078440e99857e5b8b066b110/norway-issued-new-norwegian-government-bond-ngb-08-2033.pdf): annuale, 30/360 |
| Grecia | [PDMA](https://www.pdma.gr/en/announcements/t-bills-2/eur-4-0-billion-ggb-3-375-16-june-2036): annuale, effettivi/effettivi. I titoli dello scambio del 2012 pagano il 4,3% fisso dal 2022, una volta l'anno: confermato da sei schede di Borsa Italiana |

Prima cedola dei titoli nuovi: può essere più corta o più lunga e il dato manca. Sui 43 titoli recenti l'effetto stimato è al massimo 0,014 punti.

## Quando non si calcola

| Motivo | Perché |
| --- | --- |
| Legati all'inflazione, tasso variabile | Le cedole future non sono note |
| Meno di 30 giorni tra regolamento e scadenza | Un solo centesimo di prezzo sposta molto il risultato: 0,37 punti su un BOT a 10 giorni. Fino a 1 anno si mostra un solo decimale |
| Prezzo mancante | Nessuno scambio a Milano negli ultimi 30 giorni |
| Prezzo di più di 7 giorni | Il mercato si è mosso |
| Gilt vicini allo stacco della cedola | La cedola potrebbe spettare a chi vende |

## Prezzo incerto

`RENDIMENTO.valuta(titoli, oggi)` segna un rendimento come incerto; la pagina lo mostra dopo gli altri nell'ordine per rendimento.

| Motivo | Regola |
| --- | --- |
| `few` | Meno di 3 scambi negli ultimi 5 giorni di Borsa |
| `wide` | Fra 3 e 49 scambi, e il prezzo più basso e il più alto danno rendimenti distanti più di 0,3 punti, tolto l'avvicinarsi naturale a 100 |
| `off` | Più di 0,35 punti dalla mediana dei titoli simili dello stesso Stato |
| `gr2012` | Titoli greci dello scambio del 2012: si confermano a vicenda a prezzi fuori mercato, quindi il confronto non li vede |

Soglie scelte il 31/12/2026 su 95 schede di Borsa Italiana (prezzi di riferimento del 30/12). Il campione è lo stesso usato per sceglierle: vanno ricontrollate su altri titoli.

## Limiti

- Il prezzo è l'ultimo scambio, non una quotazione: su titoli poco scambiati può essere vecchio o fuori mercato, e il rendimento lo segue. Il giorno è in "Last updated".
- Bollo, commissioni e cambio (GBP, NOK, CHF) non sono compresi.
- ESMA segna come "a tasso fisso" molti titoli legati all'inflazione (OAT€i, Gilt indicizzati). In `dati.js` 27 sono stati corretti dal nome; `test/base.test.mjs` controlla che non ricapiti.
