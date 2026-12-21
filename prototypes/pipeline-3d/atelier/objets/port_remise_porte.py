# La porte de la vieille remise du port (lot TQ) : un battant de planches avec une écharpe en Z et deux pentures.
# Origine au gond, en bas ; le battant va vers +x (fermé) : la page le tourne autour de y pour l'ouvrir ou le faire
# claquer dans le vent (accroche « porte » de port_remise).
import numpy as np

from fabrique.base import Bo, V, Rz
from fabrique.ouvrage import Objet
from objets._port import PORTE_H, PORTE_L


def decrire():
    o = Objet('port_remise_porte', 'La porte de la remise', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#7E7A6C', joint='#4E4A40', echarpe='#6A6456', fer='#3D4148')
    l, h = PORTE_L - 0.01, PORTE_H - 0.01
    o.forme(Bo('battant', None, V(l / 2, h / 2, 0.01), V(l / 2, h / 2, 0.012),
               paint=lambda P: np.where((((P[:, 0]) / 0.075) % 1 < 0.1)[:, None], K['joint'], K['bois'])))
    for k, y in enumerate((0.09, h - 0.09)):
        o.forme(Bo(f'traverse{k}', None, V(l / 2, y, 0.026), V(l / 2 - 0.02, 0.025, 0.006), couleur=K['echarpe']))
        o.forme(Bo(f'penture{k}', None, V(0.1, y, 0.034), V(0.1, 0.01, 0.003), couleur=K['fer']))
    a = np.arctan2(h - 0.18, l - 0.04)
    o.forme(Bo('echarpe', None, V(l / 2, h / 2, 0.026), V(np.hypot(l - 0.04, h - 0.18) / 2, 0.022, 0.006), R=Rz(a), couleur=K['echarpe']))
    o.forme(Bo('poignee', None, V(l - 0.05, h * 0.5, 0.04), V(0.008, 0.04, 0.008), couleur=K['fer']))
    return o
