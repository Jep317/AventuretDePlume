# Place vivante : un rond dans l'eau de la fontaine, là où un filet tombe. La page le pose sur l'eau, l'élargit
# et l'efface (transparence), puis recommence. Origine au centre ; anneau plat de 10 cm de rayon.
from fabrique.base import T, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_fontaine_rond', "Rond dans l'eau", image=32, mode='assemble', lisse=True)
    K = o.couleurs(clair='#E6F6FD')
    o.forme(T('rond', None, V(0, 0.002, 0), 0.1, 0.006, couleur=K['clair'], maille=0.6))
    return o
