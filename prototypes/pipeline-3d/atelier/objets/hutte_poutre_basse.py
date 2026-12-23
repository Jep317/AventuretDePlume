# La grosse poutre du barrage BAS (le chantier à trois, 23/12) : la part de Firmin quand les poutres sont partagées. Elle
# borde le seul cran de fagots côté aval, de la passe à la rive est. Repère du barrage (la page la pose à SEUIL) ;
# état « bas-avec-passe » de src/barrage.ts. Même bois que les poutres de la dispute (_poutres.py).
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._hutte import PASSE, POUTRE_H, POUTRE_L, RIV
from objets._poutres import bois_vieux, couleurs


def decrire():
    o = Objet('hutte_poutre_basse', 'La grosse poutre du barrage bas', image=512, mode='assemble', lisse=False)
    o.decor()
    K = couleurs(o)
    K['fente'] = K['veine']
    K.update(o.couleurs(bout='#C9B28C'))
    x0, x1, z = PASSE[1] + 0.12, RIV + 0.1, 0.3
    m, d = (x0 + x1) / 2, (x1 - x0) / 2
    o.forme(Bo('corps', None, V(m, POUTRE_H / 2, z), V(d, POUTRE_H / 2, POUTRE_L / 2), paint=bois_vieux(K)))
    for s in (-1, 1):
        o.forme(Bo(f'bout{s}', None, V(m + s * d, POUTRE_H / 2, z), V(0.006, POUTRE_H / 2 - 0.006, POUTRE_L / 2 - 0.006), couleur=K['bout']))
    for i, x in enumerate((m - d * 0.5, m + d * 0.5)):
        o.forme(Bo(f'fer{i}', None, V(x, POUTRE_H / 2, z), V(0.025, POUTRE_H / 2 + 0.007, POUTRE_L / 2 + 0.007), couleur=K['fer']))
    return o
