# La grande lunette du professeur (lot MO ; geste commun « regarder au loin », src/regarder.ts) : sur un pilier de
# pierre au bord est de la terrasse, une fourche de laiton ; le tube (observatoire_lunette_tube) s'accroche sur la
# tête (accroche « tete ») et la page l'oriente vers ce qu'on regarde (la Grande Lanterne). Derrière, une petite
# marche de bois : Plume y monte pour mettre l'œil à l'oculaire. Origine : au pied du pilier ; zone « oculaire ».
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.matieres import pierre, planche
from fabrique.ouvrage import Objet

TETE = 0.98
MARCHE = 0.16


def decrire():
    o = Objet('observatoire_lunette', 'Pied de la grande lunette', image=256, mode='assemble', lisse=False)
    K = o.couleurs(laiton='#C9A040', fonte='#2F3A44')
    o.forme(Cy('pilier', None, V(0, 0, 0), V(0, 0.62, 0), 0.2, 0.16, paint=pierre(0.15), cotes=10))
    o.forme(Cy('chapeau', None, V(0, 0.62, 0), V(0, 0.68, 0), 0.22, paint=pierre(0.15), cotes=10))
    o.forme(Cy('fut', None, V(0, 0.68, 0), V(0, TETE - 0.12, 0), 0.05, couleur=K['fonte'], cotes=10))
    for s in (-1, 1):
        o.forme(Bo(f'fourche{s}', None, V(s * 0.12, TETE - 0.05, 0), V(0.015, 0.09, 0.04), couleur=K['laiton']))
    o.forme(Bo('pont', None, V(0, TETE - 0.13, 0), V(0.14, 0.02, 0.04), couleur=K['laiton']))
    o.accroche('tete', [0, TETE, 0], normale=[0, 1, 0], haut=[0, 0, -1])
    # La marche, derrière (côté +z : on regarde vers -z, vers la montagne).
    o.forme(Bo('marche', None, V(0, MARCHE / 2, 0.62), V(0.24, MARCHE / 2, 0.18), paint=planche((1, 0, 0))))
    o.appui('marche', hauteur=MARCHE, largeur=0.46, profondeur=0.34, centre=(0, 0.62))
    o.zone('oculaire', [0, TETE - 0.1, 0.45], [0.2, 0.2, 0.25])
    return o
