# Le gros rocher du premier carrefour (lot FD2), le repère du mot de Mamie : un bloc de trois mètres et demi, seul de sa
# taille, coiffé d'une grande pierre plate en équilibre comme un chapeau ; de la mousse, des éboulis au pied.
# Origine : au sol, au milieu ; sa face est tournée vers +z.
import numpy as np

from fabrique.base import E, V, Ry, Rz
from fabrique.matieres import hexton, pierre
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('sentier_rocher', 'Le gros rocher', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(herbe=hexton('herbe', 1.5))
    P = lambda g, h, m=0.4: pierre(taille=0.6, mousse=m, haut=h, graine=g)
    o.forme(E('corps', None, V(0, 1.05, 0), V(1.45, 1.75, 1.2), R=Ry(0.4), paint=P(2.0, 2.0), maille=0.24, proxy='meuble'))
    o.forme(E('epaule', None, V(-0.85, 0.7, 0.25), V(0.95, 1.05, 0.9), R=Ry(-0.5), paint=P(5.0, 1.2), maille=0.24, proxy='meuble'))
    o.forme(E('flanc', None, V(0.95, 0.55, 0.1), V(0.8, 0.95, 0.95), R=Ry(0.9), paint=P(8.0, 1.0), maille=0.24, proxy='meuble'))
    o.forme(E('cou', None, V(0.1, 2.65, 0), V(0.7, 0.5, 0.65), paint=P(11.0, 9.0), maille=0.24))
    o.forme(E('chapeau', None, V(0.15, 3.2, 0.05), V(1.55, 0.42, 1.2), R=Rz(-0.1) @ Ry(0.3), paint=P(14.0, 3.3, 0.6), maille=0.24, proxy='meuble'))
    g = np.random.default_rng(5)
    for k in range(13):
        a = 2 * np.pi * k / 13 + g.uniform(-0.15, 0.15)
        r = 0.12 + 0.2 * g.random()
        o.forme(E(f'eboulis{k}', None, V(1.95 * np.cos(a), r * 0.4, 1.6 * np.sin(a)), V(r * 1.3, r, r), R=Ry(a), paint=pierre(taille=0.25, graine=20 + k), maille=0.24))
        if k % 3 == 0:
            o.forme(E(f'touffe{k}', None, V(1.7 * np.cos(a + 0.2), 0.08, 1.45 * np.sin(a + 0.2)), V(0.2, 0.13, 0.17), couleur=K['herbe'], maille=0.4))
    o.zone('rocher', (0, 1.7, 0), (1.6, 1.7, 1.2))
    return o
