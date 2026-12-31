"""Aggiorna prezzi.js con l'ultimo scambio a Milano (MOT o EuroTLX) di ogni titolo di dati.js.
Uso: python scripts/aggiorna.py            (scarica i giorni nuovi)
     python scripts/aggiorna.py cartella   (usa archivi euronext-AAAA-MM-GG.tar.gz gia' salvati)
Fonte: file giornalieri gratuiti di Sparcero, senza account ne' chiave. Stesse regole di prod (ciaobond-prod, scripts/update_prezzi.py).
Condizioni: scrivere "Market data by Sparcero" vicino ai dati e non farli pagare. https://sparcero.com/mifid-ii-data-licence/
storico.json tiene, per titolo, i giorni recenti con scambi: [giorno, scambi, minimo, massimo, ultimo prezzo, ora UTC], senza il 10% piu' estremo.
"""
import datetime as dt, hashlib, json, pathlib, re, statistics, sys, tarfile, io, time, urllib.request

QUI = pathlib.Path(__file__).resolve().parent.parent
URL = "https://fileservice.sparcero.com/"
FINESTRA = 5  # giorni di Borsa su cui si contano gli scambi e si misura quanto si e' mosso il prezzo
GIORNI = 10  # quanti archivi leggere al massimo in una volta
LONTANO = 0.02  # uno scambio piu' lontano di cosi' dalla mediana del giorno non conta
SALTO = 0.05  # un prezzo che cambia piu' di cosi' aspetta la conferma del giorno di Borsa successivo
MINIMO = 0.8  # quota di titoli italiani scambiati, sotto la quale il giorno e' considerato incompleto
VECCHIO = 30  # giorni dopo i quali un prezzo si dimentica
FERMA = 5  # giorni senza archivi nuovi dopo i quali la fonte e' considerata ferma


class Errore(Exception):
    pass


def scarica(path, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(URL + path, headers={"User-Agent": "Mozilla/5.0"}), timeout=90) as r:
                return r.read()
        except Exception as e:
            if i == tries - 1:
                raise Errore(f"Non riesco a leggere {URL + path}: {e}")
            time.sleep(20 * (i + 1))


def archivi(dopo, cartella=None):
    """[(giorno, funzione che ne da' il contenuto)] dei giorni successivi a "dopo", dal piu' vecchio"""
    if cartella:
        l = [(p.name[9:19], p.read_bytes) for p in pathlib.Path(cartella).glob("euronext-*.tar.gz")]
    else:
        def prendi(f):
            b = scarica(f["file"])
            if hashlib.sha256(b).hexdigest() != f["sha256"]:
                raise Errore(f"{f['file']} e' arrivato danneggiato")
            return b
        file = next((s["files"] for s in json.loads(scarica("index.json"))["sources"] if s["source"] == "euronext"), None)
        if not file:
            raise Errore("Euronext non e' piu' nell'indice di Sparcero")
        l = [(f["date"], lambda f=f: prendi(f)) for f in file]
    return sorted((x for x in l if x[0] > dopo), key=lambda x: x[0])[-GIORNI:]


def mercato(x):
    return "ETLX" if x["c"] in ("GB", "NO") else "MOTX"


def scambi(archivio, titoli):
    """{isin: [(secondi UTC, prezzo)]} degli scambi in percentuale del nominale, ognuno sul suo mercato di Milano"""
    out, cerca = {}, re.compile(rb'"isin"\s*:\s*"([A-Z0-9]{12})"')
    with tarfile.open(fileobj=io.BytesIO(archivio), mode="r|gz") as t:
        for m in t:
            if not m.isfile():
                continue
            for riga in t.extractfile(m):
                k = cerca.search(riga)
                if not k or (i := k[1].decode()) not in titoli:
                    continue
                r = json.loads(riga)
                if r["venue"] == mercato(titoli[i]) and r["currency"] == "" and not r.get("offBook"):
                    out.setdefault(i, []).append((float(r["tradingDateTime"]), float(r["price"])))
    return out


def riassunto(giorno, l):
    """[giorno, scambi, minimo, massimo, ultimo, ora] degli scambi credibili, o None"""
    l = [x for x in l if 10 <= x[1] <= 250]
    if not l:
        return None
    m = statistics.median(p for _, p in l)
    l = [x for x in l if abs(x[1] / m - 1) <= LONTANO]
    if not l:
        return None
    t, p = max(l, key=lambda x: x[0])
    q = dt.datetime.fromtimestamp(t, dt.timezone.utc)
    if q.strftime("%Y-%m-%d") != giorno:
        raise Errore(f"{giorno}: scambio datato {q:%Y-%m-%d}")
    # con molti scambi si lascia fuori il 10% piu' basso e il 10% piu' alto: pochi ordini strani non fanno sembrare incerto un titolo liquido
    prezzi = sorted(x[1] for x in l)
    fuori = len(prezzi) // 10
    return [giorno, len(l), prezzi[fuori], prezzi[-1 - fuori], p, q.strftime("%H:%M")]


def aggiorna(stato, giorno, per_isin, titoli):
    """Stato dopo un giorno di Borsa. stato = {letto, giorni: [giorni di Borsa recenti], titoli: {isin: [riassunti]}}"""
    nuovi = {i: r for i in per_isin if (r := riassunto(giorno, per_isin[i]))}
    italiani = [i for i, x in titoli.items() if x["c"] == "IT" and x["m"] > giorno]
    # Il 24 e il 31 dicembre l'archivio puo' esserci senza titoli di Stato: il MOT e' chiuso
    if nuovi and sum(i in nuovi for i in italiani) < MINIMO * len(italiani):
        raise Errore(f"{giorno}: scambi solo per {sum(i in nuovi for i in italiani)} titoli italiani su {len(italiani)}")
    giorni = (stato["giorni"] + [giorno])[-FINESTRA:] if nuovi else stato["giorni"]
    limite = (dt.date.fromisoformat(giorno) - dt.timedelta(VECCHIO)).isoformat()
    out = {}
    for i, x in titoli.items():
        l = [r for r in stato["titoli"].get(i, []) if r[0] >= limite] + ([nuovi[i]] if i in nuovi else [])
        # bastano i giorni della finestra e, se sono meno di due, gli ultimi due con scambi
        l = l[-max(2, sum(r[0] in giorni for r in l)):]
        if l and x["m"] > giorno:
            out[i] = l
    return {"letto": giorno, "giorni": giorni, "titoli": out}


def prezzo(l, giorni):
    """[prezzo, quando, scambi nella finestra, minimo, massimo] di un titolo"""
    r = l[-1]
    # un salto oltre il 5% vale solo se il giorno di Borsa dopo lo conferma
    if len(l) > 1 and abs(r[4] / l[-2][4] - 1) > SALTO:
        r = l[-2]
    f = [x for x in l if x[0] in giorni and x[0] <= r[0]] or [r]
    return [r[4], f"{r[0]}T{r[5]}Z", sum(x[1] for x in f), min(x[2] for x in f), max(x[3] for x in f)]


def catalogo():
    s = (QUI / "dati.js").read_text("utf8")
    return {x["i"]: x for x in json.loads(s[s.index("["): s.rindex("]") + 1])}


def scrivi(s):
    riga = lambda d: "{\n" + ",\n".join(f'"{i}":{json.dumps(d[i], separators=(",", ":"))}' for i in sorted(d)) + "\n}"
    (QUI / "storico.json").write_text(f'{{"letto":"{s["letto"]}","giorni":{json.dumps(s["giorni"])},"titoli":{riga(s["titoli"])}}}\n', "utf8", newline="\n")
    p = {i: prezzo(l, s["giorni"]) for i, l in s["titoli"].items()}
    (QUI / "prezzi.js").write_text(
        "// Generato da scripts/aggiorna.py. Market data by Sparcero. [ultimo prezzo, quando, scambi negli ultimi 5 giorni di Borsa, minimo, massimo]\n"
        f'const PREZZI={{"giorno":"{s["giorni"][-1]}","p":{riga(p)}}};\n', "utf8", newline="\n")
    return len(p)


def main():
    f, titoli = QUI / "storico.json", catalogo()
    s = json.loads(f.read_text("utf8")) if f.exists() else {"letto": "", "giorni": [], "titoli": {}}
    for giorno, leggi in archivi(s["letto"], *sys.argv[1:2]):
        s = aggiorna(s, giorno, scambi(leggi(), titoli), titoli)
        print(giorno, scrivi(s) if s["giorni"] else 0, "prezzi")
    ferma = (dt.datetime.now(dt.timezone.utc).date() - dt.date.fromisoformat(s["letto"] or "2000-01-01")).days
    if ferma > FERMA:
        raise Errore(f"Nessun archivio nuovo da {ferma} giorni")


if __name__ == "__main__":
    try:
        main()
    except Errore as e:
        sys.exit(f"{e}. I prezzi salvati prima restano validi")
