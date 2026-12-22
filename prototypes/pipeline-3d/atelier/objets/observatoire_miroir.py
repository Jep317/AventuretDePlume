# Un grand miroir du professeur (lot MO), intact, sur son chevalet (_observatoire.miroir). Ses miroirs attrapent la
# lumière ; selon la nuit de la tempête, ils sont intacts (observatoire_miroir), couverts (observatoire_bache par-dessus)
# ou fêlés (observatoire_miroir_fele, éclats dans l'herbe : observatoire_eclats). Origine au sol ; il regarde +z.
from fabrique.ouvrage import Objet
from objets._observatoire import miroir


def decrire():
    o = Objet('observatoire_miroir', 'Grand miroir', image=256, mode='assemble', lisse=False)
    miroir(o)
    return o
