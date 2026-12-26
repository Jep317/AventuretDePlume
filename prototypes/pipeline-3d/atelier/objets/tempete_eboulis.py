# La hutte des castors au matin, si la crue l'a inondée (voie A, lot TH) : un pan du dôme a glissé dans l'eau, des
# branches arrachées pendent et flottent, une coulée de boue claire. Posé contre le flanc de la hutte (même origine
# qu'elle : au pied du dôme, y = 0 au haut des berges ; la page lui donne la même échelle).
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._hutte import branchages
from objets._tempete import BOUE


def decrire():
    o = Objet('tempete_eboulis', 'Le flanc éboulé de la hutte', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(boue=BOUE[1], branche=hexton('bois', 1.7), sombre=BOUE[2], ecorce=hexton('bois', 1.6), trou='#1E1712')
    br = branchages(K['boue'], K['branche'], K['sombre'], pas=0.1)
    # le pan glissé : un bourrelet de branches et de boue au pied du dôme, côté spectateur et droite
    o.forme(E('pan', None, V(0.9, -0.35, 0.95), V(0.7, 0.28, 0.45), paint=br, maille=0.5))
    # le trou qu'il laisse dans le dôme
    o.forme(E('trou', None, V(0.78, 0.25, 0.82), V(0.32, 0.2, 0.1), couleur=K['trou'], maille=0.4))
    g = np.random.default_rng(8)
    for i in range(9):
        p = V(g.uniform(0.3, 1.4), g.uniform(-0.25, 0.1), g.uniform(0.8, 1.5))
        o.forme(C(f'branche{i}', None, p, p + V(g.uniform(-0.4, 0.4), g.uniform(-0.1, 0.2), g.uniform(0.1, 0.5)), 0.022, couleur=K['ecorce'], maille=0.3))
    return o
