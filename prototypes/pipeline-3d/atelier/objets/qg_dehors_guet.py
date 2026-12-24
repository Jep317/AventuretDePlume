# Dehors, par la fenêtre, la nuit de guet (lot ED1, chapitre « Qui écrit en violet ? ») : le même village que la nuit de la
# tempête (qg_dehors_nuit), sous un ciel clair plein d'étoiles.
from objets.qg_dehors_nuit import decrire as nuit


def decrire():
    return nuit('qg_dehors_guet', 'Dehors, une nuit claire (fenêtre)', calme=True)
