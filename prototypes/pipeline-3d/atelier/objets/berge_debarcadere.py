# Le débarcadère de la rive est, où accoste le radeau : un petit ponton de planches sur quatre pieux, posé au ras
# de l'eau, une bitte où l'on noue le radeau, et un escalier de rondins qui monte la berge vers le chemin de la halte.
# Repère : x vers l'eau (-x, la rivière est à l'ouest), origine au sol en haut de la berge, au pied de l'escalier ;
# le ponton est plus bas, au niveau `BAS` (le terrain de la berge descend en pente sous l'escalier).
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet

BAS = -1.55                  # le dessus du ponton, sous le haut de la berge (l'eau est ~20 cm plus bas)
LONG, LARGE = 1.6, 0.9       # le ponton : vers l'eau (-x), le long de la berge (z)
X0 = -1.2                    # le bout du ponton côté berge (l'escalier va de là au haut de la berge)


def decrire():
    o = Objet('berge_debarcadere', 'Le débarcadère de la rive est', image=256, mode='assemble', lisse=False)
    K = o.couleurs(planche='#A9865A', planche2='#94734B', pieu='#6E5638', rondin='#7E6446', corde='#D8BE86', terre='#7A5C3D')

    def planches(P):
        col = np.tile(K['planche'], (len(P), 1))
        col[np.sin(P[:, 2] * 34) > 0.85] = K['planche2']
        return col
    xa, xb = X0 - LONG, X0
    o.forme(Bo('pont', None, V((xa + xb) / 2, BAS - 0.02, 0), V(LONG / 2, 0.02, LARGE / 2), paint=planches, proxy='meuble'))
    for i, (x, z) in enumerate(((xa + 0.08, -LARGE / 2 + 0.06), (xa + 0.08, LARGE / 2 - 0.06), (xb - 0.08, -LARGE / 2 + 0.06), (xb - 0.08, LARGE / 2 - 0.06))):
        o.forme(Cy(f'pieu{i}', None, V(x, BAS - 0.9, z), V(x, BAS + (0.12 if i < 2 else 0.0), z), 0.045, couleur=K['pieu'], cotes=8))
    # la bitte (pour nouer le radeau) au bout, et une corde enroulée autour
    o.forme(Cy('bitte', None, V(xa + 0.15, BAS, 0.25), V(xa + 0.15, BAS + 0.22, 0.25), 0.04, couleur=K['pieu'], cotes=8))
    o.forme(Cy('corde', None, V(xa + 0.15, BAS + 0.1, 0.25), V(xa + 0.15, BAS + 0.15, 0.25), 0.05, couleur=K['corde'], cotes=10))
    # l'escalier : des rondins couchés dans la pente, de BAS à 0, du bout du ponton au haut de la berge
    n = 7
    for k in range(n):
        f = (k + 1) / n
        x, y = xb + f * (0 - xb) - 0.05, BAS + f * (0 - BAS)
        o.forme(Bo(f'marche{k}', None, V(x, y - 0.12, 0), V(0.07, 0.12, 0.33), couleur=K['terre']))
        o.forme(Cy(f'rondin{k}', None, V(x + 0.06, y - 0.03, -0.36), V(x + 0.06, y - 0.03, 0.36), 0.04, couleur=K['rondin'], cotes=7))
    o.place('radeau', (xa - 0.45, 0.0), 0.0)          # où le radeau se range, le long du bout du ponton
    o.place('plume', (xa + 0.35, 0.0), -np.pi / 2)   # sur le ponton, tournée vers la rivière
    o.zone('escalier', (xb / 2, BAS / 2, 0), (-xb / 2 + 0.1, -BAS / 2 + 0.1, 0.4))
    return o
