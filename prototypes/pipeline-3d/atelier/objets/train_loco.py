# La locomotive du petit train, seule : la page du petit train (train.html) y accroche des wagons à plaque.
# Elle va vers +x, origine au milieu, au niveau du dessus des rails (comme petit_train.py). Accroche : la cheminée (la fumée).
from fabrique.ouvrage import Objet
from objets.petit_train import couleurs, locomotive


def decrire():
    o = Objet('train_loco', 'La locomotive', image=1024, mode='assemble', lisse=False)
    o.decor()
    locomotive(o, couleurs(o))
    o.accroche('cheminee', (0.75, 1.4, 0))
    return o
