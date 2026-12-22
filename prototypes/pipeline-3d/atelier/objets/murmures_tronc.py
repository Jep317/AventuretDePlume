# La forêt des Murmures (lot MF) : le tronc creux, couché au bord du sentier, la cachette de Pépin le hérisson
# (on l'entrevoit : une boule à piquants qui file dedans). Un vieux tronc tombé le long de x, le bout creux (+x)
# tourné vers le sentier : une bouche ronde et noire, l'écorce qui fait un bourrelet autour ; l'autre bout cassé
# en échardes. Mousse sur le dessus, champignons, une fougère au pied. Rien ne brille, rien ne désigne.
# Place « pepin.cache » : à l'entrée du creux, tournée vers dehors. Zone « creux » : la bouche (le jeu dira ce
# que le toucher fait). Origine au sol, au milieu du tronc.
import numpy as np

from fabrique.base import C, Cy, E, T, V, Rz
from fabrique.matieres import bois, hexton
from fabrique.ouvrage import Objet

L = 1.7                     # demi-longueur
R = 0.48                    # rayon


def decrire():
    o = Objet('murmures_tronc', 'Le tronc creux (cachette de Pépin)', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(noir='#17130F', creux=hexton('bois', 0.3), ecorce=hexton('bois', 1.0), bout=hexton('planche', 1.6), mousse=hexton('herbe', 1.0), mousse2=hexton('herbe', 1.5),
                   blanc='#EFE8D8', chapeau=hexton('bois', 2.3))
    ecorce = bois(axe=(1, 0, 0), pas=0.07)
    o.forme(Cy('tronc', None, V(-L, R * 0.92, 0), V(L, R, 0), R * 1.04, R, paint=ecorce, cotes=18))
    # le bout creux : un bourrelet d'écorce, une bouche noire un peu en retrait
    o.forme(T('bourrelet', None, V(L + 0.01, R, 0), R * 0.86, R * 0.15, R=Rz(np.pi / 2), couleur=K['ecorce'], maille=0.4))
    o.forme(Cy('bouche', None, V(L - 0.05, R, 0), V(L + 0.02, R, 0), R * 0.74, couleur=K['noir'], cotes=18))
    o.forme(Cy('fond', None, V(L - 0.45, R, 0), V(L - 0.04, R, 0), R * 0.76, couleur=K['creux'], cotes=18))
    # l'autre bout : cassé net, de gros éclats de bois clair plus ou moins longs (pas des pointes fines)
    for i in range(5):
        a = i / 5 * 2 * np.pi + 0.4
        y, z = R + np.sin(a) * R * 0.55, np.cos(a) * R * 0.55
        o.forme(E(f'eclat{i}', None, V(-L - 0.04 - 0.03 * (i % 3), y, z), V(0.09 + 0.04 * (i % 3), R * 0.32, R * 0.3), couleur=K['bout'], maille=0.4))
    o.forme(Cy('cassure', None, V(-L - 0.02, R * 0.92, 0), V(-L, R * 0.92, 0), R * 0.98, couleur=K['bout'], cotes=18))
    # une branche cassée qui sort du dessus
    o.forme(C('moignon', None, V(-0.5, R * 1.8, 0.1), V(-0.75, R * 2.6, 0.3), 0.08, 0.05, paint=ecorce, maille=0.4))
    # la mousse sur le dessus, en coussins plats
    for i, (x, z, r) in enumerate(((-1.1, 0.05, 0.4), (-0.2, -0.1, 0.5), (0.8, 0.08, 0.35), (1.35, -0.05, 0.22))):
        o.forme(E(f'mousse{i}', None, V(x, R * 1.95, z), V(r, 0.07, R * 0.55), couleur=K['mousse' if i % 2 else 'mousse2'], maille=0.3))
    # des champignons sur le flanc et au pied
    for i, (x, y, z, s) in enumerate(((0.3, 0.55, R * 0.98, 1.0), (0.5, 0.42, R * 1.0, 0.8), (-0.9, 0.05, R + 0.12, 1.2), (-0.7, 0.05, R + 0.2, 0.9), (1.1, 0.05, -R - 0.15, 1.0))):
        o.forme(Cy(f'pied{i}', None, V(x, y, z), V(x, y + 0.06 * s, z), 0.014 * s, couleur=K['blanc'], cotes=6))
        o.forme(E(f'chapeau{i}', None, V(x, y + 0.065 * s, z), V(0.045 * s, 0.022 * s, 0.045 * s), couleur=K['chapeau'], maille=0.3))
    o.place('pepin.cache', (L + 0.15, 0), lacet=np.pi / 2)
    o.zone('creux', (L + 0.05, R, 0), (0.2, R * 0.85, R * 0.85))
    return o
