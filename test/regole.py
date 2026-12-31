"""Prove delle regole di scripts/aggiorna.py. Le lancia test/base.test.mjs."""
import datetime as dt, io, json, pathlib, sys, tarfile, unittest

sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "scripts"))
import aggiorna as u

T = {f"IT000000000{i}": {"c": "IT", "m": "2030-01-01"} for i in range(5)} | {"GB0000000001": {"c": "GB", "m": "2030-01-01"}}
A, vuoto = "IT0000000000", {"letto": "", "giorni": [], "titoli": {}}
sec = lambda g, ora="16:00": dt.datetime.fromisoformat(f"{g}T{ora}:00+00:00").timestamp()
tutti = lambda g, p: {i: [(sec(g), p)] for i in T if i[:2] == "IT"}
P = lambda s, i=A: u.prezzo(s["titoli"][i], s["giorni"])


class Regole(unittest.TestCase):
    def test_ultimo_scambio_credibile(self):
        g = "2026-12-28"
        l = [(sec(g, "10:03"), 100.3), (sec(g, "10:01"), 100.1), (sec(g, "10:09"), 97), (sec(g, "10:08"), 0)]
        self.assertEqual(u.riassunto(g, l), [g, 2, 100.1, 100.3, 100.3, "10:03"])
        self.assertIsNone(u.riassunto(g, []))
        with self.assertRaises(u.Errore):
            u.riassunto("2026-12-29", l)

    def test_con_molti_scambi_gli_estremi_non_contano(self):
        g = "2026-12-28"
        l = [(sec(g) + i, 100) for i in range(18)] + [(sec(g) - 1, 99), (sec(g) - 2, 101)]
        self.assertEqual(u.riassunto(g, l)[1:5], [20, 100, 100, 100])

    def test_finestra_di_cinque_giorni_e_prezzo_che_resta(self):
        s = vuoto
        for k, g in enumerate(["21", "22", "23", "28", "29", "30"]):
            x = tutti("2026-12-" + g, 100 + k / 10)
            if g != "21":
                del x["IT0000000001"]
            s = u.aggiorna(s, "2026-12-" + g, x, T)
        self.assertEqual(P(s), [100.5, "2026-12-30T16:00Z", 5, 100.1, 100.5])
        self.assertEqual(P(s, "IT0000000001"), [100, "2026-12-21T16:00Z", 1, 100, 100])

    def test_salto_aspetta_la_conferma(self):
        s = u.aggiorna(vuoto, "2026-12-22", tutti("2026-12-22", 100), T)
        s = u.aggiorna(s, "2026-12-23", tutti("2026-12-23", 100) | {A: [(sec("2026-12-23"), 106)]}, T)
        self.assertEqual(P(s)[:2], [100, "2026-12-22T16:00Z"])
        s = u.aggiorna(s, "2026-12-28", tutti("2026-12-28", 100) | {A: [(sec("2026-12-28"), 106.5)]}, T)
        self.assertEqual(P(s)[0], 106.5)

    def test_giorno_incompleto_rifiutato_giorno_chiuso_accettato(self):
        s = u.aggiorna(vuoto, "2026-12-23", tutti("2026-12-23", 100), T)
        with self.assertRaises(u.Errore):
            u.aggiorna(s, "2026-12-28", {A: [(sec("2026-12-28"), 100)]}, T)
        c = u.aggiorna(s, "2026-12-24", {}, T)
        self.assertEqual((c["letto"], c["giorni"], c["titoli"]), ("2026-12-24", ["2026-12-23"], s["titoli"]))

    def test_scaduti_e_prezzi_di_un_mese_fa_tolti(self):
        s = u.aggiorna(vuoto, "2026-12-01", tutti("2026-12-01", 100), T)
        x = tutti("2027-01-04", 100)
        del x[A]
        self.assertNotIn(A, u.aggiorna(s, "2027-01-04", x, T)["titoli"])
        self.assertNotIn(A, u.aggiorna(s, "2026-12-02", tutti("2026-12-02", 100), T | {A: {"c": "IT", "m": "2026-12-02"}})["titoli"])

    def test_lettura_ogni_titolo_sul_suo_mercato(self):
        base = {"venue": "MOTX", "currency": "", "isin": A, "tradingDateTime": 1, "price": 100}
        gb = {**base, "isin": "GB0000000001"}
        righe = [base, {**base, "price": "101", "tradingDateTime": "2"}, {**base, "venue": "ETLX"}, {**base, "currency": "USD"}, {**base, "offBook": True}, {**base, "isin": "IT0099999999"}, gb, {**gb, "venue": "ETLX", "price": 90}]
        b = io.BytesIO()
        with tarfile.open(fileobj=b, mode="w:gz") as t:
            d = "\n".join(map(json.dumps, righe)).encode()
            m = tarfile.TarInfo("XMIL/2026-12-28/10-00.jsonl")
            m.size = len(d)
            t.addfile(m, io.BytesIO(d))
        self.assertEqual(u.scambi(b.getvalue(), T), {A: [(1, 100), (2, 101)], "GB0000000001": [(1, 90)]})


if __name__ == "__main__":
    unittest.main()
