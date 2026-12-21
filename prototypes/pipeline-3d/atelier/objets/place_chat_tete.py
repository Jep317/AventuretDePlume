# Place vivante : la tête du chat roux (accrochée au corps, accroche « tete ») ; origine au cou, elle
# regarde +x. Joues rondes, museau clair, oreilles pointues roses dedans, yeux fermés en fente (il dort),
# moustaches. La page la penche (dormir, lécher le poitrail).
import numpy as np

from fabrique.base import C, Cy, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_chat_tete', 'Tête du chat', image=256, mode='assemble', lisse=True)
    K = o.couleurs(roux='#E58E3C', rayure='#B9642A', clair='#F8E2C0', rose='#E9A0A0', nez='#C76B6B', oeil='#3B2A1E', blanc='#FFFFFF')

    def front(P):
        col = np.tile(K['roux'], (len(P), 1))
        col[(P[:, 1] > 0.075) & (np.abs(np.abs(P[:, 2]) - 0.018) < 0.007) & (P[:, 0] > 0.04)] = K['rayure']
        col[(P[:, 1] > 0.07) & (np.abs(P[:, 2]) < 0.006) & (P[:, 0] > 0.05)] = K['rayure']
        return col
    o.forme(E('tete', None, V(0.05, 0.05, 0), V(0.075, 0.068, 0.082), paint=front, maille=0.7))
    for s in (-1, 1):
        o.forme(E(f'joue{s}', None, V(0.085, 0.025, 0.04 * s), V(0.042, 0.035, 0.04), couleur=K['clair'], maille=0.5))
        a, b = V(0.04, 0.095, 0.045 * s), V(0.035, 0.155, 0.06 * s)
        o.forme(Cy(f'oreille{s}', None, a, b, 0.033, 0.003, couleur=K['roux'], cotes=8))
        o.forme(Cy(f'oreille_in{s}', None, a + V(0.008, 0.002, 0), b + V(0.006, -0.01, 0), 0.02, 0.002, couleur=K['rose'], cotes=8))
        o.forme(C(f'oeil{s}', None, V(0.112, 0.062, 0.028 * s), V(0.108, 0.058, 0.048 * s), 0.0045, couleur=K['oeil']))
        for k, dy in enumerate((-0.006, 0.004)):
            o.forme(C(f'moustache{s}{k}', None, V(0.12, 0.022 + dy, 0.03 * s), V(0.13, 0.018 + dy * 2, 0.11 * s), 0.0015, couleur=K['blanc']))
    o.forme(E('museau', None, V(0.115, 0.022, 0), V(0.03, 0.025, 0.04), couleur=K['clair'], maille=0.4))
    o.forme(E('nez', None, V(0.14, 0.04, 0), V(0.009, 0.007, 0.011), couleur=K['nez'], maille=0.3))
    o.forme(E('langue', None, V(0.128, 0.004, 0), V(0.012, 0.004, 0.009), couleur=K['rose'], maille=0.3))
    return o
