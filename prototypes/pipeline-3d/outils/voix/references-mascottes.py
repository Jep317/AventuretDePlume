# Références des sept mascottes (22/12) : une voix à chacune, d'après « Une aventure par mascotte » (garçon vif et chaud,
# robot net, tricératops rond et lent…). Trois phrases dans son caractère (une par appel de Piper), puis WORLD pose la
# hauteur voulue (en Hz), élargit ou aplatit la mélodie et rapetisse la gorge (formants) pour une voix d'enfant.
# Boulon et Roussette ont été refaits autrement (trop robotiques ainsi) : references-deux-temps.py. Ne pas les relancer ici.
# Usage : python outils/voix/references-mascottes.py <dossier des voix Piper> <commande piper> outils/voix/references [mascotte…]
import subprocess, sys, tempfile, os
import numpy as np, soundfile as sf, pyworld as pw
# mascotte : modèle, locuteur, débit de Piper (plus grand = plus lent), hauteur (Hz), mélodie, formants, phrases
C = {
    'pistache': ('tom-medium', 0, 0.92, 255, 1.6, 1.17, ['Oh, regarde ! Une grotte, avec des dessins partout !', 'Tu viens avec moi ? On va bien rigoler !', 'Moi, je souffle très fort, et hop, il fait chaud !']),
    'boulon': ('gilles-low', 0, 0.95, 205, 0.7, 1.12, ['Bonjour ! Mission numéro un : trouver le chemin.', 'Tous mes boutons sont allumés. Je suis prêt !', 'Calcul terminé. On peut y aller, mon ami !']),
    'gribouille': ('upmc-medium', 1, 1.15, 190, 1.5, 1.04, ['Bonjour, toi ! Je suis content de te voir !', 'Moi, je marche doucement, mais je suis très fort.', 'Oh, des fougères ! C’est mon goûter préféré !']),
    'roussette': ('upmc-medium', 0, 0.85, 250, 1.6, 1.06, ['Hé, viens voir ! J’ai trouvé une piste !', 'Tu crois qu’on nous a vus ? Moi, je suis trop rapide !', 'J’ai une idée, et elle est très maligne !']),
    'rubis': ('siwis-medium', 0, 0.95, 360, 1.7, 1.2, ['Oh, quelle belle journée ! J’ai envie de chanter !', 'Tu entends ma chanson ? Elle est pour toi !', 'Je m’envole tout là-haut, et je reviens !']),
    'caramel': ('mls-medium', 33, 0.85, 315, 1.6, 1.12, ['Vite, vite, on y va ! Un, deux, trois, je saute !', 'Tu as entendu ? Il y a quelqu’un derrière !', 'J’adore les carottes, et j’adore courir !']),
    'paillette': ('upmc-medium', 0, 1.15, 300, 1.3, 1.15, ['Oh, comme c’est joli… On dirait un rêve !', 'Tu vois la petite lumière, là-bas ? Elle brille pour nous.', 'Viens tout doucement, je vais te montrer.']),
}

def poser(x, sr, hz, melodie, formants):
    x = x.astype(np.float64)
    f, t = pw.harvest(x, sr, f0_floor=65, f0_ceil=600); f = pw.stonemask(x, f, t, sr)
    sp, ap = pw.cheaptrick(x, f, t, sr), pw.d4c(x, f, t, sr)
    v = f > 0; milieu = np.median(f[v]); g = f.copy(); g[v] = hz * (f[v] / milieu) ** melodie
    n = sp.shape[1]; i = np.arange(n) / formants
    sp = np.array([np.exp(np.interp(i, np.arange(n), np.log(r))) for r in sp])
    return pw.synthesize(g, sp, ap, sr), milieu

if __name__ == '__main__':
    voix, piper, sortie = sys.argv[1:4]
    for nom in sys.argv[4:] or [n for n in C if n not in ('boulon', 'roussette')]:
        modele, locuteur, debit, hz, melodie, formants, phrases = C[nom]
        morceaux = []
        with tempfile.TemporaryDirectory() as d:
            for k, texte in enumerate(phrases):
                f = os.path.join(d, f'{k}.wav')
                subprocess.run([piper, '-m', f'{voix}/fr_FR-{modele}.onnx', '-s', str(locuteur), '--length-scale', str(debit), '-f', f], input=texte.encode(), check=True, capture_output=True)
                x, sr = sf.read(f)
                y, milieu = poser(x, sr, hz, melodie, formants)
                y *= 0.6 / np.abs(y).max()
                morceaux += [np.trim_zeros(np.where(abs(y) < .003, 0, y)), np.zeros(int(sr * .18))]
        y = np.concatenate(morceaux); sf.write(f'{sortie}/{nom}.flac', y, sr)
        print(f'{nom} : {milieu:.0f} → {hz} Hz, {len(y) / sr:.1f} s')
