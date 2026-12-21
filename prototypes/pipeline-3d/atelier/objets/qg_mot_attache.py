# Le mot de Gisèle, écrit en lettres attachées (lot MQ, papier type du tableau d'enquête) : un papier crème plié en
# quatre, une brindille de laine violette nouée au coin (la laine de l'écharpe : une fausse piste).
# Couché, comme tous les papiers du tableau (objets/_enquete.py). Le texte est une étiquette vierge (« texte »).
import numpy as np

from objets._enquete import papier, punaise

L, H = 0.13, 0.095


def decrire():
    K = dict(papier='#F4EAD2', dos='#E9DCBC', bord='#D9C59C', pli='#D3BF94', laine='#7E4FB3')

    def plis(P, col, dessus):
        col[dessus & ((np.abs(P[:, 0]) < 0.0008) | (np.abs(P[:, 2]) < 0.0008))] = K['pli']
        # le brin de laine au coin haut gauche
        x, z = P[:, 0] + L / 2 - 0.012, P[:, 2] + H / 2 - 0.012
        col[dessus & (np.abs(x + z) < 0.0018) & (np.hypot(x, z) < 0.012)] = K['laine']
    o = papier('qg_mot_attache', 'Le mot de Gisèle (lettres attachées)', L, H, K, plis)
    punaise(o, 0, -H / 2 + 0.008, '#C9463A')
    return o
