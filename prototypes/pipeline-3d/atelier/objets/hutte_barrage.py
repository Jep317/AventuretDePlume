# Le barrage des castors, état « ouvert » : ce qui est déjà là avant que Plume aide Firmin. Un seuil de grosses
# pierres au fond de la rivière, deux rangées de pieux plantés (on y glissera les crans de fagots), et les deux
# bouts ancrés dans les berges par un amas de branches et de boue. L'eau passe par-dessus les pierres.
# Les crans (hutte_cran, hutte_cran_bout) et la passe (hutte_passe) se posent par-dessus, au même endroit.
# Origine : au milieu du barrage, en haut des berges (y = 0). Le barrage va le long de x.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V, Rz
from fabrique.ouvrage import Objet
from objets._hutte import FOND, RIV, SEUIL, CRAN, branchages

PIEUX_Z = (-0.17, 0.17)


def decrire():
    o = Objet('hutte_barrage', 'Le barrage des castors (ouvert)', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#8C8A80', pierre2='#A3A094', mousse='#5E7A3C', pieu='#6B5236', tete='#C9B386',
                   boue='#5A4430', branche='#8A6E48', sombre='#3E2E20')
    rng = np.random.default_rng(3)

    def pierre(P):
        col = np.tile(K['pierre'], (len(P), 1))
        col[(np.sin(P[:, 0] * 23) + np.sin(P[:, 2] * 19 + P[:, 1] * 11)) > 1.1] = K['pierre2']
        col[P[:, 1] > SEUIL - 0.03] = K['mousse']
        return col
    # Le seuil : une rangée de grosses pierres d'une berge à l'autre, sur deux rangs.
    x = -RIV - 0.2
    n = 0
    while x < RIV + 0.2:
        r = rng.uniform(0.2, 0.3)
        for k, dz in enumerate((-0.12, 0.16)):
            h = (SEUIL - FOND) / 2 + rng.uniform(-0.02, 0.06) - k * 0.03
            o.forme(E(f'pierre{n}_{k}', None, V(x + rng.uniform(-0.05, 0.05), FOND + h * 0.95, dz), V(r, h, rng.uniform(0.2, 0.26)),
                      paint=pierre, maille=0.35))
        x += r * 1.6
        n += 1
    # Les pieux : deux rangées, un tous les 55 cm ; ils dépassent du haut du barrage fini.
    for i, x in enumerate(np.arange(-RIV + 0.05, RIV, 0.55)):
        for j, z in enumerate(PIEUX_Z):
            haut = SEUIL + 3 * CRAN + 0.12 + rng.uniform(-0.04, 0.06)
            a, b = V(x, FOND, z), V(x + rng.uniform(-0.03, 0.03), haut, z + rng.uniform(-0.02, 0.02))
            o.forme(Cy(f'pieu{i}_{j}', None, a, b, 0.045, couleur=K['pieu'], cotes=8))
            o.forme(Cy(f'pieu{i}_{j}_t', None, b, b + V(0, 0.015, 0), 0.045, 0.03, couleur=K['tete'], cotes=8))
    # Les deux bouts, ancrés dans les berges : un amas de branches et de boue qui monte jusqu'au haut de la berge.
    br = branchages(K['boue'], K['branche'], K['sombre'])
    for s in (-1, 1):
        o.forme(E(f'ancre{s}', None, V(s * (RIV + 0.25), -0.3, 0), V(0.75, 0.42, 0.5), paint=br, maille=0.4))
        for k in range(6):
            a = V(s * (RIV + rng.uniform(-0.2, 0.5)), rng.uniform(-0.35, 0.05), rng.uniform(-0.4, 0.4))
            b = a + V(-s * rng.uniform(0.3, 0.6), rng.uniform(-0.1, 0.15), rng.uniform(-0.2, 0.2))
            o.forme(C(f'ancre{s}_br{k}', None, a, b, 0.022, couleur=K['branche'], maille=0.3))
    return o
