# L'abreuvoir de l'alpage (lot MA) : un tronc creusé posé sur deux pierres, au bord de la cour. Le ruisseau descendu
# de la montagne est pris plus haut dans la pente par un chéneau de bois (une demi-gouttière sur des tréteaux) qui reste
# à niveau pendant que le sol descend vers la cour, et se déverse par le bec dans l'auge ; l'eau repart par le
# trop-plein, côté pente. La page fait couler l'eau (src/eau.ts) : accroches « prise » (le haut du chéneau, où arrive
# le ruisseau), « bec » (le bout d'où l'eau tombe) et « trop-plein ».
# Origine : au sol, au milieu de l'auge ; l'auge est le long de z, le chéneau part au nord (-z), le trop-plein au sud.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx
from fabrique.matieres import bois, hexton, pierre
from fabrique.ouvrage import Objet

LONG, H = 0.9, 0.55        # demi-longueur de l'auge, haut de l'auge
CHENEAU = 4.3              # la longueur du chéneau, au nord de l'auge


def decrire():
    o = Objet('alpage_abreuvoir', "L'abreuvoir", image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(eau=hexton('eau', 1.2), sombre='#2A231D', mousse=hexton('herbe', 1))
    o.forme(Cy('tronc', None, V(0, H - 0.2, -LONG), V(0, H - 0.2, LONG), 0.27, cotes=10, paint=bois(axe=(0, 0, 1)), proxy='meuble'))
    o.forme(Bo('eau', None, V(0, H - 0.05, 0), V(0.17, 0.012, LONG - 0.08), couleur=K['eau']))
    for s in (-1, 1):
        o.forme(E(f'pierre{s}', None, V(0, 0.1, s * (LONG - 0.25)), V(0.32, 0.14, 0.24), paint=pierre(taille=0.2, graine=s), maille=0.4))
    # le chéneau : du bec (au-dessus de l'auge) jusqu'à la prise, 5 m plus au nord, un peu plus haut ; ses tréteaux
    z0, z1, y0, y1 = -LONG + 0.2, -LONG - CHENEAU, 0.9, 1.0
    zm, ym = (z0 + z1) / 2, (y0 + y1) / 2
    a = np.arctan2(y1 - y0, z0 - z1)
    o.forme(Bo('cheneau', None, V(0, ym, zm), V(0.07, 0.035, (z0 - z1) / 2), R=Rx(a), paint=bois(axe=(0, 0, 1))))
    o.forme(Bo('cheneau_creux', None, V(0, ym + 0.03, zm), V(0.04, 0.01, (z0 - z1) / 2 - 0.02), R=Rx(a), couleur=K['sombre']))
    for k, z in enumerate((-LONG - 0.25, -LONG - 1.9, -LONG - 3.5)):
        y = y0 + (y1 - y0) * (z0 - z) / (z0 - z1)
        for s in (-1, 1):
            o.forme(Cy(f'treteau{k}{s}', None, V(s * 0.22, -0.6, z), V(0, y - 0.04, z), 0.03, cotes=6, paint=bois()))
        o.forme(Bo(f'traverse{k}', None, V(0, y - 0.05, z), V(0.12, 0.02, 0.025), paint=bois(axe=(1, 0, 0))))
    o.forme(E('mousse', None, V(0.18, 0.4, LONG - 0.1), V(0.08, 0.05, 0.12), couleur=K['mousse'], maille=0.3))
    o.accroche('bec', (0, 0.93, -LONG + 0.2), normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('prise', (0, 1.03, -LONG - CHENEAU), normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('trop-plein', (0, H - 0.07, LONG + 0.02), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('abreuvoir', (0, 0.45, 0), (0.35, 0.4, LONG + 0.1))
    return o
