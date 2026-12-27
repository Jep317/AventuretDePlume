# La bouche des grottes (lot RG ; roche refaite le 26/12) : un affleurement de roche au flanc de la colline, autour d'une ouverture en
# arc ; derrière l'ouverture, une gorge noire et creuse (on ne voit pas le fond : « une bouche noire »). Des racines pendent du
# haut, de la mousse sur le dessus des roches, un vieux linteau de bois calé par les anciens. Le crochet de la corde-guide
# et la cloche sont des objets à part (grottes_crochet, grottes_cloche).
# Origine : au milieu du seuil de l'ouverture (y = 0, le sol de la terrasse) ; on regarde la bouche depuis +z.
# Zone « entree » : l'ouverture, pour entrer (navigation). Place « plume » : devant, là où elle hésite.
import numpy as np

from fabrique.base import Bo, C, E, V, Rz, sphere_mesh
from fabrique import roche
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._grottes import BOUCHE_H, BOUCHE_L


def dehors_dedans(v, f):
    """Les faces tournées vers le milieu du creux : on le voit de l'intérieur, jamais du dehors."""
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    vers = v.mean(axis=0) - v[f].mean(axis=1)
    return np.where((np.einsum('ij,ij->i', n, vers) > 0)[:, None], f, f[:, ::-1])


def decrire():
    o = Objet('grottes_bouche', 'La bouche des grottes', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(roche=hexton('pierre', 1.5), clair=hexton('pierre', 2), sombre=hexton('pierre', 0.8), mousse=hexton('herbe', 1), noir='#07060A', gorge='#16131A',
                   racine=hexton('bois', 0.8), bois=hexton('bois', 1.3), bois2=hexton('bois', 0.6), terre=hexton('terre', 1))
    l, h = BOUCHE_L / 2, BOUCHE_H
    g = np.random.default_rng(7)
    # La gorge : un VRAI creux (22/12) : une coque ouverte vers nous, tournée vers l'intérieur, qu'on voit du dedans. Avant,
    # deux œufs noirs pleins bouchaient l'ouverture : Mamie Bérénice et Plume les traversaient (64 cm à la sonde).
    # Pôle de la sphère au fond (-z) ; au-delà de l'équateur, elle se referme un peu derrière les montants.
    v, f = sphere_mesh(28, 12, upto=np.radians(115))
    v = np.stack([v[:, 0] * l * 1.15, h * 0.5 + v[:, 2] * h * 0.74, -0.8 - v[:, 1] * 1.1], axis=1)
    o.coque('gorge', None, v, dehors_dedans(v, f), lambda P: np.where(P[:, 2:3] < -0.9, K['noir'], K['gorge']))
    o.forme(Bo('sol_gorge', None, V(0, -0.02, -0.6), V(l * 0.95, 0.03, 0.75), couleur=K['noir']))
    # La roche (26/12, Jérémie : « surface bizarre, cailloux avec face visible ») : plus de boules à facettes empilées,
    # UNE peau de roche continue et lisse (fabrique/roche.py), tirée en éventail autour de l'ouverture : du bord de
    # l'arche (t = 0) elle monte en façade, passe par-dessus et replonge dans la colline derrière (t = 1).
    P, F = roche.affleurement(l + 0.07, h + 0.1, 4.6, 3.45, fond=4.3, retombe=0.9, z0=0.1, creux=1.0)
    R = roche.peinture()

    def paroi(Q):
        col = R(Q)
        m, vert = roche.chapeau(Q, 4.6, 3.45)
        col = col * (1 - m[:, None]) + vert * m[:, None]
        dans = ((np.abs(Q[:, 0]) / (l * 1.22)) ** 2.8 + (np.maximum(Q[:, 1], 0) / (h * 1.18)) ** 2.8 < 1) & (Q[:, 2] < 0.0)
        return np.where(dans[:, None], col * np.clip(1 + Q[:, 2:3] / 0.75, 0.1, 1), col)          # le tableau s'enfonce dans le noir
    o.coque('roche', None, P, F, paroi)
    face = P[(P[:, 2] > -0.6) & (P[:, 1] > 0)]

    def devant(x, y):
        """La profondeur de la roche vue de face en (x, y) : ce qui s'y accroche (lierre, lianes) la suit."""
        return float(face[np.argmin((face[:, 0] - x) ** 2 + (face[:, 1] - y) ** 2), 2])
    # Des blocs tombés au pied, des deux côtés (jamais devant l'ouverture) : la même roche, en plus petit.
    for k, (x, z, rx, ry, rz) in enumerate(((-2.1, 0.55, 0.5, 0.38, 0.42), (-3.0, 0.5, 0.36, 0.3, 0.33), (2.2, 0.6, 0.55, 0.42, 0.45),
                                            (3.15, 0.4, 0.4, 0.3, 0.36), (1.75, 1.0, 0.22, 0.17, 0.2), (-3.7, 0.1, 0.6, 0.5, 0.5))):
        v, f = roche.rocher(V(x, ry * 0.55, z), V(rx, ry, rz), graine=3.0 + k)
        o.coque(f'bloc{k}', None, v, f, roche.peinture(graine=3.0 + k, taille=0.6))
    # Le vieux linteau de bois, calé par les anciens, et deux étais.
    o.forme(Bo('linteau', None, V(0, h - 0.02, 0.12), V(l + 0.18, 0.07, 0.08), R=Rz(0.03), couleur=K['bois']))
    for s in (-1, 1):
        o.forme(Bo(f'etai{s}', None, V(s * (l - 0.05), (h - 0.08) / 2, 0.16), V(0.055, (h - 0.08) / 2, 0.055), R=Rz(s * 0.04), couleur=K['bois2']))
    # Des racines qui pendent du haut, devant l'ouverture (fines, elles ne bouchent pas le passage).
    for k in range(7):
        x = g.uniform(-l * 0.9, l * 0.9)
        lg = g.uniform(0.25, 0.55)
        o.forme(C(f'racine{k}', None, V(x, h + 0.08, 0.2), V(x + g.uniform(-0.08, 0.08), h + 0.08 - lg, 0.22), 0.012, 0.006, couleur=K['racine']))
    # Le seuil : des pierres plates à demi enterrées, un peu de terre.
    for k in range(6):
        x = -l + 0.15 + k * (2 * l - 0.3) / 5
        o.forme(E(f'seuil{k}', None, V(x, 0.0, 0.25 + g.uniform(-0.06, 0.06)), V(0.18, 0.035, 0.14), paint=R, maille=0.6, doux=True))
    o.forme(E('terre', None, V(0, -0.02, 0.6), V(l + 0.6, 0.04, 0.5), couleur=K['terre'], maille=0.4))
    # Le lierre : des feuilles sombres qui tombent du haut de l'arc et s'accrochent aux montants.
    feuille, feuille2 = hexton('feuillage', 1), hexton('feuillage', 1.8)
    for k in range(70):
        s = -1 if k % 2 else 1
        u = g.uniform(0, 1)
        x = s * (l * 0.55 + u * 1.2) + g.uniform(-0.1, 0.1)
        y = h + 0.75 - u * (h + 0.55) * g.uniform(0.6, 1.0)
        g.uniform()                                  # (le tirage d'avant, pour garder les mêmes places)
        if abs(x) < l + 0.05 and y < h + 0.05:
            continue
        y = max(0.1, y)
        o.forme(E(f'lierre{k}', None, V(x, y, devant(x, y) + 0.03), V(0.07, 0.05, 0.02), R=Rz(g.uniform(-0.8, 0.8)), couleur=feuille if k % 3 else feuille2, maille=0.25))
    for k in range(8):
        x = g.uniform(-l - 0.6, l + 0.6)
        x2, y2 = x + g.uniform(-0.1, 0.1), h + 0.05 - g.uniform(0, 0.4)
        o.forme(C(f'liane{k}', None, V(x, h + 0.55, devant(x, h + 0.55) + 0.02), V(x2, y2, max(0.3, devant(x2, y2) + 0.04)), 0.008, couleur=hexton('feuillage', 0.6)))
    o.zone('entree', (0, h * 0.45, -0.1), (l * 0.85, h * 0.45, 0.2))
    o.place('plume', (0.15, 1.15), np.pi)
    o.place('mamie', (-0.25, -0.2), 0.0)
    o.info['bouche'] = dict(largeur=BOUCHE_L, hauteur=BOUCHE_H)
    return o
