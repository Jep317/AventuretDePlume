# Le muret de pierres sèches devant la terrasse de l'enclos (lot MA ; commun : _muret.py). 8,1 m.
from objets._muret import muret


def decrire():
    return muret('alpage_muret_devant', 'Le muret de la terrasse (devant)', 8.1, graine=3)
