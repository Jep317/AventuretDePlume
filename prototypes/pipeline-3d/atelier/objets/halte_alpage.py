# Le lointain de la halte (lot RE) : l'alpage de Gisèle, vu à la longue-vue (une prairie en pente, un chalet
# de bois au toit de bardeaux, une barrière, trois vaches, une fontaine-abreuvoir). Grand et simple : on le
# regarde de 70 m. Origine : le pied du chalet ; la page le pose sur le terrain (src/halte-relief.ts).
import numpy as np

from fabrique.base import Bo, E, Rx, V
from fabrique.ouvrage import Objet
from objets._quai import lattes


def decrire():
    o = Objet('halte_alpage', "L'alpage", image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pre='#8DBF5E', pre2='#7FB052', bois='#8A5A35', joint='#5E3C22', toit='#6E4A30', toit2='#5A3A25', blanc='#F1ECE0',
                   fenetre='#3E4F5E', vache='#F4EFE6', tache='#6B4A30', fleur='#F1D35A', pierre='#A79F90', eau='#7FB8D6')
    o.forme(E('pre', None, V(0, -1.8, 0), V(10, 2.2, 8), couleur=K['pre'], maille=0.4))
    o.forme(E('pre2', None, V(-5, -0.5, 3), V(5, 0.8, 4), couleur=K['pre2'], maille=0.4))
    o.forme(Bo('socle', None, V(0, 0.4, 0), V(2.3, 0.45, 1.7), couleur=K['pierre']))
    o.forme(Bo('murs', None, V(0, 1.7, 0), V(2.2, 0.9, 1.6), paint=lattes(K['bois'], K['joint'], 1, 0.3, part=0.1)))
    for s in (-1, 1):
        o.forme(Bo(f'toit{s}', None, V(0, 3.05, s * 0.95), V(2.6, 0.08, 1.15), R=Rx(s * 0.55), paint=lattes(K['toit'], K['toit2'], 0, 0.35, part=0.2)))
    o.forme(Bo('pignon', None, V(0, 2.85, 1.62), V(1.6, 0.3, 0.02), couleur=K['bois']))
    o.forme(Bo('balcon', None, V(0, 1.55, 1.75), V(1.9, 0.05, 0.2), couleur=K['blanc']))
    for x in (-1.2, 1.2):
        o.forme(Bo(f'fenetre{x}', None, V(x, 2.0, 1.62), V(0.35, 0.3, 0.02), couleur=K['fenetre']))
    o.forme(Bo('porte', None, V(0, 1.4, 1.62), V(0.4, 0.55, 0.02), couleur=K['joint']))
    # la barrière autour du pré
    for i in range(14):
        a = -0.2 + i * 0.22
        x, z = 6.5 * np.cos(a), 3.5 + 3.2 * np.sin(a)
        o.forme(Bo(f'piquet{i}', None, V(x, 0.45, z), V(0.06, 0.45, 0.06), couleur=K['bois']))
    for k, h in enumerate((0.45, 0.75)):
        for i in range(13):
            a0, a1 = -0.2 + i * 0.22, -0.2 + (i + 1) * 0.22
            p0 = np.array([6.5 * np.cos(a0), h, 3.5 + 3.2 * np.sin(a0)])
            p1 = np.array([6.5 * np.cos(a1), h, 3.5 + 3.2 * np.sin(a1)])
            m, d = (p0 + p1) / 2, p1 - p0
            ang = np.arctan2(-d[2], d[0])
            R = np.array([[np.cos(ang), 0, np.sin(ang)], [0, 1, 0], [-np.sin(ang), 0, np.cos(ang)]])
            o.forme(Bo(f'lisse{k}_{i}', None, V(*m), V(np.linalg.norm(d) / 2, 0.03, 0.03), R=R, couleur=K['bois']))
    # trois vaches (des formes simples, blanches à taches)
    def robe(P):
        col = np.tile(K['vache'], (len(P), 1))
        col[np.sin(P[:, 0] * 5.1) * np.sin(P[:, 2] * 4.3 + P[:, 1] * 3) > 0.35] = K['tache']
        return col
    for i, (x, z, a) in enumerate(((3.0, 4.5, 0.3), (-1.5, 5.6, 2.6), (4.6, 2.4, 1.4))):
        c, s = np.cos(a), np.sin(a)
        o.forme(E(f'vache{i}', None, V(x, 0.85, z), V(0.8 * abs(c) + 0.35 * abs(s), 0.42, 0.35 * abs(c) + 0.8 * abs(s)), paint=robe, maille=0.35))
        o.forme(E(f'tete{i}', None, V(x + 0.85 * c, 1.05, z - 0.85 * s), V(0.22, 0.2, 0.22), paint=robe, maille=0.3))
        for dx, dz in ((0.45, 0.18), (0.45, -0.18), (-0.45, 0.18), (-0.45, -0.18)):
            px, pz = x + dx * c + dz * s, z - dx * s + dz * c
            o.forme(Bo(f'patte{i}_{dx}_{dz}', None, V(px, 0.3, pz), V(0.06, 0.3, 0.06), couleur=K['vache']))
    o.forme(Bo('abreuvoir', None, V(-3.2, 0.3, 2.4), V(0.9, 0.25, 0.3), couleur=K['bois']))
    o.forme(Bo('eau', None, V(-3.2, 0.52, 2.4), V(0.82, 0.02, 0.22), couleur=K['eau']))
    g = np.random.default_rng(5)
    for i in range(14):
        o.forme(E(f'fleur{i}', None, V(g.uniform(-7, 7), 0.22, g.uniform(1, 7)), V(0.18, 0.1, 0.18), couleur=K['fleur'], maille=0.25))
    return o
