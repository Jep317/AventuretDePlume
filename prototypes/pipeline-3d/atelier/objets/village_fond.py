# Décor du village, le lointain : des collines, des toits du village derrière les façades, quelques
# arbres ronds. Posé derrière la place et derrière la rue (même objet, autre position). Aucun texte.
# Origine au milieu du bas ; il s'étend sur x de -14 à 14 et vers -z.
import numpy as np

from fabrique.base import E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._quai import maison


def decrire():
    o = Objet('village_fond', 'Lointain du village', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : herbe et feuillage de la palette, le plus loin vers la brume.
    K = o.couleurs(colline=hexton('herbe', 2.0), colline2=hexton('herbe', 1.6), loin=hexton('herbe', 2.6), arbre=hexton('feuillage', 1.6), arbre2=hexton('feuillage', 1.1))
    o.forme(E('colline0', None, V(-6, -1.0, -9), V(9, 4.2, 3), couleur=K['loin'], maille=0.5))
    o.forme(E('colline1', None, V(7, -1.2, -10), V(10, 4.8, 3), couleur=K['loin'], maille=0.5))
    o.forme(E('colline2', None, V(0, -1.5, -6.5), V(14, 3.2, 2.5), couleur=K['colline'], maille=0.5))
    murs = ('#F3E3C3', '#E6B8B0', '#BFD8E0', '#F6E7B4')
    toits = ('#C0533A', '#943C2A', '#8C4A3A')
    g = np.random.default_rng(5)
    for n, x in enumerate(np.arange(-12, 12.5, 2.1)):
        z = -5.6 - g.uniform(0, 0.8)
        y = 0.9 + 0.5 * np.cos(x / 5)
        maison(o, n, (x + g.uniform(-0.3, 0.3), y, z), g.uniform(0.55, 0.75), 0.5, g.uniform(1.0, 1.3), murs[n % 4], toits[n % 3], 0.0, enterre=1.4, fenetre=0.1)
    for n in range(9):
        x = -12 + n * 3 + g.uniform(-0.6, 0.6)
        o.forme(E(f'arbre{n}', None, V(x, 2.4 + 0.4 * np.cos(x / 5), -6.8), V(0.8, 0.9, 0.6), couleur=K['arbre' if n % 2 else 'arbre2'], maille=0.4))
    return o
