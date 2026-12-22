# Le muret de pierres sèches du côté gauche de la terrasse de l'enclos, au bord du ruisseau (lot MA ; commun : _muret.py).
# 6,1 m ; il s'enfonce dans la pente vers le fond.
from objets._muret import muret


def decrire():
    return muret('alpage_muret_cote', 'Le muret de la terrasse (côté)', 6.1, graine=5)
