# Le quai de pierre d'où part le ponton (lieu port.ponton, lot RP) : un môle pavé au bord de la mer, son mur
# de pierres qui descend jusqu'au sable (mouillé et vert d'algues sous la laisse de haute mer : la marée se lit
# sur le mur), un escalier de pierre qui descend à la plage le long du mur, et au fond trois maisons du port.
# Origine : le bord du mur, là où commence le ponton (x = X0 du lieu), au niveau du dessus ; le quai va vers -x.
# Aucun texte.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._ponton import COULEURS_MOUILLE, PIED, mouille
from objets._quai import maison

PROF = 5.8                 # le quai va de x = 0 à x = -PROF (repère de l'objet)
Z0, Z1 = -6.5, 6.5         # ses bords
ESC = (1.55, 3.55)         # l'escalier, le long du mur côté spectateur (z de 1,55 à 3,55)


def decrire():
    o = Objet('ponton_quai', 'Le quai du ponton', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pave='#B9B2A4', joint='#8F887B', pierre='#A7A39A', jointure='#7F7B73', marche='#9E9A92',
                   mur1='#F3E3C3', mur2='#BFD8E0', mur3='#E6B8B0', toit='#C0533A', toit2='#943C2A', vitre='#5E8FB0',
                   porte='#3E7DB8', porte2='#5E8F45', porte3='#C0533A', cadre='#F4F0E6', **COULEURS_MOUILLE)

    def bloc(P):
        col = np.tile(K['pave'], (len(P), 1))
        dessus = P[:, 1] > -0.002
        u, v = P[:, 0] / 0.16, P[:, 2] / 0.12
        decale = np.floor(v) % 2 * 0.5
        col[dessus & ((((u + decale) % 1) < 0.08) | ((v % 1) < 0.1))] = K['joint']
        # le mur, côté mer : de grosses pierres en assises décalées, et la marée écrite dessus
        face = ~dessus
        a, b = P[:, 1] / 0.2, (P[:, 2] + P[:, 0]) / 0.38
        pierre = np.tile(K['pierre'], (len(P), 1))
        pierre[(((b + np.floor(a) % 2 * 0.5) % 1) < 0.06) | ((a % 1) < 0.08)] = K['jointure']
        col[face] = mouille(pierre[face], P[face], K)
        return col
    o.forme(Bo('quai', None, V(-PROF / 2, (PIED) / 2, (Z0 + Z1) / 2), V(PROF / 2, -PIED / 2, (Z1 - Z0) / 2), paint=bloc))
    # L'escalier de pierre, collé au mur, qui descend vers le spectateur jusqu'au sable.
    n = 8
    def marche(P):
        return mouille(np.tile(K['marche'], (len(P), 1)), P, K)
    for k in range(n):
        y = -0.14 * (k + 1)
        z = ESC[0] + (ESC[1] - ESC[0]) * (k + 0.5) / n
        o.forme(Bo(f'marche{k}', None, V(0.21, (y + PIED) / 2, z), V(0.21, (y - PIED) / 2, (ESC[1] - ESC[0]) / n / 2 + 0.003), paint=marche))
    # Au fond du quai, trois maisons du port, façades vers la mer (+x).
    for i, (z, lz, h, mur, toit, porte) in enumerate(((-4.6, 1.0, 1.7, 'mur1', 'toit', 'porte'), (-2.3, 0.85, 2.1, 'mur2', 'toit2', 'porte2'), (0.6, 1.1, 1.6, 'mur3', 'toit', 'porte3'))):
        maison(o, i, (-PROF + 0.9, 0.0, z), lz, 0.7, h, K[mur], K[toit], np.pi / 2, vitre=K['vitre'], porte=K[porte], cadre=K['cadre'], enterre=0.05, fenetre=0.09)
    return o
