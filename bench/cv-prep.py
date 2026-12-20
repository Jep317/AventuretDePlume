"""Vraies voix : phrases de Common Voice (français) pour le banc d'essai.

Source : jeu « Cnam-LMSSC/common_voice_13_french_phoneme » sur Hugging Face (Common Voice 13, CC0 pour
les voix), fichier data/test-00000-of-00002.parquet à télécharger dans bench/corpus/cv/test0.parquet.
Demande l'environnement Python de Pronunciada (pip install pronunciada pyarrow) et ffmpeg.

    python bench/cv-prep.py 600      # 600 phrases courtes, bien notées par les relecteurs

Écrit les .wav (16 kHz), bench/corpus/cv-sent.json et bench/corpus/targets-cv.json (sons attendus).
"""
import hashlib
import json
import os
import random
import re
import subprocess
import sys

import pyarrow.parquet as pq
from pronunciada.core import phones_for

ROOT = os.path.dirname(os.path.abspath(__file__))
CV = os.path.join(ROOT, "corpus", "cv")
N = int(sys.argv[1]) if len(sys.argv) > 1 else 600
FIX = {"est": [["ɛ", []]], "un": [["ɛ̃", [["yn", 0.0]]]]}  # mêmes corrections du dictionnaire que scripts/pronunciada-targets.py


def fix(target):
    for w in target["words"]:
        ipa = FIX.get(w["text"].lower())
        if ipa:
            w["syllables"] = [{**w["syllables"][0], "phones": [
                {"ipa": x, "nucleus": i == 0, "alts": alts, "tense": None, "length": None} for i, (x, alts) in enumerate(ipa)]}]
    return target


def main():
    f = pq.ParquetFile(os.path.join(CV, "test0.parquet"))
    rows = []
    for g in range(f.metadata.num_row_groups):
        for r in f.read_row_group(g).to_pylist():
            s = r["sentence"].strip()
            n = len(s.split())
            if not (4 <= n <= 10) or r["down_votes"] > 0 or r["up_votes"] < 2:
                continue
            if re.search(r"[0-9&%€$]", s) or not re.match(r"^[A-ZÀ-Ü][^A-Z]*$", s.replace("’", "'")):
                continue  # pas de chiffres ni de noms propres (le jeu ne juge pas les prénoms)
            rows.append(r)
    random.Random(26).shuffle(rows)
    # Un locuteur au plus 3 fois, pour varier les voix.
    seen = {}
    manifest = []
    targets = {}
    for r in rows:
        if len(manifest) >= N:
            break
        if seen.get(r["client_id"], 0) >= 3:
            continue
        s = r["sentence"].strip().replace("'", "’")
        t = fix(phones_for(s, "fr"))
        if t.get("warnings") or any(w.get("oov") or w.get("uncertain") for w in t["words"]):
            continue
        h = hashlib.sha1(r["audio"]["path"].encode()).hexdigest()[:12]
        wav = os.path.join(CV, f"{h}.wav")
        if not os.path.exists(wav):
            p = subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", "pipe:0", "-ar", "16000", "-ac", "1", "-sample_fmt", "s16", wav],
                               input=r["audio"]["bytes"], capture_output=True)
            if p.returncode != 0:
                continue
        seen[r["client_id"]] = seen.get(r["client_id"], 0) + 1
        targets[s] = t
        manifest.append({"id": h, "wav": f"cv/{h}.wav", "kind": "sentence", "item": s, "said": r["phoneme"], "style": "phrase",
                         "voice": r["client_id"][:8], "variant": f"{r['gender'] or '?'} {r['age'] or '?'}", "source": "cv",
                         "ok": True, "cls": "ok", "bad": [], "texts": [w["text"] for w in t["words"]]})
    json.dump(manifest, open(os.path.join(ROOT, "corpus", "cv-sent.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    json.dump({"targets": targets}, open(os.path.join(ROOT, "corpus", "targets-cv.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(len(manifest), "phrases,", len(seen), "voix", file=sys.stderr)


main()
