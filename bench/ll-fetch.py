"""Vraies voix : mots isolés de Lingua Libre (Wikimedia Commons, licences libres) pour le banc d'essai.

- les mots du jeu, lus par plusieurs adultes (bonnes lectures) ;
- des mots voisins à un son près (« loupe », « lot », « lu » pour « loup ») : de vraies erreurs.

Rythme lent exprès (une requête par seconde) et version MP3 des fichiers (accord de Jérémie, 19/12) :
Wikimedia refuse les .wav d'origine aux adresses de serveurs. Écrit bench/corpus/ll/*.wav (16 kHz)
et bench/corpus/ll-files.json. Reprend où il s'est arrêté.

    python bench/ll-fetch.py
"""
import hashlib
import json
import os
import random
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib_lex as L  # noqa: E402

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "corpus", "ll")
STATE = os.path.join(ROOT, "corpus", "ll-files.json")
UA = {"User-Agent": "reading-game-test-bench/1.0 (automated test script; one request per second)"}
SPEAKERS = [
    "WikiLucas00", "Lepticed7", "Poslovitch", "LoquaxFR", "Lyokoï", "Pamputt", "GrandCelinien", "DSwissK", "X-Javier", "Guilhelma",
    "Sartus85", "Benoît Prieur", "Jules78120", "Ltrlg", "Touam", "Opsylac", "Penegal", "Darkdadaah", "0x010C",
    "Aemines1", "Aemines2", "Aemines3", "Aemines4", "Aemines5", "Aemines6", "GAllegre", "Fhala.K", "Justforoc",
    "Jérémy-Günther-Heinz Jähnick", "VictorDtmtc", "DenisdeShawi", "Roptat",
]
PER_GAME_WORD = 5
NEIGHBOURS_PER_WORD = 8


def http(url, tries=6):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            wait = int(e.headers.get("retry-after") or 5)
            print(f"  HTTP {e.code}, attente {wait} s : {url[-60:]}", file=sys.stderr, flush=True)
            if wait > 120:
                raise SystemExit(f"Wikimedia demande d'attendre {wait} s : arrêt, à relancer plus tard.")
            time.sleep(wait + 1 + k)
        except Exception as e:
            print(f"  {type(e).__name__} : {url[-60:]}", file=sys.stderr, flush=True)
            time.sleep(3 + 2 * k)
    return None


def title(sp, w):
    return f"File:LL-Q150 (fra)-{sp}-{w}.wav"


def discover(pairs, state):
    """Quels enregistrements (locuteur, mot) existent : API de Commons, 50 titres par requête."""
    todo = [p for p in pairs if f"{p[0]}|{p[1]}" not in state["known"]]
    for i in range(0, len(todo), 50):
        part = todo[i:i + 50]
        q = urllib.parse.urlencode({"action": "query", "titles": "|".join(title(*p) for p in part), "prop": "imageinfo", "iiprop": "url", "format": "json"})
        raw = http("https://commons.wikimedia.org/w/api.php?" + q)
        if raw is None:
            continue
        d = json.loads(raw)
        back = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
        urls = {}
        for p in d["query"]["pages"].values():
            if p.get("imageinfo"):
                urls[back.get(p["title"], p["title"])] = p["imageinfo"][0]["url"].split("?")[0]
        for sp, w in part:
            state["known"][f"{sp}|{w}"] = urls.get(title(sp, w), "")
        json.dump(state, open(STATE, "w", encoding="utf-8"), ensure_ascii=False)
        print(f"recherche {min(i + 50, len(todo))}/{len(todo)}", file=sys.stderr, flush=True)
        time.sleep(1)


def fetch(sp, w, url, state):
    key = f"{sp}|{w}"
    if key in state["files"]:
        return
    name = url.rsplit("/", 1)[1]
    mp3 = url.replace("/commons/", "/commons/transcoded/") + "/" + name + ".mp3"
    # Un MP3 pas encore préparé par Wikimedia répond 429 (« réessayez dans 10 s ») : on attend ce délai,
    # puis on passe au fichier suivant ; celui-ci sera redemandé à un passage suivant.
    try:
        with urllib.request.urlopen(urllib.request.Request(mp3, headers=UA), timeout=60) as r:
            data = r.read()
        time.sleep(1)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            state["files"][key] = ""
            time.sleep(1)
            return
        wait = int(e.headers.get("retry-after") or 10)
        if wait > 120:
            raise SystemExit(f"Wikimedia demande d'attendre {wait} s : arrêt, à relancer plus tard.")
        state.setdefault("later", {})[key] = state.get("later", {}).get(key, 0) + 1
        time.sleep(wait + 1)
        return
    except Exception:
        time.sleep(5)
        return
    h = hashlib.sha1(key.encode()).hexdigest()[:12]
    wav = os.path.join(OUT, f"{h}.wav")
    p = subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", "pipe:0", "-ar", "16000", "-ac", "1", "-sample_fmt", "s16", wav], input=data, capture_output=True)
    state["files"][key] = f"ll/{h}.wav" if p.returncode == 0 else ""


def main():
    os.makedirs(OUT, exist_ok=True)
    state = json.load(open(STATE, encoding="utf-8")) if os.path.exists(STATE) else {"known": {}, "files": {}, "neighbours": {}}
    rnd = random.Random(27)
    lex = L.load_lexicon()
    idx = L.index(lex)
    inv = sorted({p for k in idx for p in k})
    game = L.game_words()
    # Voisins : une orthographe par prononciation (la plus courte), 8 par mot du jeu, en variant les types d'erreur.
    for g, ph in game.items():
        if g in state["neighbours"]:
            continue
        by_type = {}
        seen = set()
        for w, typ, label in L.neighbours(ph, idx, inv):
            key = L.norm(lex[w])
            if key in seen or w in game:
                continue
            best = min(idx[key], key=lambda x: (len(x), x))
            seen.add(key)
            by_type.setdefault(typ, []).append([best, typ, label])
        picks = []
        for typ in by_type:
            rnd.shuffle(by_type[typ])
        while len(picks) < NEIGHBOURS_PER_WORD and any(by_type.values()):
            for typ in list(by_type):
                if by_type[typ] and len(picks) < NEIGHBOURS_PER_WORD:
                    picks.append(by_type[typ].pop())
        state["neighbours"][g] = picks
    neigh = sorted({n[0] for v in state["neighbours"].values() for n in v})
    print(f"{len(game)} mots du jeu, {len(neigh)} mots voisins", file=sys.stderr)
    discover([(sp, w) for w in game for sp in SPEAKERS[:20]], state)
    discover([(sp, w) for w in neigh for sp in SPEAKERS[:6]], state)
    have = lambda w: [(sp, state["known"].get(f"{sp}|{w}")) for sp in SPEAKERS if state["known"].get(f"{sp}|{w}")]
    # Ordre : mots signalés par Jérémie d'abord ; pour chaque mot, 3 voix puis ses voisins (erreurs
    # réelles), et à la fin les voix restantes. Le banc peut ainsi servir avant la fin du téléchargement.
    first = "loup gros trois bravo ogre abricot jardin cadeau mouche mousse boisson premier gronder bonbons poule boule une les sous".split()
    order = [w for w in first if w in game] + [w for w in game if w not in first]
    jobs = []
    seen = set()
    for w in order:
        jobs += [(sp, w, u) for sp, u in have(w)[:3]]
        for n in state["neighbours"].get(w, []):
            if n[0] not in seen:
                seen.add(n[0])
                jobs += [(sp, n[0], u) for sp, u in have(n[0])[:1]]
    for w in order:
        jobs += [(sp, w, u) for sp, u in have(w)[3:PER_GAME_WORD]]
    jobs = [j for j in jobs if f"{j[0]}|{j[1]}" not in state["files"]]
    # Fichiers déjà refusés (pas prêts) : après les autres.
    late = state.get("later", {})
    jobs.sort(key=lambda j: late.get(f"{j[0]}|{j[1]}", 0))
    print(f"{len(jobs)} enregistrements à récupérer", file=sys.stderr, flush=True)
    for k, (sp, w, u) in enumerate(jobs):
        fetch(sp, w, u, state)
        if k % 4 == 0:
            json.dump(state, open(STATE, "w", encoding="utf-8"), ensure_ascii=False)
            print(f"{k}/{len(jobs)} · {sum(1 for v in state['files'].values() if v)} fichiers", file=sys.stderr, flush=True)
    json.dump(state, open(STATE, "w", encoding="utf-8"), ensure_ascii=False)
    print("fini :", sum(1 for v in state["files"].values() if v), "fichiers", file=sys.stderr)


main()
