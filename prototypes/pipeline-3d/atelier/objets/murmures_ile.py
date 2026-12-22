# La forêt des Murmures (lot MF) : l'île du lac du barrage, vue de très loin depuis la forêt (voie B seulement :
# l'accroche du secret de l'île, « une vieille tour de pierre, avec un fanal éteint », rive-est.ts). Une île ronde
# de rochers et d'herbe, trois sapins, une vieille tour de pierre ronde et, en haut, la cage du fanal ÉTEINT sous
# un petit toit. Vue à 120 m : grandes formes simples, pas de détail fin. Origine au niveau de l'eau, au milieu.
import numpy as np

from fabrique.base import C, Cy, E, V
from fabrique.matieres import hexton, pierre
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('murmures_ile', "L'île du lac et son vieux fanal", image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(herbe=hexton('herbe', 1.4), sapin=hexton('sapin', 1.2), sapin2=hexton('sapin', 1.7), tronc=hexton('bois', 1.0), fer='#33363B', verre='#8E9AA0', toit=hexton('toit', 1.0))
    roc = pierre(taille=1.2, mousse=0.5, haut=0.8)
    for i, (x, z, r, h) in enumerate(((0, 0, 6.0, 1.4), (3.5, 2.0, 3.0, 1.2), (-3.8, -1.5, 3.2, 1.0), (1.2, -3.6, 2.6, 0.9))):
        o.forme(E(f'rocher{i}', None, V(x, -0.2, z), V(r, h, r * 0.85), paint=roc, maille=0.3))
    o.forme(E('herbe', None, V(-0.5, 0.75, 0.3), V(4.6, 0.5, 4.0), couleur=K['herbe'], maille=0.3))
    for i, (x, z, h) in enumerate(((-3.0, 1.2, 4.0), (-2.0, 2.6, 3.2), (3.0, -1.0, 3.6))):
        o.forme(Cy(f'tronc{i}', None, V(x, 0.9, z), V(x, 1.6, z), 0.18, couleur=K['tronc'], cotes=6))
        o.forme(C(f'sapin{i}', None, V(x, 1.4, z), V(x, 1.4 + h, z), 1.1, 0.05, couleur=K['sapin' if i % 2 else 'sapin2'], maille=0.5))
    # la vieille tour et le fanal éteint
    tour = pierre(taille=0.8)
    o.forme(Cy('tour', None, V(0.6, 0.6, -0.4), V(0.6, 5.4, -0.4), 1.05, 0.85, paint=tour, cotes=10))
    o.forme(Cy('galerie', None, V(0.6, 5.4, -0.4), V(0.6, 5.6, -0.4), 1.15, paint=tour, cotes=10))
    for i in range(6):
        a = i * np.pi / 3
        x, z = 0.6 + 0.55 * np.cos(a), -0.4 + 0.55 * np.sin(a)
        o.forme(Cy(f'montant{i}', None, V(x, 5.6, z), V(x, 6.5, z), 0.05, couleur=K['fer'], cotes=5))
    o.forme(Cy('verre', None, V(0.6, 5.65, -0.4), V(0.6, 6.45, -0.4), 0.48, couleur=K['verre'], cotes=8))
    o.forme(C('toit', None, V(0.6, 6.5, -0.4), V(0.6, 7.2, -0.4), 0.75, 0.04, couleur=K['toit'], maille=0.5))
    o.forme(E('porte', None, V(0.6, 1.2, 0.62), V(0.32, 0.5, 0.05), couleur='#2A221B', maille=0.3))
    return o
