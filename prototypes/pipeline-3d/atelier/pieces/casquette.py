# La casquette de factrice : un bandeau, une calotte au dessus plat, un galon doré, une visière,
# un insigne. Forme d'origine : makePlume (prototypes/personnages-libres/src/characters.ts).
# Elle se taille sur la tête (ancre « tete ») : la même description va à une autre tête.
from fabrique.base import E, Rx, T, V
from fabrique.ouvrage import Piece


def decrire(p):
    a = Piece('casquette', p, 'tete', 'Casquette de factrice', image=256, tris=3000)
    K = a.couleurs(casquette='#35508F', visiere='#22335F', or_='#F6C445', rouge='#F0655A')
    t = p.info['ancres']['tete']
    hc, (rx, ry, rz) = t['centre'], t['rayons']
    k = 0.8                                                        # à quelle hauteur de la tête elle se pose
    sec = (1 - k * k) ** 0.5
    CR = Rx(-0.22)                                                 # penchée vers l'arrière
    base = hc + V(0, k * ry, -0.12 * rz)
    r0 = 1.02 * rz * sec                                           # le tour de tête à cette hauteur
    haut = 0.5 * ry                                                # hauteur de la calotte
    a.forme(T('bandeau', 'head', base, r0, 0.13 * rz, R=CR, couleur=K['casquette']))
    a.forme(E('calotte', 'head', base + CR @ V(0, 0.45 * haut, 0), V(1.08 * r0, 0.62 * haut, 1.08 * r0), R=CR, couleur=K['casquette'], proxy='corps', partie='head'))
    a.forme(E('dessus', 'head', base + CR @ V(0, 0.85 * haut, 0), V(1.22 * r0, 0.18 * haut, 1.22 * r0), R=CR, couleur=K['casquette']))
    a.forme(T('galon', 'head', base + CR @ V(0, 0.18 * haut, 0), 1.06 * r0, 0.05 * rz, R=CR, couleur=K['or_']))
    VR = CR @ Rx(0.12)                                             # la visière pique un peu vers le bas
    a.forme(E('visiere', 'head', base + CR @ V(0, -0.02 * haut, 0.95 * r0), V(0.9 * r0, 0.05 * haut, 0.55 * r0), R=VR, couleur=K['visiere']))
    devant = base + CR @ V(0, 0.45 * haut, 1.1 * r0)
    a.forme(E('insigne', 'head', devant, V(0.2 * r0, 0.2 * r0, 0.08 * r0), R=CR, couleur=K['or_']))
    a.forme(E('insigneCoeur', 'head', devant + CR @ V(0, 0, 0.06 * r0), V(0.09 * r0, 0.09 * r0, 0.05 * r0), R=CR, couleur=K['rouge']))
    return a
