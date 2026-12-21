import numpy as np

from objets._grenier_bazar import toile


def decrire():
    # le coin du petit mur (en bas) et du toit (qui monte à 40°), sur le pignon du fond
    return toile('grenier_toile_toit', -1.45, 0.55, 0.3, 6)
