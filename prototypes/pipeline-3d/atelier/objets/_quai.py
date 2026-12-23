# Peintures communes aux décors du quai (quai_*.py) : lattes de bois, douelles, mailles de filet.
# Le préfixe « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
import numpy as np

from objets._toits import toit_deux_pans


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
    from fabrique.base import Bo, V, hexa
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
    toit_deux_pans(o, n, V(x, y + h, z), lx, lz, d, R=R, tuile=lambda P: np.tile(toit, (len(P), 1)), dessous=toit * 0.82,
                   pignon=lambda P: np.tile(mur, (len(P), 1)), deborde=h * 0.1, ep=h * 0.035)


def pave(face=None):
    """Le pavé du port (rive, esplanade, route) : de petits pavés en rangs décalés, joints moins d'un ton. `face` : le z du
    mur de quai au-dessus de l'eau, peint en pierres taillées."""
    from fabrique.matieres import k_nappe, ton
    from objets.quai import EAU

    def f(P):
        dessus = P[:, 1] > -0.002
        u, v = P[:, 0] / 0.16, P[:, 2] / 0.12
        decale = np.floor(v) % 2 * 0.5
        k = k_nappe(P, 2.0, 2.85, 1.8) - np.where((np.floor(u + decale) + np.floor(v)) % 3 == 0, 0.25, 0.0)
        k = k - (dessus & ((((u + decale) % 1) < 0.08) | ((v % 1) < 0.1))) * 0.8
        col = ton('pave', k)
        if face is not None:
            mur = P[:, 2] < face + 0.002
            uu, vv = P[:, 0] / 0.32, (P[:, 1] - EAU) / 0.16
            kf = k_nappe(P, 1.6, 2.3, 0.9, 1.0) - ((((uu + np.floor(vv) % 2 * 0.5) % 1 < 0.04) | ((vv % 1) < 0.08))) * 0.8
            col = np.where(mur[:, None], ton('pierre', kf), col)
        return col
    return f


def cabane(o, n, K, pied=(0.0, 0.0, 0.0), lx=0.48, lz=0.32, h=0.62, k=1.0, sens=1, cheminee=True):
    """Une cabane de pêcheur en planches peintes, à toit à deux pentes : la porte d'un côté (`sens` 1 : à droite), la
    fenêtre à volets de l'autre, une marche, une lanterne. `pied` : le milieu du sol ; `k` : sa grandeur ; `K` : ses
    couleurs (mur, joint, toit, tuile, porte, cadre, vitre, volet, pierre, brique, sombre). Sert à quai_cabane et à la rive."""
    from fabrique.base import Bo, Cy, V
    O = V(*pied)
    c_ = lambda x, y, z: O + V(x * sens, y, z) * k
    r_ = lambda x, y, z: V(x, y, z) * k

    def murs(P):
        Q = (P - O) / k
        x, y, z = Q[:, 0] * sens, Q[:, 1], Q[:, 2]
        col = np.tile(K['mur'], (len(P), 1))
        col[((x + z) / 0.06) % 1 < 0.08] = K['joint']          # planches verticales
        col[y < 0.05] = K['pierre']
        devant = z > lz - 0.002
        porte = devant & (np.abs(x - 0.2) < 0.1) & (y < 0.44)
        col[devant & (np.abs(x - 0.2) < 0.115) & (y < 0.46)] = K['cadre']
        col[porte] = K['porte']
        col[porte & (np.abs(x - 0.2 - 0.06) < 0.012) & (np.abs(y - 0.23) < 0.012)] = K['sombre']
        fen = devant & (np.abs(x + 0.2) < 0.085) & (np.abs(y - 0.36) < 0.085)
        col[devant & (np.abs(x + 0.2) < 0.1) & (np.abs(y - 0.36) < 0.1)] = K['cadre']
        col[fen] = K['vitre']
        col[fen & ((np.abs(x + 0.2) < 0.008) | (np.abs(y - 0.36) < 0.008))] = K['cadre']
        cote = np.abs(np.abs(x) - lx) < 0.002
        rond = cote & (np.hypot(z, y - 0.4) < 0.07)
        col[cote & (np.hypot(z, y - 0.4) < 0.085)] = K['cadre']
        col[rond] = K['vitre']
        return col
    o.forme(Bo(f'murs{n}', None, c_(0, h / 2, 0), r_(lx, h / 2, lz), paint=murs))
    # Les volets ouverts de part et d'autre de la fenêtre.
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'volet{n}{i}', None, c_(-0.2 + s * 0.15, 0.36, lz + 0.008), r_(0.045, 0.09, 0.006),
                   paint=lambda P: np.where((((P[:, 1] - O[1]) / k / 0.03) % 1 < 0.15)[:, None], K['joint'], K['volet'])))
    d = lz + 0.1

    def toit(P):
        Q = (P - O) / k
        col = np.tile(K['toit'], (len(P), 1))
        col[((Q[:, 1] - h + np.abs(Q[:, 2])) / 0.05) % 1 < 0.12] = K['tuile']
        return col
    toit_deux_pans(o, n, c_(0, h, 0), lx * k, lz * k, d * k, tuile=toit, dessous=K['tuile'], pignon=murs, deborde=0.06 * k, ep=0.035 * k)
    if cheminee:
        o.forme(Bo(f'cheminee{n}', None, c_(-0.28, h + 0.26, -0.1), r_(0.045, 0.12, 0.045), couleur=K['brique']))
        o.forme(Bo(f'cheminee_haut{n}', None, c_(-0.28, h + 0.385, -0.1), r_(0.055, 0.012, 0.055), couleur=K['sombre']))
    # La marche devant la porte, une lanterne à côté.
    o.forme(Bo(f'marche{n}', None, c_(0.2, 0.02, lz + 0.05), r_(0.13, 0.02, 0.05), couleur=K['pierre']))
    o.forme(Cy(f'lanterne{n}', None, c_(0.36, 0.46, lz + 0.03), c_(0.36, 0.52, lz + 0.03), 0.022 * k, couleur=K['porte'], cotes=8))
