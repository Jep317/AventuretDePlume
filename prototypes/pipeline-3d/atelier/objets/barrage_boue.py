# De la boue, sur une feuille de nénuphar (chantier du barrage : « boue entre »). Refaite le 22/12 : la première, une
# motte ronde et mate, se prenait pour un caillou (Jérémie), à côté de la pierre du même défi. Ce qui fait la boue : un
# tas mou qui s'affaisse et s'étale, luisant (`luisant`, src/rendu.ts), bien plus sombre que la pierre, des coulures qui
# débordent de la feuille, l'empreinte d'une patte dessus. La feuille la porte sur l'eau : Brindille la pousse.
# Ce que l'on porte ; posée, c'est le rang de boue (barrage_rang_boue) qui apparaît dans le barrage.
# Origine sous le milieu de la feuille ; prise à deux mains par les côtés.
import numpy as np

from fabrique.base import C, Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet

FEUILLE = 0.31


def decrire():
    o = Objet('barrage_boue', 'De la boue sur une feuille', image=256, mode='assemble', lisse=True, tris=3000)
    K = o.couleurs(boue='#4A3122', creux='#33211A', clair='#5E4030', feuille='#4F8A3C', nervure='#79AE5A', racine=hexton('planche', 2.4))
    o.forme(Cy('feuille', None, V(0, 0.0, 0), V(0, 0.016, 0), FEUILLE, FEUILLE * 0.96, couleur=K['feuille'], cotes=18, proxy='objet', partie='objet'))
    for i in range(9):
        a = i / 9 * 2 * np.pi
        o.forme(C(f'nervure{i}', None, V(np.cos(a) * 0.1, 0.017, np.sin(a) * 0.1), V(np.cos(a) * FEUILLE * 0.93, 0.017, np.sin(a) * FEUILLE * 0.93), 0.004, couleur=K['nervure'], maille=0.3))

    def peint(P):
        # de grandes taches douces : la boue plus claire où elle sèche, plus sombre dans les creux
        n = np.sin(P[:, 0] * 23 + np.sin(P[:, 2] * 17) * 1.4) + np.sin(P[:, 2] * 21 + P[:, 1] * 30)
        return np.where((n > 1.2)[:, None], K['clair'], K['boue'])
    # le tas affaissé, en trois nappes de moins en moins larges, de travers
    for i, (x, y, z, rx, ry, rz) in enumerate(((0, 0.03, 0, 0.235, 0.045, 0.215), (0.02, 0.072, -0.012, 0.165, 0.05, 0.15), (-0.012, 0.118, 0.01, 0.092, 0.042, 0.085))):
        o.forme(E(f'tas{i}', None, V(x, y, z), V(rx, ry, rz), paint=peint, maille=0.2, proxy='objet' if i < 2 else None, partie='objet' if i < 2 else None))
    # les coulures : des langues épaisses qui débordent de la feuille et pendent, une goutte au bout
    for i, (a, l) in enumerate(((0.35, 0.31), (1.5, 0.335), (2.5, 0.3), (3.7, 0.33), (4.9, 0.34), (5.6, 0.29))):
        d = V(np.cos(a), 0, np.sin(a))
        p, q = d * 0.13 + V(0, 0.045, 0), d * l + V(0, 0.022, 0)
        o.forme(C(f'coulure{i}', None, p, q, 0.036, 0.026, paint=peint, maille=0.25))
        o.forme(E(f'goutte{i}', None, q + V(0, -0.02, 0), V(0.03, 0.038, 0.03), paint=peint, maille=0.25))
    # l'empreinte d'une patte de castor, enfoncée sur le devant : la paume et cinq doigts
    o.forme(E('paume', None, V(0.075, 0.108, 0.085), V(0.03, 0.012, 0.028), couleur=K['creux'], maille=0.25))
    for i, a in enumerate(np.linspace(-0.9, 0.9, 5)):
        o.forme(E(f'doigt{i}', None, V(0.075 + np.sin(a) * 0.05, 0.1 - np.cos(a) * 0.018, 0.092 + np.cos(a) * 0.045), V(0.009, 0.01, 0.014), couleur=K['creux'], maille=0.25))
    # deux petites racines qui sortent, couchées dans la boue
    for i, (a, h) in enumerate(((2.2, 0.1), (4.3, 0.085))):
        p = V(np.cos(a) * 0.09, h, np.sin(a) * 0.08)
        o.forme(C(f'racine{i}', None, p, p + V(np.cos(a) * 0.1, 0.012, np.sin(a) * 0.08), 0.006, couleur=K['racine'], maille=0.3))
    o.prise('cotes', 'deux-mains', centre=[0, 0.02, 0], ecart=2 * FEUILLE, largeur=2 * FEUILLE, hauteur=0.05, profondeur=0.28,
            mains=dict(L=dict(point=[-FEUILLE, 0.01, 0], paume=[1, 0, 0]), R=dict(point=[FEUILLE, 0.01, 0], paume=[-1, 0, 0])))
    o.info['pose'] = dict(hauteur=0.0)
    o.info['luisant'] = 0.24
    return o
