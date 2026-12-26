# Le petit débarcadère de la crique de la plage est (lieu foret.plage-est, lot RP) : quelques planches sur
# six pieux contre les rochers, un pieu d'amarrage plus haut avec son anneau (le bateau des loutres y accoste
# à marée haute). Il va jusqu'au SABLE SEC (Jérémie, 23/12 : « on passe par l'eau ? ») : à marée haute, on le quitte à
# pied sec, par une planche posée sur le sable. Les pieux sont mouillés sous la laisse de haute
# mer, comme au ponton. Origine : le bord côté mer, au niveau du dessus des planches ; le bateau est le long
# du bord z < 0 (comme au ponton), la plage du côté +x. Aucun texte.
import numpy as np

from fabrique.base import Bo, Cy, T, V
from fabrique.ouvrage import Objet
from objets._ponton import COULEURS_MOUILLE, PIED, mouille

LX, LZ = 3.35, 0.55        # longueur (vers +x) et demi-largeur


def decrire():
    o = Objet('plage_debarcadere', 'Débarcadère de la crique', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(planche='#A9865E', joint='#6E5238', poutre='#5E4430', fer='#3D4148', corde='#D8BE86', **COULEURS_MOUILLE)

    def plancher(P):
        col = np.tile(K['planche'], (len(P), 1))
        dessus = P[:, 1] > -0.002
        col[dessus & (((P[:, 0] / 0.16) % 1) < 0.08)] = K['joint']
        col[~dessus] = K['poutre']
        return col
    o.forme(Bo('plancher', None, V(LX / 2, -0.05, 0), V(LX / 2, 0.05, LZ), paint=plancher))

    def pieu(P):
        return mouille(np.tile(K['poutre'], (len(P), 1)), P, K)
    for i, x in enumerate((0.1, 1.4, 2.6)):
        for j, z in enumerate((-LZ - 0.03, LZ + 0.03)):
            haut = 0.55 if (i, j) == (0, 0) else 0.03
            o.forme(Cy(f'pieu{i}_{j}', None, V(x, PIED, z), V(x, haut, z), 0.06, couleur=K['poutre'], paint=pieu, cotes=10))
    # l'anneau d'amarrage, sur le grand pieu, et une corde enroulée au pied
    o.forme(T('anneau', None, V(0.1, 0.42, -LZ - 0.095), 0.04, 0.008, couleur=K['fer'], maille=0.4))
    o.forme(T('corde', None, V(0.45, 0.012, -LZ + 0.15), 0.08, 0.014, couleur=K['corde'], maille=0.5))
    o.forme(T('corde2', None, V(0.45, 0.035, -LZ + 0.15), 0.06, 0.013, couleur=K['corde'], maille=0.5))
    # la planche posée sur le sable, au bout (+x)
    o.forme(Bo('marche', None, V(LX + 0.13, -0.105, 0), V(0.12, 0.03, 0.4), couleur=K['planche']))
    o.appui('pont', hauteur=0.0, largeur=LX - 0.1, profondeur=2 * LZ - 0.1, centre=(LX / 2, 0))
    o.accroche('amarre', [0.1, 0.42, -LZ - 0.095])
    return o
