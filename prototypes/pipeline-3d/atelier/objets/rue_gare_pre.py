# Le pré autour de la place de la gare et sous la voie (repère de la rue) : une nappe d'herbe à peine plus basse que les
# sols peints. À part, parce que la carte de l'île (src/survol-lieux.ts) a déjà son terrain ici.
from fabrique.base import Bo, V
from fabrique.matieres import k_nappe, ton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('rue_gare_pre', 'Pré de la place de la gare', image=1024, mode='assemble', lisse=False)
    o.decor()
    o.forme(Bo('pre', None, V(11.0, -0.08, 3.0), V(17.0, 0.05, 25.0), paint=lambda P: ton('herbe', k_nappe(P, 1.3, 2.2, 1.6, 7.0))))
    return o
