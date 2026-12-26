# Le carnet de commandes de Rosalie (tableau 4 du mystère), ouvert sur le comptoir : un petit cahier à spirale, une trace
# de doigt violette au coin (ses mûres), un crayon à côté. Couché : la face regarde +y, le haut du texte vers -z.
# À droite, la page à lire (étiquette vierge « texte ») ; à gauche, des lignes de comptes gribouillées (pas des mots).
import numpy as np

from fabrique.base import Bo, C, T, V, Rx
from fabrique.ouvrage import Objet

LX, LZ = 0.135, 0.095                 # une page


def decrire():
    o = Objet('boulangerie_carnet', 'Le carnet de commandes de Rosalie', image=512, mode='assemble', lisse=False)
    K = o.couleurs(papier='#FFF9EC', ligne='#CFDCE6', encre='#6A5A50', mure='#7E3F92', mure2='#A877B8', rouge='#C8573F', fer='#8D9298', bois='#E3B34C', mine='#3A2C24', gomme='#E58FA0')
    for s in (-1, 1):
        def feuille(P, s=s):
            col = np.tile(K['papier'], (len(P), 1))
            x, z = s * P[:, 0], P[:, 2]
            dessus = P[:, 1] > 0.007
            col[dessus & (((z + 0.075) / 0.019) % 1 < 0.06)] = K['ligne']
            if s < 0:                                       # les comptes : des traits, jamais des lettres
                for i in range(6):
                    z0, long = -0.069 + 0.019 * i, (0.07, 0.05, 0.08, 0.04, 0.065, 0.055)[i]
                    vague = z0 + 0.003 * np.sin(x * 420 + i)
                    col[dessus & (np.abs(z - vague) < 0.0013) & (x < 0.118) & (x > 0.118 - long)] = K['encre']
            else:                                           # trois traces de doigt au coin du bas
                for cx, cz, r in ((0.118, 0.08, 0.009), (0.103, 0.087, 0.007), (0.126, 0.062, 0.006)):
                    d = np.hypot(x - cx, (z - cz) * 0.8)
                    col[dessus & (d < r)] = K['mure2']
                    col[dessus & (d < r) & (np.sin(d * 3800) > 0.2)] = K['mure']
            return col
        o.forme(Bo(f'couverture{s}', None, V(s * (LX / 2 + 0.004), 0.0015, 0), V(LX / 2 + 0.002, 0.0015, LZ + 0.004), couleur=K['rouge']))
        o.forme(Bo(f'page{s}', None, V(s * (LX / 2 + 0.004), 0.0055, 0), V(LX / 2, 0.0025, LZ), paint=feuille, proxy='objet', partie='objet'))
    for i in range(9):
        o.forme(T(f'spire{i}', None, V(0, 0.006, -0.08 + 0.02 * i), 0.0075, 0.0011, R=Rx(np.pi / 2), couleur=K['fer'], maille=0.3))
    # Le crayon, posé devant.
    o.forme(C('crayon', None, V(-0.09, 0.006, 0.122), V(0.05, 0.006, 0.114), 0.005, couleur=K['bois'], maille=0.4))
    o.forme(C('mine', None, V(0.055, 0.006, 0.1137), V(0.066, 0.006, 0.113), 0.0036, 0.0008, couleur=K['mine'], maille=0.3))
    o.forme(C('gomme', None, V(-0.1, 0.006, 0.1226), V(-0.094, 0.006, 0.1222), 0.0053, couleur=K['gomme'], maille=0.3))
    o.etiquette('texte', [LX / 2 + 0.006, 0.0085, -0.012], 0.115, 0.145, normale=[0, 1, 0], haut=[0, 0, -1])
    o.zone('carnet', (0, 0.02, 0), (LX + 0.015, 0.05, LZ + 0.02))
    return o
