# Un grand miroir du professeur (lot MO), fêlé par la tempête : trois grandes fêlures et un morceau parti
# (_observatoire.miroir). Origine au sol ; il regarde +z.
from fabrique.ouvrage import Objet
from objets._observatoire import miroir


def decrire():
    o = Objet('observatoire_miroir_fele', 'Grand miroir fêlé', image=256, mode='assemble', lisse=False)
    miroir(o, fele=True)
    return o
