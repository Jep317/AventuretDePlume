# La halte de la rive est (lot RE) : le quai de bois au bord de la voie, au nord des rails (repère : _halte.py).
# Un plancher de planches sur des poteaux, une bordure peinte en blanc côté voie, une rampe à l'est qui descend
# vers le poteau indicateur et les chemins. Origine : le repère du lieu (le quai est posé en [0, 0]).
# Places : « plume » (au milieu, face à la voie), « longue-vue » (devant l'oculaire), « station » (devant le
# baromètre), « banc » (sous l'abri). Appui « quai » : le plancher.
import numpy as np

from fabrique.base import Bo, Rz, V
from fabrique.ouvrage import Objet

from objets._halte import QUAI_H, QUAI_X, QUAI_Z
from objets._quai import lattes


def decrire():
    o = Objet('halte_quai', 'Le quai de la halte', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#A47A4E', joint='#6E4E30', poteau='#5E4430', bord='#EDE6D6', pierre='#9C968C')
    x0, x1 = QUAI_X
    z0, z1 = QUAI_Z
    cx, cz, lx, lz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    o.forme(Bo('plancher', None, V(cx, QUAI_H - 0.025, cz), V(lx, 0.025, lz), paint=lattes(K['bois'], K['joint'], 0, 0.16, part=0.1)))
    # la bordure côté voie : une poutre peinte en blanc (on ne s'approche pas du bord)
    o.forme(Bo('bordure', None, V(cx, QUAI_H - 0.04, z1 - 0.04), V(lx, 0.045, 0.045), couleur=K['bord']))
    # le devant du quai (côté voie) : des planches verticales jusqu'au sol, et des poteaux
    o.forme(Bo('jupe', None, V(cx, (QUAI_H - 0.07) / 2, z1 - 0.03), V(lx - 0.02, (QUAI_H - 0.07) / 2 + 0.06, 0.02), paint=lattes(K['poteau'], K['joint'], 0, 0.14, part=0.12)))
    o.forme(Bo('jupe_fond', None, V(cx, (QUAI_H - 0.07) / 2, z0 + 0.03), V(lx - 0.02, (QUAI_H - 0.07) / 2 + 0.06, 0.02), paint=lattes(K['poteau'], K['joint'], 0, 0.14, part=0.12)))
    o.forme(Bo('jupe_ouest', None, V(x0 + 0.03, (QUAI_H - 0.07) / 2, cz), V(0.02, (QUAI_H - 0.07) / 2 + 0.06, lz - 0.02), couleur=K['poteau']))
    n = 7
    for i in range(n):
        x = x0 + 0.1 + i * (2 * lx - 0.2) / (n - 1)
        for z in (z0 + 0.06, z1 - 0.06):
            o.forme(Bo(f'poteau{i}_{z:.1f}', None, V(x, (QUAI_H - 0.05) / 2 - 0.05, z), V(0.05, (QUAI_H - 0.05) / 2 + 0.05, 0.05), couleur=K['poteau']))
    # la rampe à l'est : de la hauteur du quai au sol, sur 1,1 m, avec deux pierres au pied
    L = 1.1
    a = np.arctan2(QUAI_H, L)
    o.forme(Bo('rampe', None, V(x1 + L / 2, QUAI_H / 2 - 0.02, cz + 0.1), V(L / 2 / np.cos(a) + 0.02, 0.025, lz - 0.25),
               R=Rz(-a),
               paint=lattes(K['bois'], K['joint'], 2, 0.14, part=0.1)))
    for i, z in enumerate((z0 + 0.35, z1 - 0.15)):
        o.forme(Bo(f'pierre{i}', None, V(x1 + L + 0.08, 0.02, z), V(0.12, 0.05, 0.1), couleur=K['pierre']))
    o.appui('quai', QUAI_H, 2 * lx, 2 * lz, centre=(cx, cz))
    o.place('plume', (cx + 0.6, z1 - 0.45), 0.0)
    o.place('longue-vue', (0.35, z0 + 0.75), 3.1416)
    o.place('station', (-1.4, z0 + 0.8), 3.1416)
    o.place('banc', (-3.6, z0 + 0.7), 0.0)
    return o
