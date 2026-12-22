# Les lunettes rondes : la monture du vestiaire d'essai (pieces/lunettes.py), plus épaisse, dans les couleurs du jeu.
from pieces import lunettes

COULEURS = ['marine', 'rouge', 'vert', 'marron', 'rose']


def decrire(p, c):
    return lunettes.decrire(p, ident='glasses', monture=c, epais=0.115, lacets=(0.95, 1.1, 1.25))
