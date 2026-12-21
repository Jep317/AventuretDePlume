# Le rang de fagots du chantier (« fagots dessus ») : des fagots de saule couchés d'une berge à l'autre, sur la grosse
# poutre, entre les pieux ; sans boue (elle vient à part, « entre »). Origine : celle du barrage ; la page le pose quand
# le fagot est posé au bon endroit (un cran de plus).
from fabrique.ouvrage import Objet
from objets._hutte import DESSUS_POUTRE, RIV, couche


def decrire():
    o = Objet('barrage_rang_fagots', 'Le rang de fagots du barrage', image=512, mode='assemble', lisse=False)
    o.decor()
    couche(o, [(-RIV - 0.3, RIV + 0.3)], 21, boue=False, y0=DESSUS_POUTRE)
    return o
