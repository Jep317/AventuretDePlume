"""Bruits réels (ESC-50, sous-ensembles DynamicSuperb sur Hugging Face, CC BY-NC, test interne seulement) :
clavier, souris, coups sur la table, toux, rires, souffle… en wav 16 kHz + liste bench/corpus/noise.json.
Sert à vérifier que rien n'est validé sans parler.

  curl -L -o bench/corpus/noise/interior.parquet https://huggingface.co/datasets/DynamicSuperb/EnvironmentalSoundClassification_ESC50-InteriorAndDomesticSounds/resolve/main/data/test-00000-of-00001-f39a5a53c36d3ecd.parquet
  curl -L -o bench/corpus/noise/human.parquet https://huggingface.co/datasets/DynamicSuperb/EnvironmentalSoundClassification_ESC50-HumanAndNonSpeechSounds/resolve/main/data/test-00000-of-00001-f26a742cb0c463e9.parquet
  python bench/noise-prep.py
"""
import hashlib, io, json, os
import numpy as np, pyarrow.parquet as pq, soundfile as sf

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "corpus", "noise")
KEEP = {"keyboard typing", "mouse click", "door or wood knock", "clock tick", "can opening", "door wood creaks", "glass breaking",
        "coughing", "breathing", "laughing", "sneezing", "clapping", "footsteps", "drinking or sipping", "crying baby"}
cases = []
for f in ("interior.parquet", "human.parquet"):
    t = pq.read_table(os.path.join(OUT, f)).to_pylist()
    for row in t:
        if row["label"] not in KEEP:
            continue
        x, sr = sf.read(io.BytesIO(row["audio"]["bytes"]), dtype="float32", always_2d=True)
        x = x.mean(axis=1)
        n = int(len(x) * 16000 / sr)
        y = np.interp(np.arange(n) * sr / 16000, np.arange(len(x)), x).astype("float32")
        h = hashlib.sha1((f + row["file"]).encode()).hexdigest()[:12]
        sf.write(os.path.join(OUT, h + ".wav"), y, 16000, subtype="PCM_16")
        cases.append({"id": h, "wav": f"noise/{h}.wav", "kind": "noise", "item": "", "said": row["label"], "voice": "bruit", "source": "esc50", "ok": False, "cls": row["label"], "label": row["label"]})
json.dump(cases, open(os.path.join(ROOT, "corpus", "noise.json"), "w", encoding="utf-8"), ensure_ascii=False)
print(len(cases), "bruits")
