"""Scrive cedole.js: data di emissione e fonte ufficiale delle date delle cedole, titolo per titolo. Si lancia a mano.

python scripts/cedole.py CARTELLA   dove CARTELLA contiene i file scaricati:
  ea.csv     BCE, attivita' idonee (MID): data di emissione     https://www.ecb.europa.eu/paym/coll/assets/html/list-MID.en.html
  dmo.xml    Debt Management Office, rapporto D1A: emissione e date cedola dei Gilt    https://www.dmo.gov.uk/data/XmlDataReport?reportCode=D1A
  bb_*.pdf   Bundesbank, titoli federali in circolazione: date cedola
  mef/*.pdf  MEF, comunicati ("Data Pagamento Cedola") e risultati d'asta ("Scadenza cedole successive")
Serve pdftotext. Un titolo ha la fonte solo se le date ufficiali coincidono con quelle che calcola rendimento.js: se no si ferma.
"""
import collections, json, pathlib, re, subprocess, sys

QUI = pathlib.Path(__file__).resolve().parent.parent
FREQ = {"IT": 2, "GB": 2}  # le altre: una l'anno. Come in rendimento.js
MESI = "gen feb mar apr mag giu lug ago set ott nov dic".split()
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
# BTP Valore, Futura, Piu' e Italia: date e frequenza scritte a mano dai comunicati del MEF, in src/data di ciaobond-prod
RETAIL = ("BTP Valore", "BTP Futura", "BTP Pi", "BTP Italia")


def testo(f):
    return subprocess.run(["pdftotext", "-layout", str(f), "-"], capture_output=True, check=True).stdout.decode("latin-1")


def attese(x):
    """Giorni (MM-GG) delle cedole contando dalla scadenza"""
    f, (m, g) = x.get("f") or FREQ.get(x["c"], 1), map(int, x["m"][5:].split("-"))
    return {((m - 1 - 12 // f * k) % 12 + 1, g) for k in range(f)}


def mef(cartella):
    date = collections.defaultdict(set)
    for f in sorted(cartella.glob("*.pdf")):
        t = testo(f)
        righe, isin = t.splitlines(), set(re.findall(r"IT\d{10}", t))
        for i, r in enumerate(righe):
            ids = re.findall(r"IT\d{10}|da attribuire", r)  # un titolo nuovo occupa la sua colonna
            for s in righe[i:i + 30] if ids and "ISIN" in r else []:
                if re.search(r"Pagamento\s+Cedola", s, re.I):
                    d = re.findall(r"(\d\d)/(\d\d)/\d{4}", s)
                    for a, (g, m) in zip(ids, d) if len(d) == len(ids) else []:
                        date[a].add((int(m), int(g)))
                    break
        # la nota sulle cedole successive non dice l'ISIN: vale solo se il documento parla di un titolo solo
        if len(isin) == 1 and "da attribuire" not in t and (m := re.search(r"cedole\s+successive:?\s*([^\n]+)", t, re.I)):
            date[isin.pop()] |= {(MESI.index(n.lower()) + 1, int(g)) for g, n in re.findall(r"(\d+)\S*\s+([a-z]{3})", m[1], re.I)}
    return date


def main():
    d = pathlib.Path(sys.argv[1])
    js = (QUI / "dati.js").read_text("utf8")
    titoli = {x["i"]: x for x in json.loads(js[js.index("["):js.rindex("]") + 1])}
    emesso, fonte, date = {}, {}, {}
    for r in (d / "ea.csv").read_text("utf-16" if (d / "ea.csv").read_bytes()[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf8", errors="replace").splitlines()[1:]:
        c = r.split("\t")
        if c[0] in titoli and (m := re.match(r"(\d\d)/(\d\d)/(\d{4})", c[6])):
            emesso[c[0]] = f"{m[3]}-{m[2]}-{m[1]}"
    for r in re.findall(r"<View_GILTS_IN_ISSUE[^>]*>", (d / "dmo.xml").read_text("utf8")):
        a = dict(re.findall(r'(\w+)="([^"]*)"', r))
        if a["ISIN_CODE"] in titoli:
            g, mesi = a["DIVIDEND_DATES"].split()
            date[a["ISIN_CODE"]], fonte[a["ISIN_CODE"]] = {(MONTHS.index(m) + 1, int(g)) for m in mesi.split("/")}, "DMO"
            emesso[a["ISIN_CODE"]] = a["FIRST_ISSUE_DATE"][:10]
    for f in d.glob("bb_*.pdf"):
        for i, g, m in re.findall(r"(DE\w{10})[^\n]*?(\d\d)\.(\d\d)\. ann", testo(f)):
            if i in titoli:
                date[i], fonte[i] = {(int(m), int(g))}, "Bundesbank"
    for i, l in mef(d / "mef").items():
        if i in titoli:
            date[i], fonte[i] = l, "MEF"
    diverse = []
    for i, l in date.items():
        x = titoli[i]
        # fine mese: il 30 o 31 di un mese vale il 28 febbraio
        if not all(any(m == n and (g == h or min(g, h) >= 28) for n, h in attese(x)) for m, g in l):
            diverse.append((i, x["m"], sorted(l)))
    for i, x in titoli.items():
        if x["n"].startswith(RETAIL) and i not in fonte:
            fonte[i] = "MEF"
    senza = {i for i, x in titoli.items() if x["k"] == "zero"}
    if diverse:
        sys.exit(f"Date ufficiali diverse da quelle calcolate: {diverse}")
    strane = [(i, e) for i, e in emesso.items() if e >= titoli[i]["m"]]
    if strane:
        sys.exit(f"Emissione dopo la scadenza: {strane}")
    righe = [f'"{i}":{json.dumps([emesso.get(i), None if i in senza else fonte.get(i)], separators=(",", ":"))}' for i in titoli if i in emesso or i in fonte]
    (QUI / "cedole.js").write_text("// Generato da scripts/cedole.py: [data di emissione, chi pubblica le date delle cedole]. Senza fonte la pagina non mostra date\nconst CEDOLE={\n" + ",\n".join(righe) + "\n};\n", "utf8", newline="\n")
    tot = collections.Counter(x["c"] for i, x in titoli.items() if i not in senza)
    print("emissione", len(emesso), "su", len(titoli), "| date ufficiali", {c: f"{sum(1 for i in fonte if titoli[i]['c'] == c and i not in senza)}/{n}" for c, n in tot.items()})


main()
