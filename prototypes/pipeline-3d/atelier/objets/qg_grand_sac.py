# Le grand sac postal (lot ED1) : un sac de toile haut et ventru, plein de lettres, où Plume se cache la nuit de guet : seule
# sa tête, à partir des yeux, dépasse du col. Même toile que le petit (poste_sac). Le sac est plein (pas creux) : celui qui
# s'y cache le traverse, sa tête sort par le dessus. Place « cachette ». Origine au sol, au milieu ; la face regarde +z.
import numpy as np

from fabrique.base import Bo, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet

HAUT = 0.62


def decrire():
    o = Objet('qg_grand_sac', 'Grand sac postal (cachette)', image=1024, mode='assemble', lisse=True)
    K = o.couleurs(toile='#8A6A48', clair='#9C7B56', fonce='#6A4E34', couture='#C9A06A', lettre='#FBF6E8', lettre2='#F3D9A0', dedans='#2E2016',
                   cuir='#5A3B25', laiton='#C9A040', bleu='#3D5F95')

    def toile(P):
        col = np.tile(K['toile'], (len(P), 1))
        a = np.arctan2(P[:, 0], P[:, 2])
        col[np.sin(a * 9 + np.sin(P[:, 1] * 14) * 0.8) > 0.8] = K['clair']        # les plis de la toile
        col[np.sin(a * 9 + np.sin(P[:, 1] * 14) * 0.8) < -0.88] = K['fonce']
        col[np.abs(P[:, 1] - 0.13) < 0.006] = K['couture']
        # un cor de poste bleu, sur le devant : un rond et son pavillon
        d = np.hypot(P[:, 0] + 0.02, P[:, 1] - 0.32)
        devant = P[:, 2] > 0
        col[devant & (np.abs(d - 0.06) < 0.012)] = K['bleu']
        col[devant & (P[:, 0] > 0.04) & (P[:, 0] < 0.13) & (np.abs(P[:, 1] - 0.32) < 0.008 + (P[:, 0] - 0.04) * 0.35)] = K['bleu']
        return col
    o.forme(E('ventre', None, V(0, 0.24, 0), V(0.4, 0.26, 0.35), paint=toile, proxy='meuble', partie='meuble'))
    o.forme(E('haut', None, V(0, 0.4, 0), V(0.35, 0.22, 0.31), paint=toile, proxy='meuble', partie='meuble'))
    # le col ouvert : un gros ourlet, le noir du dedans
    o.forme(T('ourlet', None, V(0, HAUT - 0.035, 0), 0.27, 0.035, paint=toile))
    o.forme(E('dedans', None, V(0, HAUT - 0.03, 0), V(0.265, 0.012, 0.265), couleur=K['dedans']))
    o.forme(T('cordon', None, V(0, HAUT - 0.075, 0), 0.29, 0.01, couleur=K['couture']))
    # des lettres qui dépassent, tout autour, jamais devant les yeux
    for i, (a, t, c) in enumerate(((2.2, 0.3, 'lettre'), (2.75, -0.2, 'lettre2'), (3.5, 0.15, 'lettre'), (4.1, -0.3, 'lettre2'), (1.45, 0.25, 'lettre'), (4.85, 0.2, 'lettre'))):
        x, z = np.sin(a) * 0.245, np.cos(a) * 0.245
        o.forme(Bo(f'lettre{i}', None, V(x, HAUT + 0.035, z), V(0.07, 0.05, 0.003), R=Ry(a) @ Rz(t) @ Rx(-0.15), couleur=K[c]))
    # une lettre tombée au pied du sac
    o.forme(Bo('tombee', None, V(0.4, 0.004, 0.22), V(0.075, 0.003, 0.05), R=Ry(0.5), couleur=K['lettre']))
    o.forme(E('boucle', None, V(0.0, HAUT - 0.075, 0.292), V(0.025, 0.02, 0.012), couleur=K['laiton']))
    o.place('cachette', (0, 0), 0.0, y=-0.05)
    for p in o.parts():
        if p.k != 'b':
            p.maille = 0.8 if p.nom in ('ventre', 'haut', 'ourlet') else 0.4
    return o
