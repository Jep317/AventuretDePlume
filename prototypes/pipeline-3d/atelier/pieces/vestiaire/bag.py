# Le sac à dos : le petit sac du vestiaire d'essai (pieces/sac_dos.py), à la taille du dos, dans les couleurs du jeu.
from fabrique.base import hexa
from pieces import sac_dos
from pieces.vestiaire._jeu import nuance

COULEURS = ['rouge', 'bleu', 'vert', 'orange', 'rose']


def decrire(p, c):
    return sac_dos.decrire(p, ident='bag', nom='Sac à dos', taille=1.45, marge=0.014, large=1.5, jusque=1.12, boucle=True,
                           teintes=dict(sac=hexa(c), fonce=nuance(c, -0.18), sangle=nuance(c, -0.3), boucle=hexa('#F3D27A')))
