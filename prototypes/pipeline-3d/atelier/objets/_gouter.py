# Les gourmandises de Rosalie et les plats de l'auberge (jeux annexes 1 et 28, lot JA1, 22/12). Les mêmes objets servent
# partout : sur les assiettes de la boutique, sur le plateau du client, offerts à un habitant, dessinés sur une étiquette
# (la page en fait une vignette). Un peu plus gros que nature, pour le doigt et pour qu'on les reconnaisse de loin.
# Origine posée, au milieu du dessous ; de face vers +z. Le préfixe « _ » : ce n'est pas un objet.
import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet

COUL = dict(dore='#DE9A48', cuit='#B9702F', clair='#F0C27A', creme='#FFF4DC', sucre='#FFFFFF', fraise='#D8343C', graine='#F6D77A',
            choco='#5E3520', pomme='#E9C46A', assiette='#FBF6EC', filet='#3E7DB8', feuille='#4F8A3C')


def gourmandise(nom, titre):
    o = Objet(f'gourmandise_{nom}', titre, image=256, mode='assemble', lisse=True)
    return o, o.couleurs(**COUL)


def _dore(K, y0, y1):
    """Cuit : plus foncé dessus, doré sur les flancs, clair dessous."""
    def f(P):
        k = np.clip((P[:, 1] - y0) / (y1 - y0), 0, 1)[:, None]
        bas = K['clair'] + (K['dore'] - K['clair']) * np.clip(k * 2, 0, 1)
        return bas + (K['cuit'] - bas) * np.clip(k * 2 - 1, 0, 1) * 0.75
    return f


def croissant():
    o, K = gourmandise('croissant', 'Un croissant')
    n, R = 7, 0.074
    for k in range(n):
        u = (k - (n - 1) / 2) / ((n - 1) / 2)
        a = u * 1.9
        gros = 0.042 * (1 - 0.68 * abs(u) ** 1.5)
        p = V(R * np.sin(a), gros * 0.92, R * (np.cos(a) - 0.45))
        o.forme(E(f'tour{k}', None, p, V(gros * 0.72, gros, gros * 1.05), R=Ry(a), paint=_dore(K, 0, 0.085 if k % 2 else 0.13), maille=0.55))
    return o


def brioche():
    o, K = gourmandise('brioche', 'Une brioche')
    o.forme(Cy('moule', None, V(0, 0, 0), V(0, 0.05, 0), 0.042, 0.068, paint=_dore(K, -0.03, 0.09), cotes=16))
    for k in range(8):
        a = k * np.pi / 4
        o.forme(E(f'cote{k}', None, V(0.053 * np.cos(a), 0.052, 0.053 * np.sin(a)), V(0.024, 0.024, 0.024), paint=_dore(K, 0, 0.1), maille=0.4))
    o.forme(E('corps', None, V(0, 0.058, 0), V(0.06, 0.038, 0.06), paint=_dore(K, 0, 0.11), maille=0.6))
    o.forme(E('tete', None, V(0, 0.105, 0), V(0.034, 0.031, 0.034), paint=_dore(K, 0.05, 0.13), maille=0.6))
    return o


def baguette():
    o, K = gourmandise('baguette', 'Une baguette')
    def peau(P):
        col = _dore(K, 0, 0.062)(P)
        u = ((P[:, 0] + P[:, 2] * 0.9) / 0.052) % 1
        col[(u < 0.24) & (P[:, 1] > 0.036)] = K['creme']
        return col
    o.forme(C('pain', None, V(-0.125, 0.03, 0), V(0.125, 0.03, 0), 0.029, paint=peau, maille=0.9))
    return o


def chou():
    o, K = gourmandise('chou', 'Un chou à la crème')
    o.forme(E('bas', None, V(0, 0.024, 0), V(0.05, 0.025, 0.05), paint=_dore(K, -0.02, 0.09), maille=0.6))
    for k in range(9):
        a = k * 2 * np.pi / 9
        o.forme(E(f'creme{k}', None, V(0.037 * np.cos(a), 0.052, 0.037 * np.sin(a)), V(0.019, 0.017, 0.019), couleur=K['creme'], maille=0.4))
    o.forme(E('chapeau', None, V(0, 0.076, 0), V(0.045, 0.027, 0.045), paint=_dore(K, 0.03, 0.12), maille=0.6))
    o.forme(E('sucre', None, V(0, 0.092, 0), V(0.03, 0.014, 0.03), couleur=K['sucre'], maille=0.4))
    return o


def chausson():
    o, K = gourmandise('chausson', 'Un chausson aux pommes')
    def peau(P):
        col = _dore(K, 0, 0.058)(P)
        # Les nervures d'une feuille, au couteau, et un œil où l'on voit la pomme.
        dessus = P[:, 1] > 0.02
        s = np.abs(((np.abs(P[:, 0]) * 0.8 + P[:, 2]) / 0.03) % 1 - 0.5) < 0.09
        col[dessus & (s | (np.abs(P[:, 0]) < 0.003))] = K['cuit'] * 0.8
        return col
    # Une demi-lune gonflée : un œuf aplati, son bord droit fermé d'un cordon pincé en rond.
    o.forme(E('ventre', None, V(0, 0.026, -0.004), V(0.082, 0.03, 0.05), paint=peau, maille=0.9))
    for k in range(11):
        a = np.pi * (k / 10)
        o.forme(E(f'pince{k}', None, V(0.08 * np.cos(a), 0.014, 0.012 + 0.044 * np.sin(a)), V(0.013, 0.012, 0.013), couleur=K['dore'], maille=0.35))
    o.forme(E('pomme', None, V(0, 0.053, 0.0), V(0.014, 0.005, 0.01), couleur=K['pomme'], maille=0.4))
    return o


def tarte():
    o, K = gourmandise('tarte', 'Une tarte aux fraises')
    o.forme(Cy('pate', None, V(0, 0, 0), V(0, 0.03, 0), 0.062, 0.076, couleur=K['dore'], cotes=22))
    o.forme(Cy('creme', None, V(0, 0.026, 0), V(0, 0.034, 0), 0.066, couleur=K['creme'], cotes=22))
    def fraise(P):
        col = np.tile(K['fraise'], (len(P), 1))
        col[(np.sin(P[:, 0] * 620) * np.sin(P[:, 1] * 620) * np.sin(P[:, 2] * 620)) > 0.42] = K['graine']
        return col
    pts = [(0, 0)] + [(0.044 * np.cos(k * np.pi / 3), 0.044 * np.sin(k * np.pi / 3)) for k in range(6)]
    for i, (x, z) in enumerate(pts):
        o.forme(E(f'fraise{i}', None, V(x, 0.045, z), V(0.019, 0.022, 0.019), paint=fraise, maille=0.5))
    return o


def sable():
    o, K = gourmandise('sable', 'Un sablé en étoile')
    # Une étoile à cinq branches, posée un peu relevée sur une cale (on voit sa forme).
    c, R = V(0, 0.058, 0.0), Rx(-0.95)
    for k in range(5):
        a = np.pi / 2 + k * 2 * np.pi / 5
        b = c + V(0.052 * np.cos(a), 0.052 * np.sin(a), 0) @ R.T
        o.forme(C(f'branche{k}', None, c, b, 0.026, 0.013, plat=0.45, face=V(0, 0, 1) @ R.T, couleur=K['clair'], maille=0.6))
        g = c + V(0.03 * np.cos(a), 0.03 * np.sin(a), 0.0125) @ R.T
        o.forme(E(f'grain{k}', None, g, V(0.006, 0.006, 0.006), couleur=K['sucre'], maille=0.3))
    o.forme(E('coeur', None, c + V(0, 0, 0.012) @ R.T, V(0.011, 0.011, 0.007), couleur=K['fraise'], maille=0.4))
    o.forme(Bo('cale', None, V(0, 0.018, -0.022), V(0.02, 0.018, 0.012), couleur=K['clair']))
    return o


# ─── Les plats de l'auberge : une base, ce qu'on y met, et la sauce (teintée par la page) ───────────────────────
SOUPLE = 0.075                         # la hauteur du dessus des bases : ce qu'on y met s'y pose


def plat(nom, titre):
    o = Objet(f'plat_{nom}', titre, image=256, mode='assemble', lisse=True)
    return o, o.couleurs(**COUL, bol='#E9DCC2', bol2='#3E7DB8', soupe='#E2A94E', salade='#7DB65A', salade2='#5E9C4B', carotte='#EE8433',
                         caillou='#9A958C', caillou2='#7F7A73', nuage='#FFFFFF', gris='#DCE6F0', laine='#C8403B', laine2='#F6EEDC',
                         mie='#EBC98C', or_='#E3A852')


def _assiette(o, K, r=0.14):
    o.forme(Cy('assiette', None, V(0, 0, 0), V(0, 0.014, 0), r * 0.7, r, couleur=K['assiette'], cotes=24))
    o.forme(T('bord', None, V(0, 0.014, 0), r * 0.97, 0.005, couleur=K['filet'], maille=0.6))


def base_soupe():
    o, K = plat('soupe', 'Une soupe')
    o.forme(Cy('bol', None, V(0, 0, 0), V(0, 0.07, 0), 0.07, 0.135, couleur=K['bol'], cotes=24))
    o.forme(T('bord', None, V(0, 0.071, 0), 0.132, 0.008, couleur=K['bol2'], maille=0.7))
    o.forme(Cy('soupe', None, V(0, 0.06, 0), V(0, SOUPLE, 0), 0.12, 0.125, couleur=K['soupe'], cotes=24))
    return o


def base_tarte():
    o, K = plat('tarte', 'Une tarte')
    _assiette(o, K, 0.15)
    o.forme(Cy('pate', None, V(0, 0.014, 0), V(0, 0.066, 0), 0.1, 0.125, couleur=K['dore'], cotes=22))
    o.forme(Cy('creme', None, V(0, 0.06, 0), V(0, SOUPLE - 0.004, 0), 0.11, couleur=K['creme'], cotes=22))
    for k in range(14):
        a = k * 2 * np.pi / 14
        o.forme(E(f'pli{k}', None, V(0.119 * np.cos(a), 0.068, 0.119 * np.sin(a)), V(0.018, 0.014, 0.018), couleur=K['cuit'], maille=0.35))
    return o


def base_salade():
    o, K = plat('salade', 'Une salade')
    o.forme(Cy('bol', None, V(0, 0, 0), V(0, 0.05, 0), 0.07, 0.125, couleur=K['bol'], cotes=24))
    for k in range(11):
        a, r = k * 2.4, 0.115 * np.sqrt((k + 0.5) / 11)
        o.forme(E(f'feuille{k}', None, V(r * np.cos(a), 0.052 + 0.006 * (k % 3), r * np.sin(a)), V(0.05, 0.012, 0.036), R=Ry(-a) @ Rz(0.35), couleur=K['salade'] if k % 2 else K['salade2'], maille=0.4))
    return o


def base_gateau():
    o, K = plat('gateau', 'Un gâteau')
    _assiette(o, K, 0.15)
    def couches(P):
        col = np.tile(K['mie'], (len(P), 1))
        col[np.abs(P[:, 1] - 0.045) < 0.006] = K['fraise']
        col[P[:, 1] > SOUPLE - 0.012] = K['creme']
        return col
    o.forme(Cy('gateau', None, V(0, 0.014, 0), V(0, SOUPLE, 0), 0.11, paint=couches, cotes=24))
    for k in range(12):
        a = k * np.pi / 6
        o.forme(E(f'rosette{k}', None, V(0.1 * np.cos(a), SOUPLE + 0.004, 0.1 * np.sin(a)), V(0.015, 0.014, 0.015), couleur=K['creme'], maille=0.35))
    return o


_TAS = [(-0.05, 0, 0.02), (0.045, 0, 0.03), (0.0, 0, -0.05), (0.0, 0.032, 0.0)]


def garni_cailloux():
    o, K = plat('cailloux', 'Des cailloux')
    for i, (x, y, z) in enumerate(_TAS + [(0.07, 0, -0.03), (-0.065, 0, -0.035)]):
        o.forme(E(f'caillou{i}', None, V(x, y + 0.016, z), V(0.034, 0.022, 0.027), R=Ry(i * 1.1), couleur=K['caillou'] if i % 2 else K['caillou2'], maille=0.4))
    return o


def garni_nuages():
    o, K = plat('nuages', 'Des nuages')
    for i, (x, y, z) in enumerate([(-0.05, 0.05, 0.0), (0.055, 0.085, 0.01)]):
        for j, (dx, dy, r) in enumerate([(-0.032, 0, 0.024), (0, 0.014, 0.034), (0.034, 0, 0.026), (0.0, -0.004, 0.026)]):
            o.forme(E(f'nuage{i}{j}', None, V(x + dx, y + dy, z), V(r, r * 0.85, r * 0.9), couleur=K['nuage'] if j != 3 else K['gris'], maille=0.55))
    return o


def garni_carottes():
    o, K = plat('carottes', 'Des carottes')
    for i, (x, z, a) in enumerate([(-0.05, 0.02, 0.3), (0.05, 0.02, -0.3), (0.0, -0.03, 0.0)]):
        bas, haut = V(x, 0.0, z), V(x + 0.03 * np.sin(a), 0.075, z)
        o.forme(C(f'carotte{i}', None, bas, haut, 0.009, 0.021, couleur=K['carotte'], maille=0.6))
        for j, d in enumerate((-0.5, 0, 0.5)):
            o.forme(C(f'fane{i}{j}', None, haut + V(0, 0.015, 0), haut + V(0.03 * d, 0.058, 0.01), 0.006, 0.008, couleur=K['feuille'], maille=0.4))
    return o


def garni_chaussettes():
    o, K = plat('chaussettes', 'Des chaussettes')
    def laine(P):
        col = np.tile(K['laine'], (len(P), 1))
        col[(P[:, 1] / 0.022) % 1 < 0.45] = K['laine2']
        return col
    for i, (x, s) in enumerate([(-0.045, -1), (0.045, 1)]):
        o.forme(C(f'jambe{i}', None, V(x, 0.03, 0), V(x + 0.008 * s, 0.105, -0.01), 0.022, paint=laine, maille=0.7))
        o.forme(C(f'pied{i}', None, V(x, 0.024, 0), V(x + 0.03 * s, 0.022, 0.045), 0.022, paint=laine, maille=0.7))
        o.forme(T(f'cote{i}', None, V(x + 0.009 * s, 0.112, -0.011), 0.019, 0.007, couleur=K['laine2'], maille=0.6))
    return o


def sauce():
    """La sauce, blanche : la page lui donne sa couleur (miel, chocolat, moutarde). Elle coule sur le bord."""
    o, K = plat('sauce', 'Une sauce')
    o.forme(Cy('nappe', None, V(0, 0, 0), V(0, 0.006, 0), 0.098, 0.088, couleur=K['sucre'], cotes=20))
    for k, l in enumerate((0.05, 0.03, 0.045, 0.025, 0.05, 0.035, 0.04)):
        a = 0.5 + k * 2 * np.pi / 7
        d = V(np.cos(a), 0, np.sin(a))
        o.forme(C(f'goutte{k}', None, d * 0.08 + V(0, 0.003, 0), d * (0.09 + l * 0.75) + V(0, 0.002, 0), 0.016, 0.013, couleur=K['sucre'], plat=0.45, face=V(0, 1, 0), maille=0.5))
    return o
