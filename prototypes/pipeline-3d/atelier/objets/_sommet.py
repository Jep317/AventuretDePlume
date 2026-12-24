# Les objets du sommet (lot FD1, chapitre de la fête, 24/12) : la Grande Lanterne vue DE PRÈS, son cristal fendu, sa porte,
# l'estrade, la grande table, les mâts. Le « _ » : ce n'est pas un objet ; chaque sommet_*.py appelle une fonction d'ici.
#
# La Lanterne garde les mesures et les couleurs de halte_lanterne (la même, vue de loin) : tour de 4,2 m, cristal à
# CC. Le cristal est un objet à part : à la fête, une lumière prend sa place (accroche « lumiere »). Aucun texte n'est peint :
# la règle des gardiens est une étiquette (« regle »). Les places où l'on accroche une décoration s'appellent « deco.* » : la page
# les trouve toutes par ce nom (src/sommet-monde.ts, emplacements).
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Ry, Rz, T, V
from fabrique.matieres import bois, k_nappe, nappe, pierre, planche, ton
from fabrique.ouvrage import Objet
from objets.halte_lanterne import CC, HT

PIERRE, JOINT, FER, TOIT, OR, CRISTAL, CRISTAL2, FELE, PORTE = '#CFC6B4', '#A69C88', '#2E3238', '#3E5B73', '#D9B44A', '#F4E7A2', '#E8D27A', '#5A4A2A', '#5E4430'
PORTE_L, PORTE_H, PORTE_Z = 0.42, 1.5, 1.62        # demi-largeur, hauteur, devant du mur
SOL = 0.32                                         # le dessus des deux marches rondes, où la tour est posée
CAGE = 1.15


def _objet(ident, nom, image=512, lisse=False):
    return Objet(ident, nom, image=image, mode='assemble', lisse=lisse)


def _rayon(y):
    """Le rayon de la tour à la hauteur y (comme halte_lanterne)."""
    return 1.55 + (1.25 - 1.55) * y / HT


def lanterne():
    o = _objet('sommet_lanterne', 'La Grande Lanterne, vue de près', 1024)
    K = o.couleurs(pierre=PIERRE, joint=JOINT, fer=FER, toit=TOIT, or_=OR, sombre='#241D18', marche='#4A3E33', vitre='#F3C76A')
    g = np.random.default_rng(12)

    def dalle(P):
        return ton('pierre', 1.7 + 0.8 * k_nappe(P, 0.0, 1.0, 0.5))
    o.forme(Cy('marche0', None, V(0, -0.3, 0), V(0, SOL / 2, 0), 2.35, 2.3, paint=dalle, cotes=24, proxy='meuble', partie='meuble'))
    o.forme(Cy('marche1', None, V(0, 0, 0), V(0, SOL, 0), 1.98, 1.95, paint=dalle, cotes=24))

    # la tour : un fût de mortier, et de vraies pierres en saillie, d'une assise à l'autre décalées
    o.forme(Cy('fut', None, V(0, SOL, 0), V(0, HT, 0), _rayon(SOL) - 0.06, _rayon(HT) - 0.06, couleur=K['joint'], cotes=20, proxy='meuble', partie='meuble'))
    n, assises = 15, 9
    h = (HT - 0.12 - SOL) / assises
    for a in range(assises):
        y = SOL + (a + 0.5) * h
        r = _rayon(y)
        for i in range(n):
            ang = (i + 0.5 * (a % 2)) * 2 * np.pi / n
            x, z = np.sin(ang) * r, np.cos(ang) * r
            if z > 0 and abs(x) < PORTE_L + 0.26 and y < PORTE_H + SOL + 0.22:
                continue                                        # la porte et son cadre
            w = np.pi * r / n - 0.018
            k = 0.86 + 0.18 * g.random()
            o.forme(Bo(f'p{a}_{i}', None, V(np.sin(ang) * (r - 0.09), y, np.cos(ang) * (r - 0.09)), V(w, h / 2 - 0.012, 0.09 + 0.018 * g.random()),
                       R=Ry(ang) @ Rz(0.012 * g.standard_normal()), couleur=K['pierre'] * k))
    # la porte : le fond sombre où montent des marches, le cadre de grosses pierres, le seuil
    def dedans(P):
        col = np.tile(K['sombre'], (len(P), 1))
        q = P[:, 1] - SOL - (P[:, 0] + PORTE_L) * 0.9
        col[(q < 0) & (((P[:, 1] - SOL) % 0.17) < 0.12)] = K['marche']
        return col
    o.forme(Bo('dedans', None, V(0, SOL + PORTE_H / 2, PORTE_Z - 0.17), V(PORTE_L, PORTE_H / 2, 0.02), paint=dedans))
    for s in (-1, 1):
        for i in range(4):
            hh = PORTE_H / 8
            o.forme(Bo(f'jambage{s}{i}', None, V(s * (PORTE_L + 0.1), SOL + hh * (2 * i + 1), PORTE_Z - 0.12), V(0.1 + 0.025 * (i % 2), hh - 0.01, 0.19), couleur=K['pierre'] * (0.93 + 0.08 * g.random())))
    for i in range(5):                                          # l'arc : cinq claveaux
        t = (i - 2) * 0.42
        o.forme(Bo(f'claveau{i}', None, V(np.sin(t) * 0.56, SOL + PORTE_H - 0.34 + np.cos(t) * 0.52, PORTE_Z - 0.12), V(0.115, 0.13, 0.2 + (0.03 if i == 2 else 0)), R=Rz(-t),
                   couleur=K['or_'] if i == 2 else K['pierre'] * (0.93 + 0.08 * g.random())))
    o.forme(Bo('seuil', None, V(0, SOL + 0.02, PORTE_Z + 0.02), V(PORTE_L + 0.16, 0.03, 0.17), paint=dalle))
    # deux petites fenêtres dans la montée de l'escalier
    for i, (ang, y) in enumerate(((0.55, 2.35), (-0.45, 3.2))):
        r = _rayon(y)
        o.forme(Bo(f'cadre{i}', None, V(np.sin(ang) * r, y, np.cos(ang) * r), V(0.2, 0.3, 0.07), R=Ry(ang), couleur=K['pierre'] * 1.03))
        o.forme(Bo(f'vitre{i}', None, V(np.sin(ang) * (r + 0.05), y, np.cos(ang) * (r + 0.05)), V(0.11, 0.21, 0.03), R=Ry(ang), couleur=K['vitre']))
        o.forme(Bo(f'croisee{i}', None, V(np.sin(ang) * (r + 0.085), y, np.cos(ang) * (r + 0.085)), V(0.012, 0.21, 0.01), R=Ry(ang), couleur=K['fer']))
        o.accroche(f'fenetre.{i}', [np.sin(ang) * (r + 0.16), y, np.cos(ang) * (r + 0.16)])

    # la galerie : des corbeaux de pierre, un plancher, une rambarde de fer
    for i in range(16):
        ang = i * np.pi / 8
        o.forme(Bo(f'corbeau{i}', None, V(np.sin(ang) * 1.45, HT - 0.12, np.cos(ang) * 1.45), V(0.09, 0.12, 0.28), R=Ry(ang), couleur=K['pierre'] * 0.92))
    RG = 1.98
    o.forme(Cy('galerie', None, V(0, HT, 0), V(0, HT + 0.16, 0), RG, paint=lambda P: ton('pierre', 2.2 - 0.6 * (np.hypot(P[:, 0], P[:, 2]) > RG - 0.05)), cotes=24))
    for i in range(24):
        ang = i * np.pi / 12
        x, z = np.sin(ang) * (RG - 0.07), np.cos(ang) * (RG - 0.07)
        gros = i % 3 == 0
        o.forme(Cy(f'barreau{i}', None, V(x, HT + 0.14, z), V(x, HT + (0.68 if gros else 0.6), z), 0.026 if gros else 0.013, couleur=K['fer'], cotes=6))
        if gros:
            o.forme(E(f'pomme{i}', None, V(x, HT + 0.72, z), V(0.045, 0.045, 0.045), couleur=K['or_'], maille=0.3))
    for y in (0.6, 0.36):
        o.forme(T(f'rampe{y}', None, V(0, HT + y, 0), RG - 0.07, 0.02, couleur=K['fer'], maille=0.7))

    # la cage : huit montants (une ouverture en face de la porte), deux cercles, un socle doré qui porte la lumière
    o.forme(Cy('socle', None, V(0, HT + 0.16, 0), V(0, HT + 0.34, 0), 0.62, 0.5, couleur=K['or_'], cotes=12))
    o.forme(Cy('coupe', None, V(0, HT + 0.34, 0), V(0, HT + 0.46, 0), 0.34, 0.44, couleur=K['or_'] * 0.85, cotes=12))
    for i in range(8):
        ang = (i + 0.5) * np.pi / 4
        x, z = np.sin(ang) * CAGE, np.cos(ang) * CAGE
        o.forme(Cy(f'montant{i}', None, V(x, HT + 0.14, z), V(x, HT + 2.62, z), 0.045, couleur=K['fer'], cotes=6))
        o.forme(C(f'console{i}', None, V(x, HT + 2.3, z), V(x * 1.24, HT + 2.6, z * 1.24), 0.028, couleur=K['fer'], maille=0.4))
        if i != 7:                                               # devant, on passe
            b = (i + 1.5) * np.pi / 4
            o.forme(C(f'traverse{i}', None, V(x, HT + 1.42, z), V(np.sin(b) * CAGE, HT + 1.42, np.cos(b) * CAGE), 0.018, couleur=K['fer'], maille=0.4))
    # le toit : trois troncs qui font une cloche, des nervures dorées, la flèche
    prof = ((2.58, 1.52), (2.86, 1.34), (3.24, 0.98), (3.56, 0.42), (3.72, 0.12))
    o.forme(Cy('sous_toit', None, V(0, HT + 2.5, 0), V(0, HT + 2.6, 0), 1.44, 1.52, couleur=K['or_'], cotes=16))
    for i in range(len(prof) - 1):
        (y0, r0), (y1, r1) = prof[i], prof[i + 1]
        o.forme(Cy(f'toit{i}', None, V(0, HT + y0, 0), V(0, HT + y1, 0), r0, r1, couleur=K['toit'] * (0.94 + 0.05 * i), cotes=16))
        for j in range(8):
            ang = j * np.pi / 4
            o.forme(C(f'nervure{i}{j}', None, V(np.sin(ang) * r0, HT + y0, np.cos(ang) * r0), V(np.sin(ang) * r1, HT + y1, np.cos(ang) * r1), 0.028, couleur=K['or_'], maille=0.3))
    o.forme(E('boule', None, V(0, HT + 3.8, 0), V(0.15, 0.15, 0.15), couleur=K['or_'], maille=0.5))
    o.forme(Cy('fleche', None, V(0, HT + 3.9, 0), V(0, HT + 4.5, 0), 0.05, 0.0, couleur=K['or_'], cotes=6))

    # la règle des gardiens, gravée dans une grande pierre dressée au pied, à droite de la porte
    ang = 0.62
    n_, d = V(np.sin(ang), 0, np.cos(ang)), 2.42
    c = n_ * d
    bas = nappe('pierre', 1.5, 2.2, 0.4)
    Rs = Ry(ang) @ Rx(-0.14)
    o.forme(Bo('stele', None, c + V(0, 0.5, 0), V(0.66, 0.5, 0.09), R=Rs, paint=bas, proxy='meuble', partie='meuble'))
    o.forme(Bo('stele_haut', None, c + Rs @ V(0, 0.53, 0) + V(0, 0.5, 0), V(0.5, 0.09, 0.085), R=Rs, paint=bas))
    o.forme(Bo('stele_creux', None, c + V(0, 0.52, 0) + Rs @ V(0, 0, 0.088), V(0.58, 0.36, 0.006), R=Rs, couleur=K['pierre'] * 1.02))
    face = Rs @ V(0, 0, 1)
    o.etiquette('regle', c + V(0, 0.52, 0) + Rs @ V(0, 0, 0.0975), 1.08, 0.62, normale=face, haut=Rs @ V(0, 1, 0))
    for i in range(5):
        q = c + Ry(ang) @ V(-0.7 + 0.35 * i, 0.03, 0.12 + 0.05 * (i % 2))
        o.forme(E(f'calage{i}', None, q, V(0.16, 0.1, 0.12), paint=bas, maille=0.25))

    o.accroche('cristal', [0, CC, 0], normale=[0, 1, 0], haut=[0, 0, -1])
    o.accroche('lumiere', [0, HT + 0.46, 0], normale=[0, 1, 0], haut=[0, 0, -1])
    o.accroche('gonds', [-PORTE_L, SOL + 0.02, PORTE_Z - 0.03], normale=[0, 1, 0], haut=[0, 0, -1])
    for i in range(8):                                           # la guirlande fait le tour de la rambarde
        ang = (i + 0.5) * np.pi / 4
        o.accroche(f'deco.galerie{i}', [np.sin(ang) * (RG - 0.02), HT + 0.6, np.cos(ang) * (RG - 0.02)], normale=[0, 1, 0], haut=[-np.sin(ang), 0, -np.cos(ang)])
    o.place('porte', (0, 2.1), np.pi, y=SOL / 2)
    o.place('galerie', (0, 1.56), np.pi, y=HT + 0.16)
    o.zone('porte', [0, SOL + PORTE_H / 2, PORTE_Z], [PORTE_L + 0.15, PORTE_H / 2 + 0.1, 0.25])
    o.zone('cage', [0, HT + 1.4, 0], [CAGE + 0.1, 1.3, CAGE + 0.1])
    o.zone('regle', c + V(0, 0.55, 0), [0.75, 0.6, 0.6])
    o.decor()
    return o


def porte():
    """Le battant de la tour. Origine : le gond du bas ; il va vers +x, son devant vers +z."""
    o = _objet('sommet_porte', 'La porte de la Grande Lanterne', 256)
    K = o.couleurs(fer=FER, or_=OR)
    n = 4
    w = PORTE_L / n
    for i in range(n):
        o.forme(Bo(f'planche{i}', None, V(w * (2 * i + 1), 0.72 + 0.03 * np.sin(np.pi * (i + 0.5) / n), 0), V(w - 0.004, 0.7 + 0.03 * np.sin(np.pi * (i + 0.5) / n), 0.03), paint=bois(pas=0.07), proxy='meuble' if i == 0 else None))
    for i, y in enumerate((0.3, 1.1)):
        o.forme(Bo(f'penture{i}', None, V(0.34, y, 0.036), V(0.34, 0.035, 0.008), couleur=K['fer']))
    o.forme(T('anneau', None, V(0.7, 0.68, 0.06), 0.06, 0.012, R=Rx(np.pi / 2), couleur=K['or_'], maille=0.5))
    # une petite lanterne découpée dans le bois : la marque des gardiens
    o.forme(Bo('marque', None, V(0.42, 0.9, 0.034), V(0.05, 0.07, 0.005), couleur=K['or_']))
    o.forme(Cy('marque_haut', None, V(0.42, 0.97, 0.034), V(0.42, 1.04, 0.034), 0.05, 0.004, couleur=K['or_'], cotes=4))
    return o


def cristal():
    """Le grand cristal, fendu de haut en bas : deux morceaux qui s'écartent. Origine : son milieu (accroche « cristal »)."""
    o = _objet('sommet_cristal', 'Le cristal fendu', 256)
    K = o.couleurs(clair=CRISTAL, fonce=CRISTAL2, fele=FELE)

    def facettes(P):
        a = np.arctan2(P[:, 2], P[:, 0]) / (2 * np.pi) * 6
        col = np.tile(K['clair'], (len(P), 1))
        col[np.floor(a).astype(int) % 2 == 0] = K['fonce']
        return col
    def morceau(nom, c, inc, r, haut, bas):
        R = Rz(inc)
        o.forme(Cy(nom + '_haut', None, V(*c), V(*c) + R @ V(0, haut, 0), r, 0.0, paint=facettes, cotes=6))
        o.forme(Cy(nom + '_bas', None, V(*c), V(*c) + R @ V(0, -bas, 0), r, 0.12, paint=facettes, cotes=6))
    morceau('grand', (-0.2, 0.04, 0), 0.06, 0.56, 1.1, 0.92)
    morceau('petit', (0.4, -0.12, 0.06), -0.17, 0.36, 0.86, 0.72)
    morceau('bout', (0.12, -0.42, 0.42), -0.3, 0.17, 0.42, 0.4)
    # la fêlure, sombre, dans la fente, et sur la face du grand morceau
    for i, (x0, y0, x1, y1) in enumerate(((0.2, 0.55, 0.12, 0.25), (0.12, 0.25, 0.24, 0.0), (0.24, 0.0, 0.1, -0.35), (0.1, -0.35, 0.16, -0.7))):
        o.forme(C(f'fele{i}', None, V(x0, y0, 0.1), V(x1, y1, 0.12), 0.035, couleur=K['fele'], maille=0.3))
    for i, (x0, y0, x1, y1) in enumerate(((-0.32, 0.5, -0.18, 0.26), (-0.18, 0.26, -0.3, 0.04), (-0.3, 0.04, -0.14, -0.3))):
        z = lambda y: 0.5 * (1 - abs(y) / 1.1) + 0.012
        o.forme(C(f'fil{i}', None, V(x0, y0, z(y0)), V(x1, y1, z(y1)), 0.012, couleur=K['fele'], maille=0.3))
    # deux éclats tombés sur la galerie
    for i, (x, z, r) in enumerate(((0.9, 0.95, 0.12), (-0.55, 1.35, 0.08))):
        o.forme(Cy(f'eclat{i}', None, V(x, HT + 0.18 - CC, z), V(x + r * 1.6, HT + 0.24 - CC, z + r), r, 0.0, paint=facettes, cotes=5))
    return o


ESTRADE = (1.75, 0.95, 0.3)          # demi-longueur, demi-profondeur, hauteur du plancher


def estrade():
    """L'estrade des musiciens : un plancher sur des rondins, deux marches à gauche, deux mâts et une traverse au fond."""
    o = _objet('sommet_estrade', "L'estrade", 512)
    K = o.couleurs(rouge='#C0533A', creme='#F7EFE0', or_=OR, vert='#4F8A3C')
    L, P_, H = ESTRADE
    n = 9
    for i in range(n):
        z = -P_ + (2 * i + 1) * P_ / n
        o.forme(Bo(f'planche{i}', None, V(0.02 * (i % 2), H - 0.025, z), V(L, 0.025, P_ / n - 0.006), paint=planche(pas=0.06), proxy='meuble' if i == 4 else None, partie='meuble'))
    for i in range(5):
        x = -L + 0.2 + i * (2 * L - 0.4) / 4
        o.forme(Cy(f'rondin{i}', None, V(x, 0.125, -P_ + 0.05), V(x, 0.125, P_ - 0.06), 0.125, paint=bois((0, 0, 1)), cotes=8))
    for i in range(12):                                         # le volant de tissu, devant
        x = -L + (2 * i + 1) * L / 12
        o.forme(Cy(f'feston{i}', None, V(x, H - 0.03, P_ + 0.012), V(x, H - 0.2, P_ + 0.012), L / 12, 0.01, couleur=K['rouge' if i % 2 else 'creme'], cotes=3))
    o.forme(Bo('marche', None, V(-L - 0.18, 0.07, 0.35), V(0.2, 0.07, 0.4), paint=planche((0, 0, 1))))
    for s in (-1, 1):
        o.forme(Cy(f'mat{s}', None, V(s * (L - 0.08), 0, -P_ + 0.06), V(s * (L - 0.08), 2.25, -P_ + 0.06), 0.05, 0.04, paint=bois(), cotes=8))
        o.forme(E(f'boule{s}', None, V(s * (L - 0.08), 2.3, -P_ + 0.06), V(0.075, 0.075, 0.075), couleur=K['or_'], maille=0.35))
        o.accroche(f'deco.mat{s}', [s * (L - 0.08), 2.12, -P_ + 0.13], normale=(0, 1, 0), haut=(0, 0, -1))
    o.forme(C('traverse', None, V(-L + 0.08, 2.08, -P_ + 0.06), V(L - 0.08, 2.08, -P_ + 0.06), 0.032, paint=bois((1, 0, 0)), maille=0.4))
    o.accroche('deco.banderole', [0, 2.04, -P_ + 0.1], normale=(0, 0, 1), haut=(0, 1, 0))
    o.appui('plancher', H, 2 * L - 0.1, 2 * P_ - 0.1)
    for nom, x, z in (('musicien.1', -1.05, -0.2), ('musicien.2', 0.05, -0.35), ('musicien.3', 1.1, -0.2), ('devant', 0.0, 0.45)):
        o.place(nom, (x, z), 0.0, y=H)
    o.zone('estrade', [0, 0.9, 0], [L + 0.1, 0.9, P_ + 0.1])
    return o


TABLE = (1.9, 0.4, 0.5)              # demi-longueur, demi-largeur, hauteur (celle de place_grande_table)
ASSISE = 0.28


def table():
    """La grande table de la fête, nue (elle se dresse à la fête), et ses deux bancs : dix places assises."""
    o = _objet('sommet_table', 'La grande table du sommet', 512)
    L, P_, H = TABLE
    for i in range(4):
        z = -P_ + (2 * i + 1) * P_ / 4
        o.forme(Bo(f'planche{i}', None, V(0.03 * (i % 2 - 0.5), H - 0.022, z), V(L, 0.022, P_ / 4 - 0.004), paint=planche(pas=0.06), proxy='meuble' if i in (1, 2) else None, partie='meuble'))
    for i, x in enumerate((-L + 0.35, 0.0, L - 0.35)):
        for s in (-1, 1):
            o.forme(C(f'pied{i}{s}', None, V(x, 0.02, s * 0.34), V(x, H - 0.05, s * -0.18), 0.035, paint=bois((0, 1, 0.8 * s)), maille=0.4))
        o.forme(Bo(f'lien{i}', None, V(x, H - 0.065, 0), V(0.04, 0.022, P_ - 0.04), paint=bois((0, 0, 1))))
    for s in (-1, 1):
        o.forme(Bo(f'banc{s}', None, V(0, ASSISE - 0.025, s * 0.72), V(L - 0.05, 0.025, 0.13), paint=planche(pas=0.05), proxy='meuble', partie='meuble'))
        for i, x in enumerate((-L + 0.3, 0.0, L - 0.3)):
            o.forme(Bo(f'pied_banc{s}{i}', None, V(x, (ASSISE - 0.05) / 2, s * 0.72), V(0.04, (ASSISE - 0.05) / 2, 0.1), paint=bois()))
        for i in range(5):
            o.place(f"{'devant' if s > 0 else 'fond'}.{i + 1}", (-L + 0.38 + i * 0.76, s * 0.72), 0.0 if s < 0 else np.pi, assise=ASSISE)
    o.appui('dessus', H, 2 * L, 2 * P_)
    for i, x in enumerate((-1.2, 0.0, 1.2)):
        o.accroche(f'deco.table{i}', [x, H, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('table', [0, 0.5, 0], [L + 0.1, 0.5, 0.9])
    return o


def mat():
    """Un mât de fête, calé dans un tas de pierres : on y accroche guirlandes et lampions."""
    o = _objet('sommet_mat', 'Le mât de fête', 256)
    K = o.couleurs(rouge='#C0533A', creme='#F7EFE0', or_=OR)
    H = 2.6

    def raye(P):
        col = np.tile(K['creme'], (len(P), 1))
        col[((P[:, 1] * 2.2 + np.arctan2(P[:, 2], P[:, 0]) / (2 * np.pi)) % 1) < 0.42] = K['rouge']
        return col
    o.forme(Cy('mat', None, V(0, 0, 0), V(0, H, 0), 0.055, 0.04, paint=raye, cotes=10, proxy='meuble'))
    o.forme(E('boule', None, V(0, H + 0.05, 0), V(0.085, 0.085, 0.085), couleur=K['or_'], maille=0.4))
    for i in range(6):
        a = i * np.pi / 3
        o.forme(E(f'pierre{i}', None, V(np.sin(a) * 0.17, 0.06, np.cos(a) * 0.17), V(0.13, 0.1 + 0.02 * (i % 3), 0.12), paint=pierre(), maille=0.25))
    for i, s in enumerate((-1, 1)):
        o.forme(C(f'crochet{i}', None, V(0, H - 0.2, 0), V(s * 0.14, H - 0.16, 0), 0.016, couleur=K['or_'], maille=0.3))
    o.accroche('deco.haut', [0, H - 0.16, 0.06], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('deco.lampion', [0.14, H - 0.2, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    return o
