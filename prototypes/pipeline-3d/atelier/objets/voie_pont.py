# Un petit pont de pierre pour la voie du petit train, là où elle passe un ruisseau (près du moulin). Voir _pont_voute.py.
from fabrique.ouvrage import Objet
from objets._pont_voute import pont_voute
from objets.pont import VOIE_Z


def decrire():
    o = Objet('voie_pont', 'Le petit pont de la voie', image=512, mode='assemble', lisse=False)
    o.decor()
    pont_voute(o, VOIE_Z - 1.05, VOIE_Z + 1.05)
    return o
