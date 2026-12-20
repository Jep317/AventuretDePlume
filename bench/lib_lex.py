"""Voisins à un son près dans le dictionnaire français de Pronunciada (pour trouver de vraies erreurs enregistrées)."""
import gzip
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOWELS = {"a", "e", "i", "o", "u", "y", "ɛ", "ɔ", "ə", "ø", "œ", "ɑ", "ɑ̃", "ɛ̃", "ɔ̃", "œ̃"}
# Sons que le modèle ne distingue pas (variantes acceptées par le dictionnaire) : comparés comme un seul.
NORM = {"ɑ": "a", "ɔ": "o", "ɛ": "e", "œ": "ø", "ʀ": "ʁ", "œ̃": "ɛ̃"}


def norm(ph):
    return tuple(NORM.get(p, p) for p in ph)


def load_lexicon():
    import pronunciada
    path = os.path.join(os.path.dirname(pronunciada.__file__), "data", "lex", "fr.tsv.gz")
    lex = {}
    for line in gzip.open(path, "rt", encoding="utf-8"):
        if line.startswith("#"):
            continue
        w, _, ph = line.rstrip("\n").partition("\t")
        if w and ph and " " not in w and "-" not in w and w not in lex:
            lex[w] = ph.split()
    return lex


def index(lex):
    idx = {}
    for w, ph in lex.items():
        idx.setdefault(norm(ph), []).append(w)
    return idx


def neighbours(ph, idx, inventory):
    """Mots du dictionnaire à un son près de `ph` : [(mot, type, étiquette)]."""
    base = norm(ph)
    out = []
    n = len(base)
    for i in range(n):
        rest = base[:i] + base[i + 1:]
        for w in idx.get(rest, []):
            out.append((w, "oubli", f"-{base[i]}@{i}"))
        for p in inventory:
            if p == base[i]:
                continue
            for w in idx.get(base[:i] + (p,) + base[i + 1:], []):
                out.append((w, "voyelle" if base[i] in VOWELS else "consonne", f"{base[i]}→{p}@{i}"))
    for i in range(n + 1):
        for p in inventory:
            for w in idx.get(base[:i] + (p,) + base[i:], []):
                out.append((w, "ajout", f"+{p}@{i}"))
    return out


def game_words():
    t = json.load(open(os.path.join(ROOT, "src", "data", "pronunciada-targets.json"), encoding="utf-8"))["targets"]
    return {k: [p["ipa"] for s in v["words"][0]["syllables"] for p in s["phones"]] for k, v in t.items() if len(v["words"]) == 1}
