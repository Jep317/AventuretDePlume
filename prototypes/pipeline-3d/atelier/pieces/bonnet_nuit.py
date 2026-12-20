# Le bonnet de nuit : un bord, une calotte, une pointe qui retombe et son pompon.
# Il se taille sur la tête du personnage (ancre « tete ») : la même description va à une autre tête.
from fabrique.base import C, E, Rx, T, V, unit
from fabrique.ouvrage import Piece


def decrire(p):
    a = Piece('bonnet_nuit', p, 'tete', 'Bonnet de nuit', image=256, tris=3000)
    K = a.couleurs(bonnet='#E8675C', bord='#FBF6EC')
    t = p.info['ancres']['tete']
    hc, (rx, ry, rz) = t['centre'], t['rayons']
    k = 0.79                                                       # à quelle hauteur de la tête il se pose
    sec0 = sec = (1 - k * k) ** 0.5
    # Si la tête laisse moins de place (des aigrettes, des cornes), il se pose plus haut et plus petit.
    if t.get('large') and t['large'] < 0.995 * rz * sec0:
        sec = t['large'] / (0.995 * rz)
        k = (1 - sec * sec) ** 0.5
    f = sec / sec0
    rz, ryf = rz * f, ry * f
    CAPC = hc + V(0, k * ry, -0.1 * rz)
    CR = Rx(-0.2)
    a.forme(T('bonnetBord', 'head', CAPC, 0.995 * rz * sec0, 0.17 * rz, R=CR, couleur=K['bord']))
    a.forme(E('bonnet', 'head', CAPC + CR @ V(0, 0.14 * ryf, 0), V(0.64 * rz, 0.5 * ryf, 0.63 * rz), R=CR, couleur=K['bonnet'], proxy='corps', partie='head'))
    pt = hc + V(0.075 * rz, k * ry + 0.46 * ryf, -0.25 * rz)
    d0 = unit(V(0.55, 0.55, -0.45))
    rayons = [0.4 * rz, 0.3 * rz, 0.21 * rz, 0.14 * rz]
    parent, chutes, noms = 'head', [0.0, 0.9, 2.2], []
    for i, chute in enumerate(chutes):
        dd = unit(d0 + V(0, -chute, 0))
        q = pt + 0.425 * rz * dd
        a.os(f'cap{i + 1}', pt, q, parent)
        a.forme(C(f'pointe{i + 1}', f'cap{i + 1}', pt, q, rayons[i], rayons[i + 1], couleur=K['bonnet'], proxy='souple' if i else None, partie='souple'))
        parent, pt = f'cap{i + 1}', q
        noms.append(f'cap{i + 1}')
    a.forme(E('pompon', 'cap3', pt + dd * 0.15 * rz, V(0.25 * rz, 0.25 * rz, 0.25 * rz), couleur=K['bord'], proxy='souple', partie='souple'))
    a.souple('pointe', noms, d0, chutes, [0.3 * rz, 0.21 * rz, 0.25 * rz], evite=list(t.get('evite', ['tete'])) + ['bonnet'], parent='head', bout=0.15 * rz)
    return a
