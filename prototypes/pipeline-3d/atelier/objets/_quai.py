# Peintures communes aux décors du quai (quai_*.py) : lattes de bois, douelles, mailles de filet.
# Le préfixe « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
import numpy as np


def lattes(fond, trait, axe, pas, part=0.07, origine=0.0):
    """Des planches le long d'un axe (0 x, 1 y, 2 z) : un trait sombre tous les `pas` mètres."""
    def f(P):
        col = np.tile(fond, (len(P), 1))
        col[(((P[:, axe] - origine) / pas) % 1) < part] = trait
        return col
    return f


def douelles(fond, trait, centre, n=14, cercles=(), cerclage=None, epais=0.012):
    """Les planches d'un tonneau ou d'un seau, autour d'un axe vertical passant par `centre` (x, z) ;
    `cercles` : hauteurs des cerceaux peints."""
    def f(P):
        a = np.arctan2(P[:, 2] - centre[1], P[:, 0] - centre[0])
        col = np.tile(fond, (len(P), 1))
        col[((a / (2 * np.pi) * n) % 1) < 0.08] = trait
        for h in cercles:
            col[np.abs(P[:, 1] - h) < epais] = cerclage
        return col
    return f


def mailles(fond, fil, pas=0.03, axes=(0, 1), part=0.18):
    """Un filet : une grille de fils en biais, vue sur deux axes."""
    def f(P):
        u = (P[:, axes[0]] + P[:, axes[1]]) / pas
        v = (P[:, axes[0]] - P[:, axes[1]]) / pas
        col = np.tile(fond, (len(P), 1))
        col[((u % 1) < part) | ((v % 1) < part)] = fil
        return col
    return f


def bandes(couleurs, axe, pas, origine=0.0):
    """Des bandes de couleurs qui alternent le long d'un axe (phare, bouée)."""
    def f(P):
        i = np.floor((P[:, axe] - origine) / pas).astype(int) % len(couleurs)
        return np.asarray(couleurs)[i]
    return f


def maison(o, n, pied, lx, lz, h, mur, toit, lacet=0.0, vitre='#5E8FB0', porte='#8E6A42', cadre=None, enterre=0.3, fenetre=0.18):
    """Une maison à toit à deux pentes, sa façade (+z, tournée de `lacet`) peinte : une porte au milieu,
    des fenêtres de part et d'autre, à l'étage une rangée de fenêtres si elle est haute. Les tailles
    suivent `h` (hauteur des murs) : la même maison sert de loin (île) et de près (rive du quai).
    `pied` : le milieu du bas de la façade ; `enterre` : de combien les murs descendent sous le pied
    (pour une maison posée sur une pente). Couleurs en '#…' ou en tableaux."""
    from fabrique.base import Bo, Rx, V, hexa
    col_ = lambda c: hexa(c) if isinstance(c, str) else np.asarray(c, float)
    mur, toit, vitre, porte = col_(mur), col_(toit), col_(vitre), col_(porte)
    cadre = col_(cadre) if cadre is not None else mur * 0.75
    c, s = np.cos(lacet), np.sin(lacet)
    R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    x, y, z = pied
    f = h * fenetre                      # demi-côté d'une fenêtre (en part de la hauteur)
    pas = max(f * 3.2, 1e-3)

    def murs(P):
        q = (P - V(x, y, z)) @ R
        col = np.tile(mur, (len(P), 1))
        devant = q[:, 2] > lz - 0.004
        u = np.abs(q[:, 0])
        etages = (0.38,) if h < 0.9 * lx * 2 else (0.32, 0.72)
        for e in etages:
            haut = (u > f * 1.6) | (e > 0.5)
            k = np.round((u - (0 if e > 0.5 else f * 1.6)) / pas)
            cx = np.where(e > 0.5, k * pas, f * 1.6 + f * 1.4 + k * pas)
            dans = devant & haut & (np.abs(u - cx) < f) & (np.abs(q[:, 1] - h * e) < f * 1.2) & (cx + f < lx - 0.02)
            col[dans] = cadre
            col[dans & (np.abs(u - cx) < f * 0.75) & (np.abs(q[:, 1] - h * e) < f * 0.95)] = vitre
        col[devant & (u < f * 1.1) & (q[:, 1] < h * 0.5)] = cadre
        col[devant & (u < f * 0.85) & (q[:, 1] < h * 0.47)] = porte
        return col
    o.forme(Bo(f'maison{n}', None, V(x, y + h / 2 - enterre / 2, z), V(lx, h / 2 + enterre / 2, lz), R=R, paint=murs))
    d = lz + h * 0.12
    o.forme(Bo(f'toit{n}', None, V(x, y + h, z), V(lx + h * 0.1, d / np.sqrt(2), d / np.sqrt(2)), R=R @ Rx(np.pi / 4), couleur=toit))
