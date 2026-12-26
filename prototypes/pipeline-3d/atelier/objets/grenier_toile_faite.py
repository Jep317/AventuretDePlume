import numpy as np

from objets._grenier_bazar import toile


def decrire():
    # sous le faîtage, entre les deux pentes du toit, sur le pignon du fond
    return toile('grenier_toile_faite', -np.pi + 0.85, -0.85, 0.28, 6)
