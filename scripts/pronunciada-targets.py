"""Prononciation attendue de chaque mot et phrase à lire, pour le moteur Pronunciada (expérimental).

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

# Erreurs du dictionnaire français de Pronunciada (vérifiées à l'oreille) : mot -> sons corrects.
# « est » y est lu /ɛst/ (le point cardinal) et « un » /yn/ : on remet /ɛ/ et /ɛ̃/.
# Mais le modèle a appris avec ce dictionnaire : sur de vraies voix (Common Voice), il entend
# « un » comme /yn/ presque à chaque fois (note 1 % avec /ɛ̃/ seul). /yn/ reste donc accepté pour
# « un » (le modèle ne sépare pas « un » de « une »). Pour « est », /ɛ/ marche bien ; le t muet
# n'y est pas jugé (sentence.ts), le modèle l'« entend » même quand il n'est pas dit.
FIX = {"est": [["ɛ", []]], "un": [["ɛ̃", [["yn", 0.0]]]]}


def fix(target):
    for w in target["words"]:
        ipa = FIX.get(w["text"].lower())
        if ipa:
            w["syllables"] = [{**w["syllables"][0], "phones": [
                {"ipa": x, "nucleus": i == 0, "alts": alts, "tense": None, "length": None} for i, (x, alts) in enumerate(ipa)]}]
    return target


words = [w.strip() for w in sys.stdin if w.strip()]
out = {"generator": f"pronunciada {pronunciada.__version__}", "lang": "fr", "targets": {}}
for w in words:
    out["targets"][w] = fix(phones_for(w, "fr"))
with open("src/data/pronunciada-targets.json", "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
bad = [w for w, t in out["targets"].items() if any(x.get("oov") or x.get("uncertain") for x in t["words"]) or t.get("warnings")]
print(f"{len(words)} mots ; douteux : {bad}", file=sys.stderr)

# À relire après un ajout de phrase : un son faux ici ferait refuser une bonne lecture.
for w, t in out["targets"].items():
    if " " in w:
        print(" ".join(x["text"] + "/" + "".join(p["ipa"] for s in x["syllables"] for p in s["phones"]) for x in t["words"]), file=sys.stderr)
