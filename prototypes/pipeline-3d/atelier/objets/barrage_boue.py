# Une motte de boue (lot T2, chantier du barrage : « boue entre ») : grasse, luisante, avec des brins d'herbe et des
# racines. Ce que l'on porte ; posée, c'est le rang de boue (barrage_rang_boue) qui apparaît dans le barrage.
# Origine au sol sous son milieu ; prise à deux mains par les côtés.
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('barrage_boue', 'Une motte de boue', image=256, mode='fondu', lisse=True, tris=1500)
    K = o.couleurs(boue=hexton('terre', 0.5), boue2=hexton('terre', 1.0), herbe=hexton('herbe', 1.2), racine=hexton('planche', 2.4))

    def peint(P):
        n = np.sin(P[:, 0] * 41 + np.sin(P[:, 2] * 37) * 1.5) + np.sin(P[:, 1] * 53 + P[:, 2] * 19)
        return np.where((n > 0.7)[:, None], K['boue2'], K['boue'])
    o.forme(E('motte', None, V(0, 0.085, 0), V(0.17, 0.09, 0.14), paint=peint, proxy='objet', partie='objet'))
    o.forme(E('bosse0', None, V(0.06, 0.13, 0.03), V(0.08, 0.06, 0.07), paint=peint))
    o.forme(E('bosse1', None, V(-0.07, 0.11, -0.04), V(0.07, 0.05, 0.08), paint=peint))
    rng = np.random.default_rng(9)
    for i in range(6):
        a = rng.uniform(0, 2 * np.pi)
        p = V(np.cos(a) * 0.1, 0.12 + rng.uniform(0, 0.04), np.sin(a) * 0.08)
        o.forme(C(f'brin{i}', None, p, p + V(np.cos(a) * 0.05, 0.07, np.sin(a) * 0.03), 0.005, couleur=K['herbe'] if i % 2 else K['racine'], maille=0.3))
    o.prise('cotes', 'deux-mains', centre=[0, 0.085, 0], ecart=0.34, largeur=0.34, hauteur=0.18, profondeur=0.28,
            mains=dict(L=dict(point=[-0.17, 0.085, 0], paume=[1, 0, 0]), R=dict(point=[0.17, 0.085, 0], paume=[-1, 0, 0])))
    o.info['pose'] = dict(hauteur=0.0)
    return o
