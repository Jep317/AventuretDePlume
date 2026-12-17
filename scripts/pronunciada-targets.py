"""Prononciation attendue de chaque mot à lire, pour le moteur Pronunciada (expérimental).

Le paquet navigateur de Pronunciada ne transforme pas le texte en sons : la documentation
demande de le faire à l'avance avec le paquet Python officiel (`pronunciada.core.phones_for`,
version 1.3.2 ou plus). À relancer après tout ajout de mot dans src/data/lectures.ts :

    pip install "pronunciada>=1.3.2"
    node --experimental-strip-types scripts/list-reading-words.mts | python scripts/pronunciada-targets.py
"""
import json
import sys

import pronunciada
from pronunciada.core import phones_for

words = [w.strip() for w in sys.stdin if w.strip()]
out = {"generator": f"pronunciada {pronunciada.__version__}", "lang": "fr", "targets": {}}
for w in words:
    out["targets"][w] = phones_for(w, "fr")
with open("src/data/pronunciada-targets.json", "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
bad = [w for w, t in out["targets"].items() if any(x.get("oov") or x.get("uncertain") for x in t["words"]) or t.get("warnings")]
print(f"{len(words)} mots ; douteux : {bad}", file=sys.stderr)
