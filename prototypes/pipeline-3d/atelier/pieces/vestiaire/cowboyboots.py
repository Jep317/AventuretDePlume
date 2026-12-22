# Les bottes de cow-boy : une pointe effilée, un talon de bois, une tige évasée bordée, des
# surpiqûres claires et une étoile dorée sur le côté.
import numpy as np

from fabrique.base import SIDES, C, Cy, T, V, Yu
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import OR, etoile, nuance, pied_chausse, tige, vers

COULEURS = ['marron', 'noir', 'rouge', 'blanc']


def decrire(p, c):
    a = Piece('cowboyboots', p, 'pieds', 'Bottes de cow-boy', image=512, tris=5200, plusieurs=True)
    pd = p.info['ancres']['pieds']
    w, long, h = pd['largeur'], pd['longueur'], pd['hauteur']
    bois = nuance(c, -0.45)
    fil = nuance(c, 0.55) if sum(nuance(c, 0)) < 2.4 else nuance('#9A5B2E', 0.2)      # sur le blanc, un fil brun
    for nom, s in SIDES:
        an = pd['cheville' + nom]
        cote = an + V(s * 0.8 * w, 0.082 - an[1], 0.1 * long)
        F = vers(V(s, 0, 0))

        def cuir(P, an=an, cote=cote, F=F, s=s):
            q = P - an
            col = np.tile(nuance(c, 0), (len(P), 1))
            y, z = P[:, 1], q[:, 2]
            for k in (0.0, 0.011):                                 # deux piqûres en flamme sur le cou-de-pied
                haut = 0.052 + k + 0.016 * np.cos(np.clip(q[:, 0] / (0.75 * w), -1, 1) * 2 * np.pi)
                col[(np.abs(y - haut) < 0.0016) & (z > 0.42 * long)] = fil
            col[(np.abs(z - 0.98 * long - 0.012 * np.cos(q[:, 0] / w * np.pi)) < 0.0017) & (y > 0.014)] = fil      # le bout
            col[etoile(P, cote, F, 0.024, fond=0.03)] = OR
            col[y < 0.013] = bois
            return col
        pied = pied_chausse(a, p, nom, cuir, c, bois)
        a.forme(C('effile' + nom, 'foot' + nom, V(an[0], 0.034, an[2] + 0.68 * long), V(an[0], 0.021, an[2] + 1.24 * long), 0.053, 0.02, plat=0.6, face=Yu, paint=cuir, couleur=c))
        a.forme(Cy('bloc' + nom, 'foot' + nom, V(an[0], 0.0, an[2] - 0.13 * long), V(an[0], 0.024, an[2] - 0.13 * long), 0.034, 0.041, couleur=bois))
        t, haut, r, R = tige(a, p, nom, cuir, c, large=0.76, evase=1.1)
        a.forme(T('bord' + nom, 'shin' + nom, haut, r, 0.0085, R=R, couleur=nuance(c, -0.25)))
        a.tasser([q + nom for q in pd['tasse']], pied + [t])
    return a
