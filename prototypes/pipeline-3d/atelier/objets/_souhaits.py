# La boîte à souhaits de la place (jeu annexe 13, lot JA6) et ce que le village construit quand l'enfant a choisi : un
# kiosque à musique, une grande balançoire à deux sièges, ou une grande table. Tout à la taille des petits habitants
# (une porte = 1,35), couleurs de la charte (rouge des toits, crème, bois), origine au sol, au milieu ; l'avant est en +z.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V
from fabrique.matieres import bois, planche
from fabrique.ouvrage import Objet

ROUGE, CREME, VERT, OR, BLEU = '#C0533A', '#F7EFE0', '#4F8A3C', '#E0A93C', '#3E7DB8'


def boite():
    """Une boîte en bois sur son pied : la fente en haut, l'étiquette « SOUHAITS » devant (le jeu l'écrit), un toit pointu."""
    o = Objet('place_souhaits', 'La boîte à souhaits', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(rouge=ROUGE, creme=CREME, or_=OR, fonce='#4A2A1E', papier='#FFFDF6')
    o.forme(Bo('pied', None, V(0, 0.27, 0), V(0.05, 0.27, 0.05), paint=bois()))
    o.forme(Bo('socle', None, V(0, 0.03, 0), V(0.16, 0.03, 0.13), paint=planche()))

    def caisse(P):
        col = np.tile(K['creme'], (len(P), 1))
        devant = P[:, 2] > 0.139
        col[~devant] = K['rouge']
        col[(np.abs(P[:, 0]) > 0.225) | (P[:, 1] < 0.565) | (P[:, 1] > 0.945)] = K['rouge']
        col[devant & (np.abs(P[:, 0]) < 0.13) & (np.abs(P[:, 1] - 0.88) < 0.014)] = K['fonce']
        return col
    o.forme(Bo('caisse', None, V(0, 0.755, 0), V(0.25, 0.215, 0.14), paint=caisse))
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'toit{i}', None, V(0, 1.03, s * 0.085), V(0.3, 0.014, 0.12), R=_rx(s * 0.6), couleur=K['rouge']))
    o.forme(E('boule', None, V(0, 1.12, 0), V(0.035, 0.035, 0.035), couleur=K['or_'], maille=0.35))
    # Un papier plié qui dépasse de la fente.
    o.forme(Bo('mot', None, V(0.04, 0.9, 0.145), V(0.05, 0.03, 0.004), R=_rx(-0.35), couleur=K['papier']))
    o.etiquette('nom', [0, 0.7, 0.1415], 0.42, 0.2)
    o.zone('boite', [0, 0.72, 0.02], [0.32, 0.45, 0.2])
    return o


def _rx(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


R_KIOSQUE, SOL_KIOSQUE, HAUT_KIOSQUE = 0.95, 0.16, 1.62


def kiosque():
    """Huit poteaux, une estrade ronde, un toit rayé : on y monte par devant (+z). Un petit pupitre à musique au fond."""
    o = Objet('place_kiosque', 'Le kiosque', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(rouge=ROUGE, creme=CREME, or_=OR, vert=VERT, pierre='#B5AC9C')
    R, S, H = R_KIOSQUE, SOL_KIOSQUE, HAUT_KIOSQUE
    o.forme(Cy('base', None, V(0, 0, 0), V(0, S - 0.03, 0), R + 0.06, couleur=K['pierre'], cotes=16))
    o.forme(Cy('plancher', None, V(0, S - 0.03, 0), V(0, S, 0), R + 0.09, paint=planche(), cotes=16))
    o.forme(Bo('marche', None, V(0, 0.04, R + 0.18), V(0.32, 0.04, 0.13), couleur=K['pierre']))
    pts = [V((R - 0.06) * np.sin((k + 0.5) * np.pi / 4), 0, (R - 0.06) * np.cos((k + 0.5) * np.pi / 4)) for k in range(8)]
    for k, p in enumerate(pts):
        o.forme(Cy(f'poteau{k}', None, p + V(0, S, 0), p + V(0, H, 0), 0.03, couleur=K['creme'], cotes=8))
        o.forme(E(f'fleur{k}', None, p + V(0, H - 0.1, 0), V(0.075, 0.06, 0.075), couleur=K['vert'], maille=0.35))
        q = pts[(k + 1) % 8]
        o.forme(C(f'poutre{k}', None, p + V(0, H, 0), q + V(0, H, 0), 0.032, couleur=K['or_'], maille=0.4))
        if k == 7:
            continue                                            # l'entrée, devant
        for j, y in enumerate((0.16, 0.42)):
            o.forme(C(f'rampe{k}{j}', None, p + V(0, S + y, 0), q + V(0, S + y, 0), 0.018, couleur=K['rouge'], maille=0.4))
        for j in range(1, 4):
            m = p + (q - p) * j / 4
            o.forme(Cy(f'barreau{k}{j}', None, m + V(0, S, 0), m + V(0, S + 0.42, 0), 0.01, couleur=K['creme'], cotes=5))

    def raye(P):
        a = np.arctan2(P[:, 0], P[:, 2]) / (np.pi / 8)
        col = np.tile(K['creme'], (len(P), 1))
        col[np.floor(a).astype(int) % 2 == 0] = K['rouge']
        return col
    o.forme(Cy('toit', None, V(0, H + 0.02, 0), V(0, H + 0.62, 0), R + 0.2, 0.05, paint=raye, cotes=16))
    o.forme(Cy('lambrequin', None, V(0, H - 0.04, 0), V(0, H + 0.025, 0), R + 0.2, paint=raye, cotes=16))
    o.forme(E('boule', None, V(0, H + 0.68, 0), V(0.07, 0.09, 0.07), couleur=K['or_'], maille=0.35))
    # Le pupitre et sa partition, au fond.
    o.forme(Cy('pupitre', None, V(-0.3, S, -0.45), V(-0.3, S + 0.42, -0.45), 0.014, couleur=K['or_'], cotes=6))
    o.forme(Bo('partition', None, V(-0.3, S + 0.48, -0.45), V(0.12, 0.085, 0.008), R=_rx(-0.3), couleur=K['creme']))
    o.place('chef', (-0.28, 0.12), 0.25, y=S)
    o.place('danse', (0.34, 0.2), -0.35, y=S)
    o.zone('kiosque', [0, 1.0, 0], [1.05, 1.0, 1.05])
    return o


PH, PL = 1.75, 1.05          # la balançoire : hauteur de la poutre, demi-largeur


def balancoire():
    """Un grand portique peint, à deux sièges (rue_jeux_siege, que la page balance), des fanions sur la poutre."""
    o = Objet('place_balancoire', 'La balançoire de la place', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(rouge=ROUGE, creme=CREME, bleu=BLEU, or_=OR, vert=VERT)
    for s in (-1, 1):
        for d in (-1, 1):
            o.forme(C(f'pied{s}{d}', None, V(s * (PL + 0.1), 0, d * 0.5), V(s * PL, PH, 0), 0.045, couleur=K['bleu'], maille=0.4))
        o.forme(C(f'traverse{s}', None, V(s * (PL + 0.06), 0.62, -0.32), V(s * (PL + 0.06), 0.62, 0.32), 0.026, couleur=K['creme'], maille=0.4))
        o.forme(E(f'boule{s}', None, V(s * (PL + 0.12), PH, 0), V(0.075, 0.075, 0.075), couleur=K['or_'], maille=0.35))
    o.forme(C('poutre', None, V(-PL - 0.1, PH, 0), V(PL + 0.1, PH, 0), 0.055, couleur=K['rouge'], maille=0.4))
    for k in range(9):
        x = -0.92 + k * 0.23
        o.forme(Cy(f'fanion{k}', None, V(x, PH - 0.03, 0.07), V(x, PH - 0.17, 0.07), 0.07, 0.004, couleur=(K['creme'], K['or_'], K['vert'])[k % 3], cotes=3))
    for i, s in enumerate((-1, 1)):
        o.accroche(f'siege.{i}', [s * 0.48, PH - 0.04, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('balancoire', [0, 0.9, 0], [1.2, 0.95, 0.5])
    return o


TABLE_H, TABLE_L = 0.5, 1.15


def table():
    """Une grande table et ses deux bancs, une nappe rayée, de quoi manger pour tous, une guirlande entre deux mâts."""
    o = Objet('place_grande_table', 'La grande table', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(rouge=ROUGE, creme=CREME, or_=OR, vert=VERT, bleu=BLEU, pain='#D9964A', soupe='#E3A23C', cerise='#D8343C', pot='#7A5230')
    L, H = TABLE_L, TABLE_H
    o.forme(Bo('plateau', None, V(0, H - 0.02, 0), V(L, 0.02, 0.33), paint=planche()))

    def nappe(P):
        col = np.tile(K['creme'], (len(P), 1))
        col[np.abs(P[:, 2]) > 0.17] = K['rouge']
        col[(np.floor(P[:, 0] / 0.09) % 2 == 0) & (np.abs(P[:, 2]) > 0.1)] = K['creme']
        return col
    o.forme(Bo('nappe', None, V(0, H + 0.004, 0), V(L - 0.12, 0.004, 0.25), paint=nappe))
    for s in (-1, 1):
        for d in (-1, 1):
            o.forme(C(f'pied{s}{d}', None, V(s * (L - 0.15), 0, d * 0.27), V(s * (L - 0.22), H - 0.04, d * 0.1), 0.035, paint=bois()))
        o.forme(Bo(f'banc{s}', None, V(0, 0.26, s * 0.58), V(L - 0.05, 0.02, 0.11), paint=planche()))
        for d in (-1, 1):
            o.forme(Bo(f'pied_banc{s}{d}', None, V(d * (L - 0.25), 0.12, s * 0.58), V(0.035, 0.12, 0.09), paint=bois()))
        # Les deux mâts, derrière la table.
        o.forme(Cy(f'mat{s}', None, V(s * (L + 0.12), 0, -0.86), V(s * (L + 0.12), 1.55, -0.86), 0.03, couleur=K['bleu'], cotes=8))
        o.forme(E(f'boule{s}', None, V(s * (L + 0.12), 1.58, -0.86), V(0.055, 0.055, 0.055), couleur=K['or_'], maille=0.35))
    # La guirlande : elle pend un peu au milieu, des lanternes de papier de toutes les couleurs.
    n = 10
    g = [V(-(L + 0.12) + k * 2 * (L + 0.12) / n, 1.5 - 0.22 * (1 - (2 * k / n - 1) ** 2), -0.86) for k in range(n + 1)]
    for k in range(n):
        o.forme(C(f'fil{k}', None, g[k], g[k + 1], 0.007, couleur=K['pot'], maille=0.5))
        if k:
            o.forme(E(f'lanterne{k}', None, g[k] - V(0, 0.075, 0), V(0.05, 0.062, 0.05), couleur=(K['rouge'], K['or_'], K['vert'], K['creme'])[k % 4], maille=0.35))
    # Sur la table : la soupière, un grand pain, des bols, une coupe de cerises.
    y = H + 0.008
    o.forme(Cy('soupiere', None, V(0, y, 0), V(0, y + 0.13, 0), 0.09, 0.14, couleur=K['bleu'], cotes=14))
    o.forme(Cy('soupe', None, V(0, y + 0.12, 0), V(0, y + 0.134, 0), 0.125, couleur=K['soupe'], cotes=14))
    o.forme(C('pain', None, V(-0.52, y + 0.05, -0.03), V(-0.3, y + 0.05, 0.04), 0.05, couleur=K['pain'], maille=0.35))
    o.forme(Cy('coupe', None, V(0.42, y, 0), V(0.42, y + 0.06, 0), 0.06, 0.1, couleur=K['creme'], cotes=12))
    for k in range(6):
        a = k * np.pi / 3
        o.forme(E(f'cerise{k}', None, V(0.42 + 0.05 * np.cos(a), y + 0.075, 0.05 * np.sin(a)), V(0.026, 0.026, 0.026), couleur=K['cerise'], maille=0.35))
    for i, x in enumerate((-0.8, -0.25, 0.25, 0.8)):
        for d in (-1, 1):
            o.forme(Cy(f'bol{i}{d}', None, V(x, y, d * 0.21), V(x, y + 0.05, d * 0.21), 0.035, 0.06, couleur=(K['or_'], K['creme'])[i % 2], cotes=10))
    o.place('gauche', (-1.42, 0.12), 0.9)
    o.place('droite', (1.42, 0.12), -0.9)
    o.zone('table', [0, 0.6, -0.1], [1.25, 0.65, 0.8])
    return o
