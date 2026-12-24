# Dehors, par la porte entrouverte, la nuit de guet (lot ED1) : le fond de la nuit claire, tout près du mur (il cache le
# jour peint derrière la porte dans poste.py), avec juste une bande d'herbe.
from objets.qg_dehors_nuit import decrire as nuit


def decrire():
    return nuit('qg_dehors_guet_porte', 'Dehors, une nuit claire (porte)', calme=True, herbe=0.24)
