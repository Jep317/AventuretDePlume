# La grosse branche arrachée par la tempête (lot TH) : elle descend la rivière en crue et se coince contre le barrage
# (voies B, passe, C/D/E) ou contre la hutte (voie A). Deux castors la dégagent à deux, à la nage, chacun par un bout,
# pendant que Plume tient la lanterne. Un tronçon de saule de 2,6 m, des fourches, des touffes de feuilles encore vertes.
# Origine : le milieu de l'axe (la page le pose au niveau de l'eau : la branche flotte à moitié). Prises « tirer.a »
# (bout ouest, -x) et « tirer.b » (bout est) : deux mains, comme les poutres du pont ; accroches aux deux bouts.
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._tempete import feuillage

L = 2.6


def decrire():
    o = Objet('tempete_branche', 'Une grosse branche arrachée', image=256, mode='assemble', lisse=False)
    K = o.couleurs(ecorce=hexton('bois', 1.0), ecorce2=hexton('bois', 1.8), bois=hexton('planche', 3.0), feuille=hexton('feuillage', 1.0), feuille2=hexton('feuillage', 2.2))
    g = np.random.default_rng(21)
    a, b = V(-L / 2, 0, 0), V(L / 2, 0.04, 0.05)
    o.forme(C('tronc', None, a, b, 0.11, 0.06, couleur=K['ecorce'], maille=0.35))
    # le bout arraché (ouest) : le bois clair éclaté
    o.forme(E('casse', None, a + V(-0.02, 0, 0), V(0.03, 0.1, 0.1), couleur=K['bois'], maille=0.3))
    feu = feuillage(K['feuille2'], K['feuille'])
    for i in range(6):
        t = 0.25 + i * 0.13
        p = a + (b - a) * t
        s = 1 if i % 2 else -1
        q = p + V(g.uniform(0.25, 0.45), g.uniform(0.15, 0.35), s * g.uniform(0.35, 0.6))
        o.forme(C(f'fourche{i}', None, p, q, 0.045, 0.02, couleur=K['ecorce2'] if i % 2 else K['ecorce'], maille=0.3))
        r = q + V(g.uniform(0.1, 0.3), g.uniform(-0.05, 0.15), s * g.uniform(0.1, 0.25))
        o.forme(C(f'rameau{i}', None, q, r, 0.02, 0.01, couleur=K['ecorce2'], maille=0.3))
        o.forme(E(f'touffe{i}', None, r, V(0.22, 0.13, 0.18), paint=feu, maille=0.45))
    o.forme(E('touffe_bout', None, b + V(0.15, 0.05, 0), V(0.28, 0.16, 0.22), paint=feu, maille=0.45))
    # deux prises, comme les poutres du pont : les paumes de part et d'autre du tronc
    for nom, x, r in (('tirer.a', -L / 2 + 0.2, 0.105), ('tirer.b', L / 2 - 0.25, 0.07)):
        c = [round(x, 3), 0.0, 0.0]
        o.prise(nom, 'deux-mains', centre=c, ecart=2 * r, largeur=2 * r, hauteur=2 * r, profondeur=0.2,
                mains=dict(L=dict(point=[c[0], 0.0, r], paume=[0, 0, -1]), R=dict(point=[c[0], 0.0, -r], paume=[0, 0, 1])))
        o.accroche(nom, c, normale=(0, 1, 0), haut=(0, 0, -1))
    return o
