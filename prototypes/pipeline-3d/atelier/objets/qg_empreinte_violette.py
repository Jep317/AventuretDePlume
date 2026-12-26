# L'empreinte violette laissée par la patte sortie du plancher (lot ED1) : une paume ronde et cinq longs doigts de taupe, à
# l'encre de mûre, à plat sur les planches. Origine au milieu ; les doigts vers +z.
import numpy as np

from fabrique.base import E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('qg_empreinte_violette', 'Empreinte de patte violette', image=256, mode='assemble', lisse=True)
    K = o.couleurs(encre='#6B3FA0', claire='#8A5FBF')
    o.decor()

    def peint(P):
        return np.where((np.sin(P[:, 0] * 420) * np.sin(P[:, 2] * 380) > 0.72)[:, None], K['claire'], K['encre'])
    o.forme(E('paume', None, V(0, 0, 0), V(0.034, 0.0014, 0.028), paint=peint, maille=0.4))
    for i, a in enumerate(np.linspace(-1.05, 1.05, 5)):
        d = V(np.sin(a), 0, np.cos(a))
        R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
        o.forme(E(f'doigt{i}', None, d * 0.05 + V(0, 0, 0.002), V(0.0085, 0.0014, 0.02), R=R, paint=peint, maille=0.4))
        o.forme(E(f'griffe{i}', None, d * 0.079 + V(0, 0, 0.002), V(0.0035, 0.0012, 0.0075), R=R, paint=peint, maille=0.4))
    # deux gouttes tombées à côté
    for i, (x, z, r) in enumerate(((0.062, -0.02, 0.007), (0.075, -0.034, 0.004))):
        o.forme(E(f'goutte{i}', None, V(x, 0, z), V(r, 0.0014, r), couleur=K['encre'], maille=0.4))
    return o
