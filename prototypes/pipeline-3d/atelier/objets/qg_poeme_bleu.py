# Le poème bleu tombé dans la forêt des Murmures (lot MQ, papier type du tableau d'enquête) : un papier bleu, sans
# signature, une petite note de musique dessinée dans le coin (la signature de Pépin : un dessin, pas un mot).
# Couché, comme tous les papiers du tableau (objets/_enquete.py). Le texte est une étiquette vierge (« texte »).
import numpy as np

from objets._enquete import papier, punaise

L, H = 0.1, 0.12


def decrire():
    K = dict(papier='#9CC3E8', dos='#86B0DA', bord='#6E9BCB', zone='#D6E7F6', note='#2F4A7A')

    def note(P, col, dessus):
        # une croche dans le coin bas droit (vers +z, +x) : la tête et la hampe
        x, z = P[:, 0] - (L / 2 - 0.016), P[:, 2] - (H / 2 - 0.009)
        tete = np.hypot(x / 1.3, z) < 0.0035
        hampe = (np.abs(x - 0.004) < 0.0009) & (z < 0) & (z > -0.012)
        col[dessus & (tete | hampe)] = K['note']
    o = papier('qg_poeme_bleu', 'Le poème bleu (papier sans signature)', L, H, K, note, marge=0.016)
    punaise(o, 0, -H / 2 + 0.008, '#3D6FB3')
    return o
