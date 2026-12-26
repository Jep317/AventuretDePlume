# L'enclos de l'alpage au matin d'après la tempête, les bêtes pas rentrées (lot MA, état « matin-abime ») : la clôture
# couchée d'un côté, des piquets penchés, la barrière arrachée par terre devant (commun : _enclos.py).
from objets._enclos import enclos


def decrire():
    return enclos('alpage_enclos_couche', "L'enclos abîmé par la tempête", couche=True)
