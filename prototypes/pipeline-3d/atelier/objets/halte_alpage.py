# Le lointain de la halte (lot RE) : l'alpage de Gisèle, vu à la longue-vue (une prairie en pente, un chalet
# de bois au toit de bardeaux, une barrière, cinq brebis de Gisèle, une fontaine-abreuvoir). Grand et simple : on le
# regarde de 70 m. Origine : le pied du chalet ; la page le pose sur le terrain (src/halte-relief.ts).
import numpy as np

from fabrique.base import Bo, E, Rx, V
from fabrique.ouvrage import Objet
from objets._quai import lattes

SOL = 0.3  # le terrain de la page affleure à cette hauteur (l'objet est posé 0,3 m plus bas)


def decrire():
    o = Objet('halte_alpage', "L'alpage", image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pre='#8DBF5E', pre2='#7FB052', bois='#8A5A35', joint='#5E3C22', toit='#6E4A30', toit2='#5A3A25', blanc='#F1ECE0',
                   fenetre='#3E4F5E', laine='#FBF4E6', laine2='#E9DDC6', tete='#4A3B36', patte='#3B2F2B', fleur='#F1D35A', pierre='#A79F90', eau='#7FB8D6')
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
    # les brebis de Gisèle : même allure que le mouton du petit train (train_mouton : laine crème en boules, tête et
    # pattes brunes), en plus simple ; a = où elle regarde (de profil ou de trois quarts depuis la halte, qui est vers +z), tete = la hauteur du museau
    # (basse : elle broute)
    for i, (x, z, a, tete) in enumerate(((-4.4, 4.3, 0.3, 1.0), (-1.9, 5.5, 2.9, 1.0), (0.7, 5.3, -0.5, 0.45), (3.0, 4.9, 3.5, 1.0), (5.0, 3.0, -0.9, 1.0))):
        c, s = np.cos(a), np.sin(a)
        pose = lambda d, y, l: V(x + d * c + l * s, y + SOL, z - d * s + l * c)
        o.forme(E(f'corps{i}', None, pose(0, 0.72, 0), V(0.5, 0.36, 0.5), couleur=K['laine'], maille=0.22))
        for k in range(9):
            t, h = k * 2.39996, 1 - 2 * (k + 0.5) / 9
            r = np.sqrt(1 - h * h)
            o.forme(E(f'laine{i}_{k}', None, pose(0.56 * r * np.cos(t), 0.76 + 0.26 * h, 0.32 * r * np.sin(t)), V(0.26, 0.22, 0.26), couleur=K['laine'] if k % 3 else K['laine2'], maille=0.22))
        o.forme(E(f'tete{i}', None, pose(0.76, tete, 0), V(0.21, 0.24, 0.21), couleur=K['tete'], maille=0.2))
        o.forme(E(f'toupet{i}', None, pose(0.7, tete + 0.21, 0), V(0.19, 0.12, 0.19), couleur=K['laine'], maille=0.2))
        for l in (-0.27, 0.27):
            o.forme(E(f'oreille{i}{l}', None, pose(0.71, tete + 0.07, l), V(0.1, 0.05, 0.1), couleur=K['tete'], maille=0.2))
        for d in (-0.34, 0.34):
            for l in (-0.17, 0.17):
                o.forme(Bo(f'patte{i}_{d}_{l}', None, pose(d, 0.25, l), V(0.055, 0.25, 0.055), couleur=K['patte']))
    o.forme(Bo('abreuvoir', None, V(-3.2, 0.3, 2.4), V(0.9, 0.25, 0.3), couleur=K['bois']))
    o.forme(Bo('eau', None, V(-3.2, 0.52, 2.4), V(0.82, 0.02, 0.22), couleur=K['eau']))
    g = np.random.default_rng(5)
    for i in range(14):
        o.forme(E(f'fleur{i}', None, V(g.uniform(-7, 7), 0.22, g.uniform(1, 7)), V(0.18, 0.1, 0.18), couleur=K['fleur'], maille=0.25))
    return o
