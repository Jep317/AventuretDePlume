"""Fabrique des lectures de synthèse pour le banc d'essai du micro (bonnes lectures et erreurs faites exprès).

Voix MBROLA françaises (diphones de vraies voix, paquets Ubuntu mbrola-fr1 … fr7) : on donne
la suite exacte des sons, donc on fabrique n'importe quelle erreur (« grou », « abrio », « brabo »…).
Les sons attendus viennent de src/data/pronunciada-targets.json (les mêmes que le jeu).

    apt-get install mbrola mbrola-fr1 mbrola-fr2 mbrola-fr3 mbrola-fr4 mbrola-fr5 mbrola-fr6 mbrola-fr7 sox
    python3 bench/synth.py            # écrit bench/corpus/synth/*.wav et bench/corpus/synth.json

Ces voix ne remplacent pas de vraies voix : elles servent à balayer beaucoup d'erreurs. Les
refus à tort se mesurent d'abord sur les vraies voix (bench/fetch-lingualibre.py).
"""
import hashlib
import json
import os
import random
import subprocess
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "bench", "corpus", "synth")
TARGETS = json.load(open(os.path.join(ROOT, "src", "data", "pronunciada-targets.json"), encoding="utf-8"))["targets"]

SAMPA = {
    "ʁ": "R", "a": "a", "t": "t", "l": "l", "ɑ̃": "a~", "i": "i", "p": "p", "d": "d", "o": "o", "e": "e",
    "b": "b", "ɛ": "E", "m": "m", "u": "u", "v": "v", "ə": "@", "k": "k", "n": "n", "ɔ̃": "o~", "f": "f",
    "s": "s", "g": "g", "ʃ": "S", "w": "w", "ɔ": "O", "y": "y", "ɛ̃": "e~", "ʒ": "Z", "z": "z", "œ": "9",
    "ø": "2", "ɥ": "H", "j": "j", "ɑ": "a", "œ̃": "9~",
}
VOWELS = {"a", "e", "i", "o", "u", "y", "ɛ", "ɔ", "ə", "ø", "œ", "ɑ", "ɑ̃", "ɛ̃", "ɔ̃", "œ̃"}
NASAL = {"ɑ̃", "ɛ̃", "ɔ̃", "œ̃"}

# Voix : hauteur de base (Hz). « enfant » : hauteur montée et timbre plus aigu (lecture accélérée de 12 %
# après une synthèse ralentie d'autant : les formants montent, la durée reste la même).
VOICES = {"fr1": 115, "fr2": 205, "fr3": 110, "fr4": 200, "fr5": 120, "fr6": 115, "fr7": 120}
VARIANTS = {
    "adulte": dict(pitch=1.0, formant=1.0, tempo=1.0),
    "lent": dict(pitch=1.0, formant=1.0, tempo=1.45),
    "enfant": dict(pitch=1.35, formant=1.14, tempo=1.25),
}

DUR = {"stop_v": 70, "stop_u": 85, "fric_u": 105, "fric_v": 80, "nasal": 70, "l": 60, "R": 65, "glide": 55}
KIND = {
    "p": "stop_u", "t": "stop_u", "k": "stop_u", "b": "stop_v", "d": "stop_v", "g": "stop_v",
    "f": "fric_u", "s": "fric_u", "ʃ": "fric_u", "v": "fric_v", "z": "fric_v", "ʒ": "fric_v",
    "m": "nasal", "n": "nasal", "l": "l", "ʁ": "R", "j": "glide", "w": "glide", "ɥ": "glide",
}


def dur(ipa, final):
    if ipa in VOWELS:
        d = 60 if ipa == "ə" else 130 if ipa in NASAL else 100
        return int(d * (1.7 if final else 1.0))
    return DUR[KIND[ipa]]


def plain(w):
    w = w.lower()
    w = w.split("’")[-1].split("'")[-1]
    return "".join(c for c in unicodedata.normalize("NFD", w) if unicodedata.category(c) != "Mn")


def phones_of(word):
    return [p["ipa"] for s in word["syllables"] for p in s["phones"]]


def alts_of(word):
    """Pour chaque son, les variantes que le dictionnaire accepte déjà (« '' » = son facultatif)."""
    return [{a[0] for a in p.get("alts", [])} for s in word["syllables"] for p in s["phones"]]


# ─── Erreurs faites exprès ──────────────────────────────────────────
SILENT = {"s": "s", "x": "s", "z": "z", "t": "t", "d": "d", "p": "p", "g": "g"}
# Consonnes confondues par un lecteur débutant (sourde/sonore, lettres miroir b/d, sons proches).
CONS = {
    "p": ["b", "t"], "b": ["p", "d", "v", "m"], "t": ["d", "p"], "d": ["t", "b"], "k": ["g", "t"], "g": ["k", "ʒ"],
    "f": ["v", "s"], "v": ["f", "b"], "s": ["z", "ʃ"], "z": ["s", "ʒ"], "ʃ": ["ʒ", "s"], "ʒ": ["ʃ", "z", "g"],
    "m": ["n", "b"], "n": ["m", "l"], "l": ["ʁ", "n"], "ʁ": ["l"],
}
# Voyelles confondues ou mal décodées (ou/o/u, é/e, nasales lues « voyelle + n », an/on/in mélangés).
VOW = {
    "u": [["o"], ["y"]], "o": [["u"], ["ɔ̃"]], "ɔ": [["u"]], "y": [["u"], ["i"]], "i": [["y"], ["e"]],
    "e": [["ə"], ["i"]], "ɛ": [["a"], ["i"]], "a": [["ɑ̃"], ["o"]], "ə": [["e"]],
    "ɑ̃": [["a", "n"], ["ɔ̃"], ["a"]], "ɛ̃": [["i", "n"], ["ɑ̃"], ["ɛ", "n"]], "ɔ̃": [["o", "n"], ["ɑ̃"], ["o"]],
    "ø": [["u"], ["e"]], "œ": [["u"], ["ɛ"]],
}


def errors_of(text, ph, alts=None):
    """Liste (classe, étiquette, sons) des erreurs à un son près pour un mot."""
    out = []
    name = plain(text)
    last = name[-1:]
    extra = SILENT.get(last)
    if extra and ph and ph[-1] != extra:
        out.append(("muette", f"{name}+{extra}", ph + [extra]))
    if not extra and name.endswith("er") and ph and ph[-1] == "e":
        out.append(("er", f"{name}→ère", ph[:-1] + ["ɛ", "ʁ"]))
    for i, p in enumerate(ph):
        ok_alts = alts[i] if alts else set()
        for to in CONS.get(p, []):
            if to not in ok_alts:
                out.append(("consonne", f"{p}→{to}@{i}", ph[:i] + [to] + ph[i + 1:]))
        for to in VOW.get(p, []):
            if "".join(to) not in ok_alts:
                out.append(("voyelle", f"{p}→{''.join(to)}@{i}", ph[:i] + to + ph[i + 1:]))
        # « oi » lu o-i, « ou » lu o-u (lettre par lettre)
        if p == "w" and i + 1 < len(ph) and ph[i + 1] == "a":
            out.append(("voyelle", f"wa→oi@{i}", ph[:i] + ["o", "i"] + ph[i + 2:]))
        if "" not in ok_alts and len(ph) >= 3 and (p not in VOWELS or sum(x in VOWELS for x in ph) > 1):
            rest = ph[:i] + ph[i + 1:]
            if any(x in VOWELS for x in rest):
                out.append(("oubli", f"-{p}@{i}", rest))
    # Les sons que le dictionnaire accepte déjà ne sont pas des erreurs.
    seen = set()
    res = []
    for c, l, s in out:
        k = " ".join(s)
        if k in seen or s == ph:
            continue
        seen.add(k)
        res.append((c, l, s))
    return res


# Cas remontés par Jérémie : toujours fabriqués, sur toutes les voix.
JEREMIE = {
    "trois": [("muette", "troisse", "t ʁ w a s")],
    "gros": [("muette", "grosse", "g ʁ o s"), ("voyelle", "grou", "g ʁ u")],
    "loup": [("muette", "loupe", "l u p"), ("voyelle", "lo", "l o"), ("voyelle", "lu", "l y")],
    "ogre": [("voyelle", "ougre", "u g ʁ")],
    "abricot": [("oubli", "abrio", "a b ʁ i o")],
    "jardin": [("voyelle", "jardine", "ʒ a ʁ d i n")],
    "cadeau": [("consonne", "gadeau", "g a d o")],
    "mouche": [("consonne", "bouche", "b u ʃ")],
    "mousse": [("consonne", "bousse", "b u s")],
    "boisson": [("consonne", "boison", "b w a z ɔ̃")],
    "bravo": [("consonne", "brabo", "b ʁ a b o")],
    "premier": [("er", "première", "p ʁ ə m j ɛ ʁ")],
    "gronder": [("er", "grondère", "g ʁ ɔ̃ d ɛ ʁ")],
}


# ─── Synthèse ───────────────────────────────────────────────────────
def pho(words, base, style):
    """Texte .pho : `words` = liste de (sons, pause_après_ms)."""
    lines = ["_ 180"]
    total = sum(len(w) for w, _ in words)
    k = 0
    for wi, (ph, pause) in enumerate(words):
        vowels = [i for i, p in enumerate(ph) if p in VOWELS]
        for i, p in enumerate(ph):
            final = bool(vowels) and i == vowels[-1] and (style == "mots" or wi == len(words) - 1 or pause > 0)
            d = dur(p, final)
            pos = k / max(1, total - 1)
            # Descente régulière de la voix, chute sur la dernière voyelle.
            f0 = base * (1.1 - 0.22 * pos) if style != "mots" else base * (1.08 - 0.2 * (i / max(1, len(ph) - 1)))
            if p in VOWELS:
                end = f0 * (0.86 if final else 0.98)
                lines.append(f"{SAMPA[p]} {d} 10 {f0:.0f} 90 {end:.0f}")
            else:
                lines.append(f"{SAMPA[p]} {d}")
            k += 1
        if pause:
            lines.append(f"_ {pause}")
    lines.append("_ 180")
    return "\n".join(lines) + "\n"


def render(job):
    path, text, voice, variant = job
    if os.path.exists(path):
        return True
    v = VARIANTS[variant]
    tmp = path + ".tmp.wav"
    r = subprocess.run(
        ["mbrola", "-e", "-f", str(v["pitch"] / v["formant"]), "-t", str(v["tempo"] * v["formant"]),
         f"/usr/share/mbrola/{voice}/{voice}", "-", tmp],
        input=text.encode(), capture_output=True,
    )
    if r.returncode != 0 or not os.path.exists(tmp):
        return False
    fx = ["speed", str(v["formant"])] if v["formant"] != 1 else []
    r2 = subprocess.run(["sox", tmp, "-r", "16000", "-c", "1", "-b", "16", path, *fx, "rate", "16000", "norm", "-6"], capture_output=True)
    os.remove(tmp)
    return r2.returncode == 0


def main():
    os.makedirs(OUT, exist_ok=True)
    rnd = random.Random(317)
    jobs = []
    manifest = []
    voices = list(VOICES)

    def add(kind, item, words, style, voice, variant, meta):
        said = " | ".join(" ".join(w) for w, _ in words)
        h = hashlib.sha1(f"{said}|{style}|{voice}|{variant}|{[p for _, p in words]}".encode()).hexdigest()[:12]
        path = os.path.join(OUT, f"{h}.wav")
        jobs.append((path, pho(words, VOICES[voice], style), voice, variant))
        manifest.append({"id": h, "wav": f"synth/{h}.wav", "kind": kind, "item": item, "said": said, "style": style,
                         "voice": voice, "variant": variant, "source": "mbrola", **meta})

    singles = [k for k, t in TARGETS.items() if len(t["words"]) == 1]
    sentences = [k for k, t in TARGETS.items() if len(t["words"]) > 1]

    for word in singles:
        ph = phones_of(TARGETS[word]["words"][0])
        # Bonnes lectures : toutes les voix en adulte, 3 en lent, 3 en enfant.
        for vo in voices:
            add("word", word, [(ph, 0)], "mots", vo, "adulte", {"ok": True, "cls": "ok"})
        for variant in ("lent", "enfant"):
            for vo in rnd.sample(voices, 3):
                add("word", word, [(ph, 0)], "mots", vo, variant, {"ok": True, "cls": "ok"})
        # Erreurs à un son près : 2 voix au hasard (adulte ou enfant).
        for cls, label, bad in errors_of(word, ph, alts_of(TARGETS[word]["words"][0])):
            for vo in rnd.sample(voices, 2):
                add("word", word, [(bad, 0)], "mots", vo, rnd.choice(["adulte", "adulte", "enfant"]),
                    {"ok": False, "cls": cls, "label": label})
        # Cas de Jérémie : toutes les voix, adulte et enfant.
        for cls, label, bad in JEREMIE.get(word, []):
            for vo in voices:
                for variant in ("adulte", "enfant"):
                    add("word", word, [(bad.split(), 0)], "mots", vo, variant,
                        {"ok": False, "cls": cls, "label": label, "jeremie": True})

    for s in sentences:
        ws = TARGETS[s]["words"]
        phs = [phones_of(w) for w in ws]
        texts = [w["text"] for w in ws]
        pauses = []
        at = 0
        for w in ws:
            a, b = w["char_span"]
            nxt = s[b:b + 2]
            pauses.append(280 if "," in nxt else 0)
        base_meta = {"texts": texts}

        def said(mod=None, style="phrase", gap=0):
            out = []
            for i, ph in enumerate(phs):
                p = mod[i] if mod and i in mod else ph
                out.append((p, max(pauses[i], gap) if i < len(phs) - 1 else 0))
            return out

        # Bonne lecture fluide : toutes les voix ; lente et « enfant » : 3 voix chacune.
        for vo in voices:
            add("sentence", s, said(), "phrase", vo, "adulte", {**base_meta, "ok": True, "cls": "ok", "bad": []})
        for variant in ("lent", "enfant"):
            for vo in rnd.sample(voices, 3):
                add("sentence", s, said(), "phrase", vo, variant, {**base_meta, "ok": True, "cls": "ok", "bad": []})
        # Lecture hachée (petites pauses entre les mots, liaisons du dictionnaire gardées) : 3 voix.
        for vo in rnd.sample(voices, 3):
            add("sentence", s, said(gap=220), "hachee", vo, rnd.choice(["adulte", "enfant"]),
                {**base_meta, "ok": True, "cls": "ok", "bad": []})
        # Une erreur sur un mot (les autres bien lus) : chaque mot de 3 lettres ou plus, 3 erreurs au hasard, 1 voix.
        for i, w in enumerate(ws):
            name = plain(w["text"])
            is_name = i > 0 and w["text"].split("’")[-1][:1].isupper()
            if len(name) < 3 or is_name:
                continue
            errs = errors_of(w["text"], phs[i], alts_of(w))
            # Mot suivi d'une voyelle : la lettre muette peut être une liaison, cas à part plus bas.
            nxt_vowel = i + 1 < len(phs) and phs[i + 1][0] in VOWELS
            errs = [e for e in errs if not (e[0] == "muette" and nxt_vowel)]
            by_cls = {}
            for e in errs:
                by_cls.setdefault(e[0], []).append(e)
            picks = [rnd.choice(v) for v in by_cls.values()]
            rnd.shuffle(picks)
            for cls, label, bad in picks[:3]:
                vo = rnd.choice(voices)
                add("sentence", s, said({i: bad}), "phrase", vo, rnd.choice(["adulte", "enfant"]),
                    {**base_meta, "ok": False, "cls": cls, "label": f"{name}:{label}", "bad": [i]})

    # Cas de phrases remontés par Jérémie.
    def sent_case(s, label, mod, cls, bad, voices_=voices, gap=None):
        ws = TARGETS[s]["words"]
        phs = [phones_of(w) for w in ws]
        words = []
        for i, ph in enumerate(phs):
            p = mod.get(i, ph)
            after = s[ws[i]["char_span"][1]:ws[i]["char_span"][1] + 2]
            pause = 280 if "," in after else 0
            if gap and i in gap:
                pause = gap[i]
            words.append((p, pause if i < len(phs) - 1 else 0))
        for vo in voices_:
            for variant in ("adulte", "enfant"):
                add("sentence", s, words, "phrase", vo, variant,
                    {"texts": [w["text"] for w in ws], "ok": not bad, "cls": cls, "label": label, "bad": bad, "jeremie": True})

    soir = "Le soir, maman me lit une histoire sous les étoiles."
    zoo = "Au zoo, j’ai vu beaucoup de beaux animaux."
    gaufre = "J’ai dégusté une gaufre au sucre et trois gros bonbons."
    # « lit‿une » avec le t : liaison facultative, refusée (choix de Jérémie).
    sent_case(soir, "lit+t devant une", {4: ["l", "i", "t"]}, "liaison", [4])
    # « les‿étoiles » sans la liaison : accepté aussi (pas une faute de lecture au CE1).
    sent_case(soir, "les sans liaison", {8: ["l", "e"]}, "ok", [])
    # « beaux‿animaux » avec la liaison : accepté.
    sent_case(zoo, "beaux‿animaux avec z", {6: ["b", "o", "z"]}, "ok", [])
    # « beaux » avec le z puis une pause : refusé (la liaison ne vaut que si le mot suivant suit).
    sent_case(zoo, "beaux+z puis pause", {6: ["b", "o", "z"]}, "liaison", [6], gap={6: 600})
    # « trois gros bonbons » avec les s prononcés.
    sent_case(gaufre, "troisse", {7: ["t", "ʁ", "w", "a", "s"]}, "muette", [7])
    sent_case(gaufre, "grosse", {8: ["g", "ʁ", "o", "s"]}, "muette", [8])
    sent_case(gaufre, "bonbonsse", {9: ["b", "ɔ̃", "b", "ɔ̃", "s"]}, "muette", [9])
    sent_case(gaufre, "troisse grosse", {7: ["t", "ʁ", "w", "a", "s"], 8: ["g", "ʁ", "o", "s"]}, "muette", [7, 8])

    # Petits mots relus seuls au milieu d'une phrase (« une », « les », « sous ») : cibles = morceaux de phrase.
    for vo in voices:
        for variant in ("adulte", "enfant"):
            for idx in (5, 7, 8, 4, 3):
                ph = phones_of(TARGETS[soir]["words"][idx])
                if idx == 8:
                    ph = ["l", "e"]  # « les » seul : sans le z de liaison
                add("reread", soir, [(ph, 0)], "mots", vo, variant,
                    {"texts": [w["text"] for w in TARGETS[soir]["words"]], "ok": True, "cls": "ok", "from": idx, "to": idx + 1, "bad": []})
            # « les » seul avec le z : refusé.
            add("reread", soir, [(["l", "e", "z"], 0)], "mots", vo, variant,
                {"texts": [w["text"] for w in TARGETS[soir]["words"]], "ok": False, "cls": "liaison", "label": "les+z seul",
                 "from": 8, "to": 9, "bad": [8], "jeremie": True})

    uniq = {}
    for m, j in zip(manifest, jobs):
        uniq[m["id"]] = (m, j)
    manifest = [m for m, _ in uniq.values()]
    jobs = [j for _, j in uniq.values()]
    with ThreadPoolExecutor(8) as ex:
        oks = list(ex.map(render, jobs))
    kept = [m for m, ok in zip(manifest, oks) if ok]
    json.dump(kept, open(os.path.join(ROOT, "bench", "corpus", "synth.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"{len(kept)} enregistrements ({len(manifest) - len(kept)} ratés)", file=sys.stderr)
    from collections import Counter
    print(Counter((m["kind"], m["cls"]) for m in kept), file=sys.stderr)


if __name__ == "__main__":
    main()
