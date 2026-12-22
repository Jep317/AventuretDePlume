# La branche : Plume la tient dans ses doigts, comme un oiseau perché. Chaque patte serre sa moitié : debout, on voit une
# seule branche ; en marchant, les deux moitiés suivent les pattes.
import numpy as np

from fabrique.base import SIDES, C, E, V, bruit, hexa, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance, vers

COULEURS = ['vert', 'rose', 'orange', 'jaune']


def decrire(p, c):
    a = Piece('owlbranch', p, 'pieds', 'Branche', image=512, tris=3400, plusieurs=True)
    pd = p.info['ancres']['pieds']

    def ecorce(P):
        k = 0.8 + 0.4 * bruit(P, V(0.03, 0.005, 0.005))
        return np.clip(hexa('#8A5A33') * k[:, None], 0, 1)
    for nom, s in SIDES:
        an, os_ = pd['cheville' + nom], 'foot' + nom
        pt = lambda x, y, z: V(s * x, y, an[2] + z)
        fil = [(0.026, 0.021, 0.041, 0.0195), (0.06, 0.0205, 0.045, 0.019), (0.12, 0.021, 0.046, 0.0185), (0.18, 0.023, 0.04, 0.0165), (0.235, 0.03, 0.03, 0.012)]
        for i in range(4):
            (x0, y0, z0, r0), (x1, y1, z1, r1) = fil[i], fil[i + 1]
            a.forme(C(f'bois{i}{nom}', os_, pt(x0, y0, z0), pt(x1, y1, z1), r0, r1, paint=ecorce, couleur=hexa('#8A5A33')))
        a.forme(E('noeud' + nom, os_, pt(0.15, 0.036, 0.044), V(0.012, 0.008, 0.011), paint=ecorce, couleur=hexa('#8A5A33')))
        # Un rameau et ses feuilles : plus long d'un côté.
        bout = pt(0.225, 0.088, 0.045) if s > 0 else pt(0.215, 0.062, 0.06)
        a.forme(C('rameau' + nom, os_, pt(0.17, 0.025, 0.04), bout, 0.0085, 0.005, paint=ecorce, couleur=hexa('#8A5A33')))
        feuilles = [(bout, V(0.4 * s, 1, 0.1), 1.0), (bout, V(s, 0.35, 0.3), 0.9), (pt(0.236, 0.031, 0.03), V(s, 0.35, -0.1), 1.0)] + ([(pt(0.2, 0.058, 0.043), V(-0.5 * s, 1, 0.3), 0.85)] if s > 0 else [])
        for i, (b, d, k) in enumerate(feuilles):
            d = unit(d)
            F = vers(V(0, 0.35, 1), d)
            m = b + F[:, 1] * 0.026 * k

            def limbe(P, m=m, F=F, k=k):
                q = (P - m) @ F
                col = np.tile(nuance(c, 0), (len(P), 1))
                col[(np.abs(q[:, 0]) < 0.0017) | (np.abs(((q[:, 1] - np.abs(q[:, 0])) % 0.012) - 0.006) < 0.0009)] = nuance(c, -0.22)
                return col
            a.forme(E(f'feuille{i}{nom}', os_, m, V(0.0165 * k, 0.031 * k, 0.0055), R=F, paint=limbe, couleur=c))
    return a
