# Le muret bas au bord sud du plateau du sommet (lot FD1 ; commun : _muret.py). On regarde l'île par-dessus. 2,4 m.
from objets._muret import muret


def decrire():
    return muret('sommet_muret', 'Le muret du sommet', 2.4, graine=8, haut=0.36, n_assises=2)
