# Mesures communes au lieu de la berge aux saules et au radeau des écureuils (berge_*.py, lot RS de la rive est).
# Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
#
# Le lieu est dans le MONDE de la rivière (src/riviere-relief.ts) : en aval du pont du moulin, sur la rive ouest,
# là où la berge descend en pente douce jusqu'à une petite grève de galets sous les saules (src/berge-relief.ts).
# Le radeau : quatre troncs pareils couchés côte à côte en travers de deux rondins (le chantier), attachés par deux
# tours de corde (ou de lianes) ; on le pousse le long des rondins jusqu'à l'eau.
TRONC_L = 1.2               # longueur d'un tronc
TRONC_R = 0.085             # son rayon
PAS = 2 * TRONC_R + 0.006   # d'un tronc à l'autre, posés côte à côte
N = 4                       # le radeau : quatre troncs
LIENS = (-0.36, 0.36)       # où passent les deux tours d'attache, le long des troncs
RAIL = 0.07                 # le rayon d'un rondin du chantier
RAIL_H = 0.1                # le dessus des rondins (le dessous d'un tronc posé), au-dessus du sol du chantier


def x_tronc(k):
    """Le milieu du tronc k (1 à 4) en travers du chantier (x), de la berge (k = 1) vers l'eau (k = 4)."""
    return (k - (N + 1) / 2) * PAS
