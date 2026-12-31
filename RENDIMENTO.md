# Rendimento lordo indicativo a scadenza

Non è garantito e non è un dato in tempo reale: parte dall'ultimo scambio. La spiegazione per chi usa il sito è sopra la tabella, nelle chiavi `howTitle` e `how` di `testi.js`.

Il calcolo è in `rendimento.js`, separato dalla pagina: `RENDIMENTO.lordo(titolo)` restituisce `{ y }` in percentuale oppure `{ no }` con il motivo. Non stima mai un dato mancante.

## Metodo

È il tasso annuo composto che eguaglia cedole future e rimborso a 100 al prezzo secco più il rateo. È annuo per tutti i Paesi, così BTP e Gilt (due cedole l'anno) si confrontano con Bund e OAT (una). Per BTP e Gilt è quindi un po' più alto del rendimento semestrale usato da alcuni siti.

- **Regolamento:** secondo giorno TARGET dopo l'ultimo scambio, non dopo la data di oggi.
- **Giorni:** effettivi/effettivi (ICMA); 30/360 per la Norvegia.
- **Cedole crescenti:** si usano i tassi già fissati per ogni anno. Premi fedeltà e premi legati al PIL esclusi: non spettano a chi compra sul mercato.

## Ipotesi

La frequenza delle cedole non è nel registro ESMA: si usa la regola di ogni Stato, due l'anno per Italia e Regno Unito, una per gli altri.

| Stati | Fonte |
| --- | --- |
| Area euro e Regno Unito | [Convenzioni di mercato, EFC](https://economic-financial-committee.europa.eu/system/files/2020-01/5%20-%20Market%20conventions.pdf), 2019 |
| Belgio | [Agenzia del debito](https://news.belgium.be/en/node/42867/pdf): cedola annuale nei comunicati di emissione |
| Norvegia | [Norges Bank](https://www.norges-bank.no/contentassets/1c6c3a21078440e99857e5b8b066b110/norway-issued-new-norwegian-government-bond-ngb-08-2033.pdf): annuale, 30/360 |
| Grecia | [PDMA](https://www.pdma.gr/en/announcements/t-bills-2/eur-4-0-billion-ggb-3-375-16-june-2036): annuale, effettivi/effettivi. I titoli dello scambio del 2012 pagano il 4,3% fisso dal 2022; per loro la frequenza annuale è la stessa regola, non verificata sui termini originali |

Prima cedola dei titoli nuovi: può essere più corta o più lunga e il dato manca. Sui 43 titoli recenti l'effetto stimato è al massimo 0,014 punti.

## Quando non si calcola

| Motivo | Perché |
| --- | --- |
| Legati all'inflazione, tasso variabile | Le cedole future non sono note |
| Meno di 90 giorni alla scadenza | Pochi centesimi di prezzo spostano il risultato di interi punti: un titolo norvegese a 48 giorni dava 12,38% |
| Prezzo mancante | Nessuno scambio recente a Milano |
| Gilt vicini allo stacco della cedola | La cedola potrebbe spettare a chi vende |

## Limiti

- Il prezzo è l'ultimo scambio, non una quotazione: su titoli poco scambiati può essere vecchio o fuori mercato, e il rendimento lo segue. Il giorno è in "Last updated".
- Tasse, bollo, commissioni e cambio (GBP, NOK, CHF) non sono compresi.
- ESMA segna come "a tasso fisso" molti titoli legati all'inflazione (OAT€i, Gilt indicizzati). In `dati.js` 27 sono stati corretti dal nome; `test/base.test.mjs` controlla che non ricapiti.
