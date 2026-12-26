# Place vivante : les deux paupières du chat roux, sur sa tête (accroche « paupieres »). Origine au milieu des yeux : les deux
# calottes tournent ensemble autour de z. Fabriquées fermées (il dort, un trait en sourire) ; la page les ouvre en les
# tournant vers le haut, où elles rentrent dans le front (src/chat.ts).
import numpy as np

from fabrique.base import E, V, hexa, sphere_mesh
from fabrique.ouvrage import Objet
from objets.place_chat import ROUX, doux, meler
from objets.place_chat_tete import ECART, RAYON


def decrire():
    o = Objet('place_chat_paupieres', 'Paupières du chat', image=128, mode='assemble', lisse=True)
    r = RAYON * 1.035
    v, f = sphere_mesh(24, 9, upto=1.85)
    v = np.stack([v[:, 1], -v[:, 0], v[:, 2]], axis=1) * r                # la calotte regarde +x
    for s in (-1, 1):
        def peint(P, s=s):
            y, z = P[:, 1] / r, P[:, 2] / r - ECART * s / r
            col = np.tile(hexa('#EBA05A'), (len(P), 1))
            return meler(col, '#4A2A1A', 1 - doux(np.abs(y + 0.36 - 0.5 * (z - 0.25 * s) ** 2), 0.045, 0.085))
        o.forme(E(f'pivot{s}', None, V(0, 0, ECART * s), V(0.004, 0.004, 0.004), couleur='#EFA765', maille=0.3))      # caché dans l'œil
        o.coque(f'paupiere{s}', None, v + V(0, 0, ECART * s), f, peint)
    return o
