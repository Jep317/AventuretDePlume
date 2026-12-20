"""Liste des cas « vraies voix » (Lingua Libre) à partir de ce qui est déjà téléchargé.

Bonne lecture : une personne dit le mot du jeu. Erreur : une personne dit un autre mot, à un son près
(« loupe », « lot ») alors que le jeu attend le mot (« loup ») ; toutes les paires de mots téléchargés
à un son d'écart servent. « autre » : un mot sans rapport. Peut être relancé pendant le téléchargement.

  python bench/ll-prep.py
"""
import hashlib, json, os, random, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)
import lib_lex as L

state = json.load(open(os.path.join(ROOT, "corpus", "ll-files.json"), encoding="utf-8"))
files = {k: v for k, v in state["files"].items() if v and os.path.exists(os.path.join(ROOT, "corpus", v))}
by_word = {}
for k, v in files.items():
    sp, w = k.split("|", 1)
    by_word.setdefault(w, []).append((sp, v))
lex = L.load_lexicon()
game = L.game_words()
phones = {w: L.norm(game[w] if w in game else lex[w]) for w in by_word if w in game or w in lex}
SILENT = {"s": "sz", "x": "sz", "z": "z", "t": "t", "d": "dt", "p": "p", "g": "g"}

def diff(a, b, word):
    """Écart entre le mot attendu a et le mot dit b : (classe, étiquette) ou None s'ils sont à plus d'un son."""
    if a == b:
        return None
    if len(a) == len(b):
        d = [i for i in range(len(a)) if a[i] != b[i]]
        if len(d) == 1:
            i = d[0]
            return ("voyelle" if a[i] in L.VOWELS else "consonne", f"{a[i]}→{b[i]}@{i}")
    if len(b) == len(a) - 1:
        for i in range(len(a)):
            if a[:i] + a[i + 1:] == b:
                return ("oubli", f"-{a[i]}@{i}")
    if len(b) == len(a) + 1:
        for i in range(len(b)):
            if b[:i] + b[i + 1:] == a:
                # Son ajouté à la fin qui est la lettre muette du mot (« loupe ») ou le r de « -er » : classe « muette ».
                last = word[-1]
                if i == len(a) and (b[i] in SILENT.get(last, "") or (word.endswith("er") and b[i] == "ʁ")):
                    return ("muette", f"+{b[i]}")
                return ("ajout", f"+{b[i]}@{i}")
    return None

cases = []
def add(item, said, sp, wav, ok, cls=None, label=None):
    cases.append({"id": hashlib.sha1(f"ll|{item}|{said}|{sp}".encode()).hexdigest()[:12], "wav": wav, "kind": "word", "item": item,
                  "said": said, "voice": sp, "variant": "adulte", "source": "ll", "ok": ok, **({"cls": cls, "label": label} if not ok else {})})
rnd = random.Random(5)
words = sorted(phones)
for g in sorted(game):
    if g not in phones and g not in by_word:
        pass
    for sp, wav in by_word.get(g, []):
        add(g, g, sp, wav, True)
    a = L.norm(game[g])
    far = []
    for w in words:
        if w == g:
            continue
        d = diff(a, phones[w], g)
        if d:
            for sp, wav in by_word[w]:
                add(g, w, sp, wav, False, d[0], f"{w} ({d[1]})")
        elif phones[w] != a and len(set(a) & set(phones[w])) <= 1:
            far.append(w)
    # Un mot sans rapport par mot du jeu.
    if far:
        w = rnd.choice(far)
        sp, wav = rnd.choice(by_word[w])
        add(g, w, sp, wav, False, "autre", w)
json.dump(cases, open(os.path.join(ROOT, "corpus", "ll.json"), "w", encoding="utf-8"), ensure_ascii=False)
from collections import Counter
print(len(cases), "cas :", dict(Counter("ok" if c["ok"] else c["cls"] for c in cases)))
