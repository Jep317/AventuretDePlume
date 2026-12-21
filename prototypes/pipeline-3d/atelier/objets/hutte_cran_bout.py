# Le bout gauche d'un cran du barrage (voir hutte_cran) : la part de la couche de fagots qui ferme la passe.
# Enlevé quand le barrage est « avec-passe ».
from fabrique.ouvrage import Objet
from objets._hutte import PASSE, couche


def decrire():
    o = Objet('hutte_cran_bout', 'Le bout d\'un cran du barrage (là où passe la passe)', image=256, mode='assemble', lisse=False)
    o.decor()
    couche(o, [PASSE], 5)
    return o
