# Un cran du barrage des castors : une couche de fagots de saule couchés entre les pieux, tassée de boue
# (défi liste-des-fagots : un fagot de saule posé = un cran). Trois crans posés l'un sur l'autre ferment le
# barrage (états cran-1, cran-2, ferme). Le bout gauche du cran, là où viendra la passe, est un objet à part
# (hutte_cran_bout) : l'état « avec-passe » l'enlève. Origine : celle du barrage ; le cran va de y = 0 à CRAN,
# la page le monte à la hauteur de son rang (haut_cran).
from fabrique.ouvrage import Objet
from objets._hutte import PASSE, RIV, couche


def decrire():
    o = Objet('hutte_cran', 'Un cran du barrage (fagots de saule et boue)', image=512, mode='assemble', lisse=False)
    o.decor()
    couche(o, [(-RIV - 0.35, PASSE[0]), (PASSE[1], RIV + 0.35)], 11)
    return o
