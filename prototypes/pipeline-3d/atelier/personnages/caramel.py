# Caramel, le petit lapin du vestiaire (src/components/Rabbit.tsx), en 3D : caramel clair, longues oreilles au
# cœur rose, museau crème, nez rose et deux dents, queue pompon blanche, grands pieds crème.
import numpy as np

from fabrique.base import SIDES, Bo, C, E, V, Yu, Zf, euler
from personnages.mascotte import bras, chaussons, finir, gabarit, museau, tete, ventre_clair, yeux


def decrire(vrai=True, jeu=None):
    g = gabarit('caramel', 'Caramel', vrai, jeu, body='#E2C9A6', dark='#C9AD86', deep='#A98C64', cream='#FFF6EA', pink='#F4A6B8', nose='#E87D99', dent='#FFFFFF',
                blanc='#FFFDF6', iris='#8A5426', irisLight='#B97A3E', pupil='#22160F', cheek='#F4A6B8', bouche='#8A3B2A')
    p, K, on = g.p, g.K, g.on
    ventre_clair(g, lambda P: np.tile(K['body'], (len(P), 1)), K['cream'], largeur=0.15, haut=0.2, y=0.0)
    bras(g, K['body'], K['dark'])
    chaussons(g, K['body'], K['cream'], r=(0.06, 0.031, 0.09), z=0.042)
    p.morceau('pompon', tris=700, planche=0)
    T0 = g.HIPS + V(0.03, -0.01, -0.2)
    p.os('tail', T0, T0 + V(0, 0, -0.06), 'hips')
    p.forme(E('queue', 'tail', T0 + V(0, 0, -0.035), V(0.07, 0.068, 0.062), couleur=K['dent'], proxy='corps', partie='hips'), 'pompon')
    tete(g, K['body'], K['body'], K['deep'], K['cheek'])
    for nom, s in SIDES:
        # Les oreilles : hautes, un peu écartées, le bout qui s'ouvre.
        R = euler(-0.1, 0, -s * 0.16)
        ax, base = R @ Yu, on(s * 0.62, 1.02, 0.92)
        p.os('ear' + nom, base - ax * 0.02, base + ax * 0.24, 'head')
        p.forme(C('oreille' + nom, 'ear' + nom, base, base + ax * 0.15, 0.047, 0.058, plat=0.48, face=R @ Zf, couleur=K['body'], proxy='corps', partie='head'), 'tete')
        bout = 'ear' + nom
        if g.jeu:                                                 # au jeu, le bout des oreilles retombe
            bout = 'oreille2' + nom
            p.os(bout, base + ax * 0.12, base + ax * 0.26, 'ear' + nom)
        p.forme(C('oreilleBout' + nom, bout, base + ax * 0.15, base + ax * 0.205, 0.058, 0.042, plat=0.48, face=R @ Zf, couleur=K['body'], proxy='corps', partie='head'), 'tete')
        c = base + R @ V(0, 0.035, 0.02)
        for j, (o, u, v, ra, rb) in enumerate([('ear' + nom, 0, 0.1, 0.028, 0.0293), (bout, 0.1, 0.15, 0.0293, 0.03)] if g.jeu else [('ear' + nom, 0, 0.15, 0.028, 0.03)]):
            p.forme(C('oreilleRose' + (str(j) if j else '') + nom, o, c + ax * u, c + ax * v, ra, rb, plat=0.42, face=R @ Zf, couleur=K['pink']), 'tete')
    yeux(g, sourcil=K['deep'], paupiere=K['body'], joue=K['body'], tour=K['deep'])
    MU = on(0, -0.24, 0.93)                                       # le milieu du museau (mascotte.py)
    for s in (1, -1):                                             # les deux joues du museau
        c = MU + V(s * 0.036, 0.004, 0.028)

        def babine(P, c=c):
            q = P - c
            col = np.tile(K['cream'], (len(P), 1))
            if not vrai:
                col[(q[:, 2] > 0) & (np.abs(q[:, 0]) < 0.031) & (np.abs(q[:, 1] - (-0.022 + 15 * q[:, 0] ** 2)) < 0.0034)] = K['bouche']     # le sourire, un arc par joue
            return col
        p.forme(E('babine' + ('L' if s > 0 else 'R'), 'head', c, V(0.044, 0.034, 0.04), paint=babine), 'tete')
    museau(g, K['cream'], K['bouche'], r=(0.084, 0.05, 0.062), sourire=False)
    p.forme(E('nez', 'head', MU + V(0, 0.034, 0.064), V(0.021, 0.014, 0.014), couleur=K['nose']), 'tete')
    p.morceau('dents', tris=300, mode='assemble', planche=1, lisse=False, plusieurs=True)
    for s in (1, -1):
        p.forme(Bo('dent' + ('L' if s > 0 else 'R'), 'head', MU + V(s * 0.0105, -0.034, 0.057), V(0.0095, 0.013, 0.005), couleur=K['dent']), 'dents')
    p.parole['rythme'] = 1.2
    return finir(g)
