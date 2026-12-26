# Les petites bêtes du décor (26/12, Jérémie : « Chat, mains d'oiseaux, animaux ») : ce qui leur est commun.
#   - la peinture sans marche (`doux`, `meler`) : elle dépend de la place du point, jamais de la forme ;
#   - un vrai regard (`oeil`) : une bille au bord clair, iris sombre, pupille et deux reflets, comme les habitants ;
#   - le corps est UNE peau fondue ; ce qui est fin (bec, pattes, antennes, bouche) reste net à côté (`net`).
import numpy as np

from fabrique.base import C, E, V, hexa, sphere_mesh, unit


def doux(x, a, b):
    """0 avant a, 1 après b, sans marche entre les deux."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def meler(col, autre, k):
    k = np.clip(k, 0, 1)[:, None]
    return col * (1 - k) + hexa(autre) * k


def fond(P, couleur):
    return np.tile(hexa(couleur), (len(P), 1))


def tache(P, c, r, flou=0.25):
    """1 dans la boule (centre c, rayon r), 0 dehors, bord fondu."""
    return 1 - doux(np.linalg.norm(P - V(*c), axis=1) / r, 1 - flou, 1 + flou)


def net(o):
    o.morceau('net', mode='assemble', lisse=True)


def oeil(o, nom, c, rayon, regard, haut=(0, 1, 0), iris='#5A3A22', clair='#8A5E38', blanc='#FFFDF6', large=0.72, maille=0.55):
    """Un œil rond posé en `c`, qui regarde vers `regard` ; `haut` : le côté des reflets ; `large` : la part de l'iris."""
    c, ez = V(*c), unit(V(*regard))
    ex = unit(np.cross(V(*haut), ez))
    ey = np.cross(ez, ex)

    def peint(P):
        Q = (P - c) / rayon
        u, v, d = Q @ ex, Q @ ey, Q @ ez
        r = np.where(d > 0, np.hypot(u, v), 2.0)
        col = fond(P, blanc)
        col = meler(col, iris, 1 - doux(r, large - 0.05, large + 0.03))
        col = meler(col, clair, (1 - doux(r, large - 0.16, large - 0.08)) * doux(-v, 0.0, 0.35))
        col = meler(col, '#16110E', 1 - doux(r, large * 0.62, large * 0.62 + 0.07))
        for a, b, t in ((-0.24, 0.3, 0.2), (0.24, -0.24, 0.09)):
            col = meler(col, '#FFFFFF', (1 - doux(np.hypot(u - a, v - b), t - 0.03, t + 0.04)) * (d > 0))
        return col
    o.forme(E(nom, None, c, V(rayon, rayon, rayon), paint=peint, maille=maille), 'net')


def trait(o, nom, points, r, couleur, maille=0.35):
    """Un trait courbe (bouche, antenne) : des boudins bout à bout."""
    P = [V(*p) for p in points]
    for i in range(len(P) - 1):
        o.forme(C(f'{nom}{i}', None, P[i], P[i + 1], r, couleur=couleur, maille=maille), 'net')


def patte_oiseau(o, nom, haut, pied, couleur, r=0.003, doigt=0.016, avant=(1, 0, 0)):
    """Une patte d'oiseau : la jambe, trois doigts devant, un derrière."""
    haut, pied, av = V(*haut), V(*pied) + V(0, r, 0), V(*avant)
    cote = np.cross(av, V(0, 1, 0))
    o.forme(C(f'{nom}j', None, haut, pied, r, couleur=couleur, maille=0.4), 'net')
    for i, (a, k) in enumerate(((0, 1), (0.6, 0.9), (-0.6, 0.9), (np.pi, 0.6))):
        o.forme(C(f'{nom}d{i}', None, pied, pied + (av * np.cos(a) + cote * np.sin(a)) * doigt * k, r * 0.85, r * 0.6, couleur=couleur, maille=0.4), 'net')


def demi_dome(cote, centre, rayons, bas):
    """Une moitié d'œuf fermée (côté z du signe `cote`), coupée à plat à la hauteur `bas` : un élytre de coccinelle."""
    v, f = sphere_mesh(24, 14)
    v = v * V(*rayons)
    v[:, 2] = cote * np.maximum(cote * v[:, 2], 0)
    v[:, 1] = np.maximum(v[:, 1], bas - centre[1])
    return v + V(*centre), f


def tete_coccinelle(o, x, y, k=1.0):
    """La tête des coccinelles (elles regardent +x) : deux joues claires, de grands yeux, des antennes à boule, un sourire."""
    def peint(P):
        q = np.abs((P[:, 2]) / k)
        return meler(fond(P, '#231F24'), '#F6EEDC', (1 - doux(np.hypot(q - 0.0105, (P[:, 1] - y) / k + 0.001), 0.003, 0.0045)) * doux((P[:, 0] - x) / k, 0.001, 0.003))
    o.forme(E('tete', None, V(x, y, 0), V(0.0115, 0.0105, 0.0135) * k, paint=peint, maille=0.7), 'net')
    for s in (-1, 1):
        oeil(o, f'oeil{s}', (x + 0.0065 * k, y + 0.0055 * k, s * 0.0062 * k), 0.0056 * k, (1, 0.25, s * 0.35), iris='#2A2024', clair='#5A4038', large=0.66, maille=0.5)
        a, b, c = (x + 0.004 * k, y + 0.009 * k, s * 0.004 * k), (x + 0.0085 * k, y + 0.0175 * k, s * 0.0085 * k), (x + 0.0145 * k, y + 0.0205 * k, s * 0.0115 * k)
        trait(o, f'antenne{s}', (a, b, c), 0.0008 * k, '#231F24')
        o.forme(E(f'boule{s}', None, V(*c), V(0.0018, 0.0018, 0.0018) * k, couleur='#231F24', maille=0.35), 'net')
    bouche = []
    for z in (-0.0042, -0.0022, 0, 0.0022, 0.0042):
        dy = -0.0046 + (z / 0.0042) ** 2 * 0.0014
        bouche.append((x + 0.0115 * k * np.sqrt(1 - (dy / 0.0105) ** 2 - (z / 0.0135) ** 2), y + dy * k, z * k))
    trait(o, 'bouche', bouche, 0.0006 * k, '#F2B8A8')


def pattes_coccinelle(o, y, large, k=1.0):
    for s in (-1, 1):
        for i, x in enumerate((0.012, -0.003, -0.017)):
            a, b, c = V(x * k, y, s * large * 0.7), V((x * 1.15) * k, y - 0.001 * k, s * large * 1.08), V(x * 1.3 * k, 0.0008 * k, s * large * 1.22)
            trait(o, f'patte{s}{i}', (a, b, c), 0.0011 * k, '#231F24')
