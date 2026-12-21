# Le coin du vieux plan, sur la rive ouest près du barrage : une large souche sciée bien à plat, où l'on
# déroule le vieux plan du moulin (moment de la réconciliation, défi vieux-plan) ; deux galets pour tenir
# les coins du papier, et autour quelques copeaux rongés (le coin de travail de Firmin). Origine au sol,
# au milieu de la souche. Appui « dessus » : le plan s'y pose (objet vieux_plan).
import numpy as np

from fabrique.base import C, Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet

H = 0.42                    # hauteur du dessus (Plume fait 0,9 m, un castor 0,7)
RS = 0.45                   # rayon de la souche


def decrire():
    o = Objet('hutte_souche', 'La souche du vieux plan', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(ecorce=hexton('bois', 1.3), ecorce2=hexton('bois', 0.7), bois=hexton('planche', 2.8), cerne=hexton('planche', 2), copeau=hexton('planche', 3), galet=hexton('pierre', 2), mousse=hexton('herbe', 1))

    def souche(P):
        col = np.tile(K['ecorce'], (len(P), 1))
        col[np.sin(np.arctan2(P[:, 2], P[:, 0]) * 14 + P[:, 1] * 6) > 0.5] = K['ecorce2']
        dessus = P[:, 1] > H - 0.006
        col[dessus] = K['bois']
        r = np.hypot(P[:, 0], P[:, 2])
        col[dessus & ((r / 0.06 % 1) < 0.14)] = K['cerne']
        col[(P[:, 1] < 0.08) & (np.sin(P[:, 0] * 9) > 0.3)] = K['mousse']
        return col
    o.forme(Cy('souche', None, V(0, -0.05, 0), V(0, H, 0), RS + 0.04, RS, paint=souche, cotes=20))
    # Les racines qui plongent dans la terre.
    for i in range(5):
        a = i / 5 * 2 * np.pi + 0.3
        p = V(np.cos(a) * RS * 0.85, 0.12, np.sin(a) * RS * 0.85)
        o.forme(C(f'racine{i}', None, p, V(np.cos(a) * (RS + 0.35), -0.03, np.sin(a) * (RS + 0.35)), 0.08, 0.03, couleur=K['ecorce'], maille=0.35))
    # Deux galets posés au bord, pour tenir le plan.
    for i, (x, z) in enumerate(((-0.33, -0.12), (0.33, 0.1))):
        o.forme(E(f'galet{i}', None, V(x, H + 0.03, z), V(0.06, 0.035, 0.05), couleur=K['galet'], maille=0.3))
    # Des copeaux rongés au pied (le coin de travail de Firmin).
    g = np.random.default_rng(2)
    for i in range(9):
        a, d = g.uniform(0, 2 * np.pi), g.uniform(RS + 0.15, RS + 0.6)
        o.forme(E(f'copeau{i}', None, V(np.cos(a) * d, 0.01, np.sin(a) * d), V(0.04, 0.008, 0.02), couleur=K['copeau'], maille=0.25))
    o.appui('dessus', hauteur=H, largeur=2 * RS * 0.95, profondeur=2 * RS * 0.95)
    return o
