# Le chemin de poutres sur le barrage fini (voir _chemin.py) : Plume traverse dessus. Origine : celle du barrage.
from fabrique.ouvrage import Objet
from objets._chemin import CENTRES, HAUT_PIEUX, moitie, teintes


def decrire():
    o = Objet('barrage_chemin', 'Le chemin de poutres sur le barrage', image=512, mode='assemble', lisse=False)
    o.decor()
    K = teintes(o)
    for i, x in enumerate(CENTRES):
        moitie(o, f'moitie{i}_', x, HAUT_PIEUX, K)
    return o
