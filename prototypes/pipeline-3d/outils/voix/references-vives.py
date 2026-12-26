# Référence VIVE d'un personnage qui sonne plat (22/12, Firmin). Chatterbox recopie la mélodie de sa référence : des
# phrases exclamatives (une par appel de Piper), puis WORLD monte la hauteur et élargit la mélodie.
# Usage : python references-vives.py sortie.wav modele.onnx locuteur debit hauteur   (pip install piper-tts pyworld soundfile)
#   Firmin, intonation : fr_FR-upmc-medium.onnx 1 0.85 1.28 ; timbre d'origine : fr_FR-tom-medium.onnx 0 0.9 1.22
#   (firmin-timbre.flac réunit trois répliques fabriquées avec cette seconde référence).
import subprocess, sys, tempfile, os
import numpy as np, soundfile as sf, pyworld as pw
PHRASES = ['Génial ! Mon plan est le meilleur plan de toute la rivière !', 'Attends, quoi ? Tu crois que je ne peux pas y arriver ?',
           'Moi, je te construis ça en une heure, et ça tiendra !']
MELODIE, FORMANTS = 1.6, 1.08

def vivre(x, sr, hauteur):
    x = x.astype(np.float64)
    f, t = pw.harvest(x, sr, f0_floor=65, f0_ceil=600); f = pw.stonemask(x, f, t, sr)
    sp, ap = pw.cheaptrick(x, f, t, sr), pw.d4c(x, f, t, sr)
    v = f > 0; milieu = np.median(f[v]); g = f.copy(); g[v] = milieu * hauteur * (f[v] / milieu) ** MELODIE
    n = sp.shape[1]; i = np.arange(n) / FORMANTS
    sp = np.array([np.exp(np.interp(i, np.arange(n), np.log(r))) for r in sp])
    return pw.synthesize(g, sp, ap, sr)

if __name__ == '__main__':
    sortie, modele, locuteur, debit, hauteur = sys.argv[1:6]
    morceaux = []
    with tempfile.TemporaryDirectory() as d:
        for k, texte in enumerate(PHRASES):
            f = os.path.join(d, f'{k}.wav')
            subprocess.run(['piper', '-m', modele, '-s', locuteur, '--length-scale', debit, '-f', f], input=texte.encode(), check=True, capture_output=True)
            x, sr = sf.read(f); y = vivre(x, sr, float(hauteur))
            morceaux += [np.trim_zeros(np.where(abs(y) < .003, 0, y)), np.zeros(int(sr * .18))]
    sf.write(sortie, np.concatenate(morceaux) / 1.05, sr)
