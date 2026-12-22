# Les lunettes lunes : la monture ronde du jeu, un croissant à un coin, une étoile à l'autre.
from fabrique.base import V
from pieces import lunettes
from pieces.vestiaire._jeu import OR, etoile_relief, lune_relief, vers

COULEURS = ['violet', 'marine', 'argent', 'rose']


def decrire(p, c):
    a = lunettes.decrire(p, ident='owlmoonglasses', monture=c, epais=0.12, lacets=(0.95, 1.1, 1.25))
    a.nom, a.image = 'Lunettes lunes', 256
    next(iter(a.morceaux.values()))['tris'] = 3200
    for nom, s in (('L', 1), ('R', -1)):
        q = a.part('cerclage' + nom)
        F = vers(q.R[:, 1], p.info['ancres']['yeux']['haut' + nom])
        m = q.c + F @ V(s * 0.92 * q.M, 0.86 * q.M, 0.008)
        if s > 0:
            etoile_relief(a, 'etoile', 'head', m, F, 0.036, couleur=OR)
        else:
            lune_relief(a, 'lune', 'head', m + F @ V(-0.004, 0, 0), F, 0.036, epais=0.5, couleur=OR)
    return a
