# Un battant de la fenêtre de la poste (21/12, la fenêtre est devenue vraie pour que Margot entre la nuit de la
# tempête) : un cadre de bois et son croisillon, sans vitre (on voit dehors). Deux battants, le même objet : le second
# est tourné d'un demi-tour (il est pareil des deux côtés). Origine : la charnière, en bas ; le battant va vers +x.
from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

L, H, EP = 0.305, 0.6, 0.014


def decrire():
    o = Objet('poste_fenetre_battant', 'Battant de la fenêtre de la poste', image=128, mode='assemble', lisse=False)
    K = o.couleurs(cadre='#8C5E3A', laiton='#C9A040')
    for i, (cx, cy, rx, ry) in enumerate(((0.012, H / 2, 0.012, H / 2), (L - 0.012, H / 2, 0.012, H / 2), (L / 2, 0.014, L / 2, 0.014),
                                          (L / 2, H - 0.012, L / 2, 0.012), (L / 2, H / 2, 0.007, H / 2), (L / 2, H / 2, L / 2, 0.007))):
        o.forme(Bo(f'bois{i}', None, V(cx, cy, 0), V(rx, ry, EP), couleur=K['cadre']))
    o.forme(E('poignee', None, V(L - 0.03, H / 2, 0.02), V(0.01, 0.022, 0.008), couleur=K['laiton'], maille=0.3))
    o.forme(E('poignee_dos', None, V(L - 0.03, H / 2, -0.02), V(0.01, 0.022, 0.008), couleur=K['laiton'], maille=0.3))
    return o
