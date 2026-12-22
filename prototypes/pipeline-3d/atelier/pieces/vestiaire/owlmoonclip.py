# Le croissant de lune : une pince posée entre les aigrettes, un croissant dressé, deux étoiles.
from fabrique.base import C, E, V
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, OR, etoile_relief, lune_relief, nuance, vers

COULEURS = ['jaune', 'argent', 'dore', 'ciel']


def decrire(p, c):
    a = Piece('owlmoonclip', p, 'tete', 'Croissant de lune', image=256, tris=2600, plusieurs=True)
    pied = p.sur_tete(0, 1.12, 1.0)
    F = vers(V(0, -0.1, 1))
    r = 0.072
    m = pied + F @ V(0.004, 0.95 * r, 0)
    a.forme(E('pince', 'head', pied + V(-0.012, 0, 0), V(0.036, 0.013, 0.02), couleur=nuance(c, -0.25)))
    lune_relief(a, 'lune', 'head', m, F, r, couleur=c)
    a.forme(E('coeur', 'head', m + F @ V(-0.4 * r, 0, 0), V(0.25 * r, 0.6 * r, 0.12 * r), R=F, couleur=c, proxy='corps', partie='head'))
    for nom, x, y, t, k in (('grande', 0.6, 0.42, 0.027, OR), ('petite', 0.52, -0.38, 0.018, BLANC)):
        e = m + F @ V(x * r, y * r, 0)
        etoile_relief(a, nom, 'head', e, F, t, couleur=k)
        a.forme(C('fil' + nom, 'head', m + F @ V(-0.25 * r, y * r * 0.9, 0), e, 0.0035, couleur=nuance(c, -0.25)))
    return a
