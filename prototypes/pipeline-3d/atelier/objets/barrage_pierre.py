# Une pierre plate de la rivière (lot T2, chantier du barrage : « pierres devant ») : grise, lisse, un peu de mousse
# sur un bord. Ce que l'on porte ; posée, c'est le rang de pierres (barrage_rang_pierres) qui apparaît devant le barrage.
# Origine au sol sous son milieu ; prise à deux mains par les côtés.
import numpy as np

from fabrique.base import E, V
from fabrique.matieres import hexton, pierre
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('barrage_pierre', 'Une pierre plate', image=256, mode='fondu', lisse=True, tris=1200)
    K = o.couleurs(mousse=hexton('herbe', 0.8))
    base = pierre(0.12)

    def peint(P):
        col = base(P)
        col[(P[:, 0] > 0.12) & (P[:, 1] > 0.05)] = K['mousse']
        return col
    o.forme(E('pierre', None, V(0, 0.045, 0), V(0.19, 0.045, 0.15), paint=peint, proxy='objet', partie='objet'))
    o.forme(E('dessus', None, V(-0.03, 0.07, 0.01), V(0.13, 0.03, 0.1), paint=peint))
    o.prise('cotes', 'deux-mains', centre=[0, 0.045, 0], ecart=0.38, largeur=0.38, hauteur=0.09, profondeur=0.3,
            mains=dict(L=dict(point=[-0.19, 0.045, 0], paume=[1, 0, 0]), R=dict(point=[0.19, 0.045, 0], paume=[-1, 0, 0])))
    o.info['pose'] = dict(hauteur=0.0)
    return o
