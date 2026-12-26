# La boue tassée entre les fagots (« boue entre ») : elle bouche les jours entre les branches et coiffe le rang de
# fagots ; c'est elle qui rend le barrage étanche. Origine : celle du barrage.
import numpy as np

from fabrique.base import E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._hutte import DESSUS_BOUE, DESSUS_FAGOTS, RANG_H, RIV


def decrire():
    o = Objet('barrage_rang_boue', 'La boue tassée du barrage', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(boue='#4A3122', boue2='#5E4030', herbe=hexton('herbe', 1.2))

    def peint(P):
        n = np.sin(P[:, 0] * 17 + P[:, 2] * 9) + 0.5 * np.sin(P[:, 0] * 43)
        return np.where((n > 0.5)[:, None], K['boue2'], K['boue'])
    rng = np.random.default_rng(13)
    x = -RIV - 0.25
    i = 0
    while x < RIV + 0.25:
        lx = rng.uniform(0.35, 0.55)
        # entre les deux rangées de fagots (z = ±0.11) : une bande de boue qui remplit les creux…
        o.forme(E(f'entre{i}', None, V(x + lx / 2, DESSUS_FAGOTS - RANG_H / 2, 0), V(lx / 2 + 0.05, RANG_H / 2 + 0.01, 0.1), paint=peint, maille=0.4))
        # … et déborde au-dessus en paquets tassés à la patte
        o.forme(E(f'coiffe{i}', None, V(x + lx / 2, DESSUS_BOUE - 0.05, rng.uniform(-0.04, 0.02)), V(lx / 2 + 0.04, 0.05, 0.17), paint=peint, maille=0.4))
        x += lx
        i += 1
    o.info['luisant'] = 0.4            # encore mouillée, comme sur la feuille (barrage_boue)
    return o
