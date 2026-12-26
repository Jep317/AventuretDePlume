# Deux poutres de la dispute liées côte à côte (voir _chemin.py) : ce que deux castors poussent dans l'eau puis hissent
# sur le barrage fini. Le long de x, origine au milieu du dessous.
from fabrique.ouvrage import Objet
from objets._chemin import moitie, teintes


def decrire():
    o = Objet('barrage_chemin_moitie', 'Deux poutres du vieux pont, liées', image=512, mode='assemble', lisse=False)
    moitie(o, 'poutre', 0.0, 0.0, teintes(o))
    o.info['pose'] = dict(hauteur=0.0)
    return o
