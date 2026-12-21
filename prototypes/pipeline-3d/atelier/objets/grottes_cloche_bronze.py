# La cloche des grottes (lot RG) : une vieille cloche de bronze verdie, son battant, et la corde qui pend jusqu'à
# hauteur d'aile (grottes_cloche, prise « corde »). Accrochée sous la traverse du portique : la page la fait se
# balancer quand on tire (src/grottes-monde.ts, `sonner`). Origine : le point d'accroche, en haut ; elle pend vers -y.
from fabrique.base import C, Cy, E, T, V
from fabrique.ouvrage import Objet

HAUT = 1.62                 # la hauteur de l'accroche (grottes_cloche.HAUT) : la corde descend jusqu'à 0,42 m du sol


def decrire():
    o = Objet('grottes_cloche_bronze', 'La cloche, son battant et sa corde', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bronze='#8C7A4A', vert='#6E8F7A', fer='#3D4148', corde='#C9B386', corde2='#A89468')
    o.forme(T('anse', None, V(0, -0.03, 0), 0.03, 0.008, couleur=K['fer']))
    o.forme(Cy('tete', None, V(0, -0.06, 0), V(0, -0.09, 0), 0.07, 0.075, cotes=16, couleur=K['vert']))
    o.forme(Cy('robe', None, V(0, -0.09, 0), V(0, -0.27, 0), 0.075, 0.13, cotes=18, couleur=K['bronze']))
    o.forme(T('levre', None, V(0, -0.27, 0), 0.125, 0.014, couleur=K['vert']))
    o.forme(C('tige', None, V(0, -0.1, 0), V(0, -0.27, 0), 0.006, couleur=K['fer']))
    o.forme(E('battant', None, V(0, -0.29, 0), V(0.025, 0.03, 0.025), couleur=K['fer']))
    # La corde : du battant jusqu'à hauteur d'aile, avec un gros nœud au bout.
    o.forme(C('corde', None, V(0, -0.3, 0), V(0, -(HAUT - 0.47), 0), 0.011, couleur=K['corde']))
    o.forme(E('noeud', None, V(0, -(HAUT - 0.45), 0), V(0.026, 0.035, 0.026), couleur=K['corde2']))
    return o
