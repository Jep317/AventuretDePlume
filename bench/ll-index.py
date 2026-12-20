"""Index des enregistrements Lingua Libre en français (Wikimedia Commons), par locuteur.

Écrit bench/corpus/ll-index.json : {mot: {locuteur: adresse du fichier}}. Les fichiers s'appellent
« LL-Q150 (fra)-<locuteur>-<mot>.wav » ; on les énumère locuteur par locuteur (API allimages).
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "corpus", "ll-index.json")
UA = {"User-Agent": "reading-game-test-bench/1.0 (script de test, peu de requêtes)"}
SPEAKERS = [
    "Poslovitch", "WikiLucas00", "DSwissK", "Aemines1", "Aemines2", "Aemines3", "Aemines4", "Aemines5", "Aemines6",
    "X-Javier", "Lepticed7", "GrandCelinien", "GAllegre", "Guilhelma", "LoquaxFR", "Ltrlg", "Benoît Prieur", "Sartus85",
    "Pamputt", "Fhala.K", "Justforoc", "Jules78120", "Jérémy-Günther-Heinz Jähnick", "VictorDtmtc", "DenisdeShawi",
    "Roptat", "0x010C", "Lyokoï", "Touam", "Opsylac", "Mecanautes", "Kaderousse", "Webfil", "Darkdadaah", "Penegal",
]


def get(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for attempt in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except Exception as e:  # réseau : on réessaie doucement
            time.sleep(2 + 3 * attempt)
            err = e
    raise err


def main():
    index = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {"speakers": {}, "words": {}}
    for sp in SPEAKERS:
        if sp in index["speakers"]:
            continue
        prefix = f"LL-Q150 (fra)-{sp}-"
        n = 0
        cont = {}
        while True:
            d = get({"action": "query", "list": "allimages", "aiprefix": prefix, "ailimit": "500", "aiprop": "url", "format": "json", **cont})
            for im in d["query"]["allimages"]:
                name = im["name"].replace("_", " ")
                if not name.endswith(".wav"):
                    continue
                word = name[len(prefix):-4]
                index["words"].setdefault(word, {})[sp] = im["url"]
                n += 1
            if "continue" not in d:
                break
            cont = d["continue"]
            time.sleep(0.2)
        index["speakers"][sp] = n
        print(sp, n, file=sys.stderr, flush=True)
        json.dump(index, open(OUT, "w", encoding="utf-8"), ensure_ascii=False)


main()
