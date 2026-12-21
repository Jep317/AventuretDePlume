# Décor de la boulangerie : la rue devant elle. Le pavé de la rue et son trottoir, le caniveau, deux
# maisons voisines de chaque côté (façades peintes à portes et fenêtres, sans texte ni enseigne), un
# muret et un arbre au bout. Origine au pied de la façade de la boulangerie (z = 0), la rue est en +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet
from objets._quai import maison

LX, LZ0, LZ1 = 14.0, -2.0, 9.0       # demi-largeur, fond et devant de la rue
TROTTOIR = 0.75


def decrire():
    o = Objet('boulangerie_rue', 'La rue de la boulangerie', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : le sol en pierre de l'île (k_nappe), joints moins d'un ton.
    K = o.couleurs(bordure=hexton('pave', 1.9), caniveau=hexton('pave', 1.3),
                   mur1='#BFD8E0', mur2='#E6B8B0', mur3='#F3E3C3', mur4='#CFE0B8', toit='#C0533A', toit2='#943C2A',
                   vitre='#5E8FB0', porte1='#3E7DB8', porte2='#5E8F45', porte3='#8E6A42', cadre='#F4F0E6',
                   tronc=hexton('bois', 1.5), feuille=hexton('feuillage', 1.3), feuille2=hexton('feuillage', 2.0), pierre=hexton('pierre', 2.0))

    def sol(P):
        x, z = P[:, 0], P[:, 2]
        trot = z < TROTTOIR
        u, v = x / 0.18, z / 0.14
        k = k_nappe(P, 2.0, 2.85, 1.8) - np.where((np.floor(u + np.floor(v) % 2 * 0.5) + np.floor(v)) % 3 == 0, 0.25, 0.0)
        k = k - ((((u + np.floor(v) % 2 * 0.5) % 1) < 0.08) | ((v % 1) < 0.1)) * 1.3
        kt = k_nappe(P, 2.5, 3.0, 1.4, 2.0) - ((((x / 0.4) % 1) < 0.03) | (((z / 0.4) % 1) < 0.03)) * 0.7
        col = ton('pave', np.where(trot, kt, k))
        col[np.abs(z - TROTTOIR) < 0.05] = K['bordure']
        col[np.abs(z - TROTTOIR - 0.12) < 0.06] = K['caniveau']
        return col
    o.forme(Bo('sol', None, V(0, -0.05, (LZ0 + LZ1) / 2), V(LX, 0.05, (LZ1 - LZ0) / 2), paint=sol))
    # Les maisons voisines : façade à z = 0, comme la boulangerie (le pied de maison() est le centre de la maison).
    maisons = ((-3.12, 1.4, 3.0, 'mur1', 'toit', 'porte1'), (3.12, 1.4, 3.3, 'mur2', 'toit2', 'porte2'),
               (-6.2, 1.5, 2.6, 'mur3', 'toit2', 'porte3'), (6.3, 1.6, 2.9, 'mur4', 'toit', 'porte1'))
    for n, (x, lx, h, mur, toit, porte) in enumerate(maisons):
        maison(o, n, (x, 0.0, -0.9), lx, 0.9, h, K[mur], K[toit], 0.0, vitre=K['vitre'], porte=K[porte], cadre=K['cadre'], enterre=0.05, fenetre=0.085)
        o.forme(Bo(f'seuil{n}', None, V(x, 0.03, 0.08), V(0.32, 0.03, 0.08), couleur=K['pierre']))
    # Au bout de la rue, à gauche, un arbre derrière un muret.
    o.forme(Bo('muret', None, V(-6.2, 0.2, 2.2), V(1.4, 0.2, 0.12), couleur=K['pierre']))
    o.forme(Cy('tronc', None, V(-6.6, 0, 1.6), V(-6.6, 1.6, 1.6), 0.09, 0.06, couleur=K['tronc'], cotes=8))
    for i, (dx, dy, r, c) in enumerate(((0, 2.0, 0.7, 'feuille'), (-0.4, 1.7, 0.5, 'feuille2'), (0.4, 1.8, 0.5, 'feuille2'), (0.1, 2.5, 0.45, 'feuille2'))):
        o.forme(E(f'feuillage{i}', None, V(-6.6 + dx, dy, 1.6), V(r, r * 0.85, r), couleur=K[c], maille=0.3))
    return o
