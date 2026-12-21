# Une des cinq planches du passage des piétons (lot PC, refaite au lot PF le 21/12) : toutes identiques, bois neuf
# et clair, sciées à la largeur du passage. C'est la planche à porter du lot PE (planche.py), en plus longue : Plume
# la porte seule, à deux ailes. Le prénom n'est pas peint : étiquette vierge « nom » où le jeu écrit à la craie
# (écriture attachée, texte des fiches). Repère de planche.py : x la longueur, origine au milieu du dessous.
# Posée sur le pont : prises « place.N » de pont.py, la longueur en travers du passage.
from objets.pont import EP, PASSE0, PASSE1, SLOT
from objets.planche import planche

LONG = PASSE1 - PASSE0 - 0.04
LARGE = SLOT - 0.012


def decrire():
    return planche('pont_planche', 'Une planche du passage', long=LONG, large=LARGE, ep=EP * 0.7, bois='#DDB882', veine='#C39760', tranche='#B88A55')
