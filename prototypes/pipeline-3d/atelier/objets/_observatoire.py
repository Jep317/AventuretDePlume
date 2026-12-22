# Repères de l'observatoire du professeur Anatole (lot MO du chapitre « Là-haut », 22/12), communs à ses objets et à
# la page (src/observatoire-relief.ts reprend les mêmes nombres). Le « _ » : ce n'est pas un objet.
# Repère du lieu (montagne.observatoire) : la terrasse au sommet de la colline, y = 0 ; la caméra regarde depuis le
# sud (+z), l'escalier monte du sud ; la tour au fond (nord), la maison basse accolée à l'ouest (comme
# halte_observatoire, vu de la halte), la Grande Lanterne au nord-nord-est. Plume mesure 0,9 m (ses yeux à 0,7 m).
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx, Rz
from fabrique.matieres import planche, ton

TOUR_R = 1.7               # le rayon de la tour (comme vue de la halte)
TOUR_H = 4.2               # le haut du mur, sous la corniche
DOME_Y = 4.4               # le centre du dôme (le dessus de la corniche)
DOME_R = 1.75
FENTE = 0.3                # la demi-largeur de la fente du dôme
MIROIR_R = 0.42            # le rayon d'un grand miroir
MIROIR_Y = 0.78            # la hauteur de son centre
MIROIR_PENCHE = 0.35       # penché en arrière (rad) : il regarde le ciel au-dessus de la montagne


def miroir(o, fele=False):
    """Un grand miroir rond sur son chevalet de bois (observatoire_miroir, observatoire_miroir_fele). Il regarde +z,
    penché en arrière. Fêlé : trois grandes fêlures sombres et un morceau parti (rien de fin : la forme le dit)."""
    K = o.couleurs(verre='#DCE7EC', reflet='#F4F8FA', fer='#3D4148', felure='#3A4148', dos='#5B5650')
    bois = planche((0, 1, 0))
    R = Rx(-MIROIR_PENCHE)
    c = np.array([0, MIROIR_Y, 0.0])
    # Le chevalet : deux montants devant, une jambe de force derrière, une traverse.
    for s in (-1, 1):
        o.forme(Bo(f'montant{s}', None, V(s * 0.32, 0.42, 0.06), V(0.03, 0.44, 0.03), R=Rx(-0.12), paint=bois))
    o.forme(Cy('jambe', None, V(0, 0.95, -0.12), V(0, 0.0, -0.55), 0.028, paint=bois, cotes=8))
    o.forme(Bo('traverse', None, V(0, 0.3, 0.02), V(0.34, 0.025, 0.025), paint=bois))
    # Le cadre et le miroir (un disque épais : la face regarde +z puis penche).
    o.forme(Cy('cadre', None, V(*c), V(*(c + R @ np.array([0, 0, -0.05]))), MIROIR_R + 0.05, R=None, paint=planche((1, 0, 0)), cotes=36))
    face = c + R @ np.array([0, 0, 0.012])

    def vitre(P):
        col = np.tile(K['verre'], (len(P), 1))
        Q = (P - face) @ R            # dans le repère du miroir
        col[(Q[:, 0] + Q[:, 1] * 0.6 > 0.05) & (Q[:, 0] + Q[:, 1] * 0.6 < 0.16)] = K['reflet']
        if fele:
            x, y = Q[:, 0], Q[:, 1]
            for a in (0.4, 2.3, 4.1):
                d = np.abs(np.sin(a) * (x + 0.08) - np.cos(a) * (y - 0.1))
                sens = (np.cos(a) * (x + 0.08) + np.sin(a) * (y - 0.1)) > 0
                col[(d < 0.012) & sens] = K['felure']
            col[(x > 0.12) & (y < -0.12) & (x - y > 0.42)] = K['dos']        # un morceau parti
        return col
    o.forme(Cy('miroir', None, V(*(c + R @ np.array([0, 0, -0.01]))), V(*face), MIROIR_R, paint=vitre, cotes=36))
    for s in (-1, 1):
        o.forme(E(f'vis{s}', None, V(*(c + R @ np.array([s * (MIROIR_R + 0.03), 0, 0.02]))), V(0.018, 0.018, 0.012), couleur=K['fer'], maille=0.3))
    o.zone('miroir', [0, MIROIR_Y, 0.0], [MIROIR_R + 0.06, MIROIR_R + 0.08, 0.15])
