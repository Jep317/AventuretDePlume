# Roussette, la petite renarde du vestiaire (src/components/Fox.tsx), en 3D : rousse, masque et ventre crème,
# grandes oreilles à bout sombre, pattes brunes, grosse queue touffue à bout blanc.
import numpy as np

from fabrique.base import SIDES, C, E, V, Yu, Zf, euler
from personnages.mascotte import bras, chaussons, finir, gabarit, museau, queue, tete, ventre_clair, yeux


def decrire(vrai=True, jeu=None):
    g = gabarit('roussette', 'Roussette', vrai, jeu, body='#EE8A3E', dark='#C9682A', cream='#FFF3E2', paw='#5A3A2A', nose='#3A2A22',
                blanc='#FFFDF6', iris='#C77D1A', irisLight='#EDAE4A', pupil='#22160F', cheek='#F7A4A0', bouche='#8A3B2A')
    p, K, on = g.p, g.K, g.on
    ventre_clair(g, lambda P: np.tile(K['body'], (len(P), 1)), K['cream'], largeur=0.15, haut=0.21, y=0.01)

    def manche(sh, d):
        def f(P):
            t = np.clip(((P - sh) @ d) / g.long, 0, 1)[:, None]
            return np.where(t > 0.74, K['paw'], K['body'] + (K['dark'] - K['body']) * t)
        return f
    bras(g, K['body'], K['paw'], paint=manche)
    chaussons(g, K['paw'], K['paw'])
    tete(g, K['body'], K['cream'], K['dark'], K['cheek'])
    for nom, s in SIDES:
        R = euler(-0.08, 0, -s * 0.36)
        ax, base = R @ Yu, on(s * 0.78, 0.86, 0.9)
        p.os('ear' + nom, base - ax * 0.02, base + ax * 0.16, 'head')

        def pelage(P, base=base, ax=ax):
            return np.where(((P - base) @ ax > 0.125)[:, None], K['paw'], K['body'])
        p.forme(C('oreille' + nom, 'ear' + nom, base, base + ax * 0.18, 0.082, 0.01, plat=0.42, face=R @ Zf, paint=pelage, proxy='corps', partie='head'), 'tete')
        c = base + R @ V(0, 0.012, 0.026)
        p.forme(C('oreilleCoeur' + nom, 'ear' + nom, c, c + ax * 0.085, 0.05, 0.008, plat=0.35, face=R @ Zf, couleur=K['cream']), 'tete')
    # La queue : fine au départ, très touffue, son bout blanc à part pour une limite nette.
    p.morceau('boutQueue', tris=900, planche=0)
    pts = queue(g, [(0, 0, 0), (0.09, -0.06, -0.085), (0.185, -0.01, -0.155), (0.225, 0.09, -0.155)], [0.05, 0.075, 0.1, 0.082], K['body'])
    p.forme(C('queueBout', 'queue3' if g.jeu else 'tail', pts[-1] + V(0.004, 0.035, 0), pts[-1] + V(-0.006, 0.12, 0), 0.081, 0.012, couleur=K['cream']), 'boutQueue')
    yeux(g, sourcil=K['dark'], paupiere=K['body'], joue=K['cream'], tour=K['dark'])
    MU = museau(g, K['cream'], K['bouche'], r=(0.078, 0.052, 0.082))
    if vrai:
        p.morceau('truffe', tris=300, planche=0)                  # à part : fondue avec la vraie bouche, elle prenait des taches claires
    p.forme(E('truffe', 'head', MU + V(0, 0.03, 0.066), V(0.025, 0.018, 0.018), couleur=K['nose']), 'truffe' if vrai else 'tete')
    p.parole['rythme'] = 1.1
    return finir(g)
