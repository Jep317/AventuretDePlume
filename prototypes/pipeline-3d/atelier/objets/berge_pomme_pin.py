# Farce de la rivière (lot F3) : une pomme de pin pendue sous la branche basse d'un sapin ; quand on la touche,
# elle tombe, rebondit, roule un peu, puis repousse à sa branche. Origine en haut (sa queue, sous la branche).
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
import numpy as np


def decrire():
    o = Objet('berge_pomme_pin', 'Une pomme de pin', image=64, mode='assemble', lisse=True)
    K = o.couleurs(ecaille='#8A5E36', bord='#B48450', coeur='#5A3C22', queue='#4E3A26')
    o.forme(C('queue', None, V(0, 0.0, 0), V(0, -0.025, 0), 0.006, couleur=K['queue'], maille=0.3))
    o.forme(E('coeur', None, V(0, -0.075, 0), V(0.03, 0.055, 0.03), couleur=K['coeur'], maille=0.4))
    # Les écailles en rangs qui se chevauchent, du haut vers le bas.
    for r in range(6):
        y = -0.035 - r * 0.016
        ray = 0.03 + 0.012 * np.sin((r + 0.5) / 6 * np.pi)
        for k in range(7):
            a = k / 7 * 2 * np.pi + r * 0.45
            o.forme(E(f'ecaille{r}_{k}', None, V(np.cos(a) * ray, y, np.sin(a) * ray), V(0.014, 0.009, 0.014), couleur=(K['ecaille'], K['bord'])[(r + k) % 2], maille=0.25))
    return o
