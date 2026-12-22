# Le lointain du lieu de la hutte : les collines boisées en amont d'où descend la rivière, une petite
# cascade qui tombe d'un rocher dans le lac (son eau est posée par la page), et sur la droite, très loin, la
# montagne du Grand Sapin (la Grande Lanterne n'y est qu'un point : on la verra à la rive est).
# Origine : le repère du lieu ; tout est entre z = -18 et z = -45.
import numpy as np

from fabrique.base import Cy, E, V
from fabrique.matieres import hexton, lointain, ton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_lointain', 'Les collines en amont et la montagne', image=1024, mode='assemble', lisse=False)
    o.decor()
    def L(c, d):
        return '#%02X%02X%02X' % tuple(int(round(v * 255)) for v in lointain(c, d))
    # loin : deux tons par famille et la brume (règle des trois plans)
    K = o.couleurs(colline=L(ton('herbe', 1.8), 60), colline2=L(ton('herbe', 1.4), 60), bois=L(ton('sapin', 1.2), 60),
                   bois2=L(ton('feuillage', 1.5), 60), roche=hexton('pierre', 2.0), roche2=hexton('pierre', 1.4),
                   montagne=L(ton('pierre', 1.6), 160), neige=hexton('neige', 3), lanterne='#F6D66A')
    g = np.random.default_rng(12)
    # Les collines : de grands œufs à moitié enterrés, verts, couverts de bosquets.
    for i, (x, z, rx, ry) in enumerate(((-14, -26, 11, 4.5), (-2, -32, 12, 6.5), (13, -27, 10, 5), (24, -34, 12, 7), (-28, -34, 12, 7))):
        o.forme(E(f'colline{i}', None, V(x, -1.5, z), V(rx, ry, 6), couleur=K['colline'] if i % 2 else K['colline2'], maille=0.35))
        for k in range(9):
            a = g.uniform(-1.0, 1.0)
            px = x + a * rx * 0.8
            py = -1.5 + ry * np.sqrt(max(0.0, 1 - a * a)) * 0.92
            o.forme(E(f'bosquet{i}_{k}', None, V(px, py, z + 4.5), V(g.uniform(0.9, 1.6), g.uniform(0.8, 1.3), 0.9),
                      couleur=K['bois'] if k % 2 else K['bois2'], maille=0.22))
    # Le rocher de la cascade, au fond du lac (x ≈ 1,5, z ≈ -19) : l'eau en tombe de 2,2 m.
    o.forme(E('rocher', None, V(1.5, 0.6, -20.0), V(2.6, 2.0, 1.4), couleur=K['roche'], maille=0.45))
    o.forme(E('rocher2', None, V(3.7, 0.2, -19.6), V(1.4, 1.3, 1.0), couleur=K['roche2'], maille=0.4))
    o.forme(E('rocher3', None, V(-0.6, 0.1, -19.4), V(1.2, 1.1, 0.9), couleur=K['roche2'], maille=0.4))
    # La montagne du Grand Sapin, très loin à droite (dans la brume), sa neige, et la lanterne au sommet.
    o.forme(Cy('montagne', None, V(30, -2, -60), V(30, 22, -60), 14, 1.2, couleur=K['montagne'], cotes=9))
    o.forme(Cy('neige', None, V(30, 16.5, -60), V(30, 22.4, -60), 4.4, 1.0, couleur=K['neige'], cotes=9))
    o.forme(E('lanterne', None, V(30, 23.0, -60), V(0.45, 0.6, 0.45), couleur=K['lanterne'], maille=0.3))
    return o
