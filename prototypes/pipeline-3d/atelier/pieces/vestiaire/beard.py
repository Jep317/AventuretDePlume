# La barbe du Père Noël : une moustache sous le bec, de grosses mèches d'une joue à l'autre, qui se balancent.
import numpy as np

from fabrique.base import C, E, V, poil_sur, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import nuance

COULEURS = ['blanc', 'argent', 'marron', 'noir']


def decrire(p, c):
    a = Piece('beard', p, 'cou', 'Barbe du Père Noël', image=512, tris=5200, voxel=0.0036)
    clair, ombre = nuance(c, -0.02), nuance(c, -0.16)
    laine = lambda P: poil_sur(np.tile(clair, (len(P), 1)), P, pas=0.004, force=0.24)
    creux = lambda P: poil_sur(np.tile(ombre, (len(P), 1)), P, pas=0.004, force=0.24)
    ry = p.info['ancres']['tete']['rayons'][1]
    # Le long du bas du visage, une bande bien pleine ; dessous, de grosses mèches plus longues au milieu, portées par
    # trois os qui se balancent chacun de son côté (la barbe s'écarte du buste quand la tête se baisse ou tourne).
    N = 17
    vraie = 'bouche' in p.info['visage']
    X = np.linspace(-1, 1, N)
    sens = lambda lac: unit(V(0.3 * np.sin(lac), -1, 0.42 * np.cos(lac)))
    racine = lambda x: p.sur_tete(x, -0.64 + 0.3 * abs(x) ** 2, 1.1)
    chaines = {}
    for nom, x0 in (('barbeD', -0.42), ('barbe', 0.0), ('barbeG', 0.42)):
        A = racine(x0)
        a.os(nom, A, A + (0.42 if x0 == 0 else 0.3) * ry * sens(x0), 'head')
        chaines[nom] = sens(x0)
    for i, x in enumerate(X):
        haut, bord = p.sur_tete(x, -0.44 + 0.38 * abs(x) ** 2, 1.0), racine(x)
        os_haut = 'head'
        if vraie and abs(x) < 0.36:                                # sous une vraie bouche : la barbe part du menton et le suit, sinon elle se voit DANS la bouche
            haut, os_haut = p.sur_tete(x, -0.6, 1.06), 'jaw'
        a.forme(C(f'joue{i}', os_haut, haut, bord, 0.021, 0.03, paint=laine, couleur=c))
        if abs(x) > 0.7:
            continue
        long = ry * (0.04 + 0.44 * np.cos(x * 1.9) ** 1.2) * (1 if i % 2 == 0 else 0.86)
        os_ = 'barbe' if abs(x) < 0.21 else 'barbeG' if x > 0 else 'barbeD'
        a.forme(C(f'meche{i}', os_, bord, bord + long * sens(x), 0.034, 0.016, paint=laine if i % 2 == 0 else creux, couleur=c, proxy='souple' if i % 4 == 0 else None, partie='souple'))
    # La moustache, de part et d'autre du bec.
    for s in (1, -1):
        A, B, D = p.sur_tete(s * 0.13, -0.24, 1.09), p.sur_tete(s * 0.38, -0.28, 1.1), p.sur_tete(s * 0.62, -0.16, 1.07)
        a.forme(C(f'moustache0{s}', 'head', A, B, 0.02, 0.022, paint=laine, couleur=c))
        a.forme(C(f'moustache1{s}', 'head', B, D, 0.022, 0.007, paint=laine, couleur=c))
    evite = [q.nom for q in p.parts('corps') if q.proxy == 'corps' and q.os in ('chest', 'hips') and q.k == 'e']
    for nom, d in chaines.items():                                 # l'os tient à la tête, mais c'est le buste qu'il évite
        a.souple(nom, [nom], d, [0.25], [0.034], evite=evite, parent='chest', bout=0.02)
    return a
