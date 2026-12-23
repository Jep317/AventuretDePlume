# Décor du quai : la terre du côté du village. L'esplanade pavée devant le quai (avant, le quai flottait au milieu de l'eau)
# et le début de la route qui part à droite, tourne vers le spectateur et monte à la place (22/12, Jérémie : « virage en
# descente vers le quai » ; sur l'île : src/ile-plan.ts, CHEMINS.port). Un muret tient la route côté mer, un talus d'herbe
# côté terre ; derrière, la colline. Origine : celle du quai, au niveau de son dessus. La carte à survoler ne la pose pas :
# l'île a déjà sa route (src/survol-lieux.ts, TOILE). Aucun texte.
import numpy as np

from fabrique.base import Bo, E, V, bruit
from fabrique.matieres import hexton, k_nappe, nappe, pierre, ton
from fabrique.ouvrage import Objet
from objets._quai import pave
from objets.quai import DEVANT, EAU, LARGE

FOND = 4.4                          # l'esplanade s'arrête derrière la caméra
X0, Z0, R = 3.25, 0.35, 2.4          # le départ de la route, son rayon de virage (vers +z)
DEMI = 0.72                         # sa demi-largeur
VIRAGE = R * np.pi / 2
LONG = VIRAGE + 2.0
PENTE = 0.24


def axe(s):
    """Le milieu de la route à `s` mètres du départ : le point (x, z), et vers où est son bord côté mer."""
    a = np.minimum(s, VIRAGE) / R
    x, z = X0 + R * np.sin(a), Z0 + R - R * np.cos(a) + np.maximum(s - VIRAGE, 0)
    return x, z, np.sin(a), -np.cos(a)


def montee(s):
    s = np.maximum(s, 0)
    return PENTE * s * s / (s + 0.7)                     # elle part à plat, sans marche


def ruban(d0, d1, h0, h1, n=26, m=4, s0=0.0):
    """Une bande le long de la route, de `d0` à `d1` (m, vers la mer), aux hauteurs h0(s) et h1(s)."""
    s, t = np.linspace(s0, LONG, n)[:, None], np.linspace(0, 1, m)[None]
    x, z, nx, nz = axe(s)
    d = d0 + (d1 - d0) * t
    return np.stack(np.broadcast_arrays(x + nx * d, h0(s) + (h1(s) - h0(s)) * t, z + nz * d), -1)


def faces(G, envers=False):
    """Une grille (n, m, 3) de points en triangles. Le dessus d'un `ruban` est vers le haut ; `envers` : retournée."""
    n, m = G.shape[:2]
    i = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)[None]).ravel()
    f = np.concatenate([np.stack([i, i + 1, i + m], 1), np.stack([i + 1, i + m + 1, i + m], 1)])
    return G.reshape(-1, 3), f if envers else f[:, ::-1]


def le_long(P):
    """Où est un point le long de la route : `s` depuis le départ, `d` depuis le milieu (vers la mer)."""
    x, z = P[:, 0] - X0, P[:, 2] - Z0 - R
    a = np.where(z < 0, np.arctan2(x, -z), np.pi / 2)
    return a * R + np.maximum(z, 0), np.where(z < 0, np.hypot(x, z), x) - R


def decrire():
    o = Objet('quai_route', 'La route qui monte au village', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bord=hexton('pierre', 2.5), feuille=hexton('feuillage', 1.4), feuille2=hexton('feuillage', 1.9))
    g = np.random.default_rng(7)
    droite = LARGE + 7.0
    o.forme(Bo('esplanade', None, V((droite - LARGE) / 2, -0.3, (DEVANT + FOND) / 2), V((droite + LARGE) / 2, 0.3, (FOND - DEVANT) / 2), paint=pave()))

    # La route : les mêmes pavés, en rangs qui suivent le virage.
    def pave_route(P):
        s, d = le_long(P)
        v, u = s / 0.14, d / 0.18
        decale = np.floor(v) % 2 * 0.5
        k = k_nappe(P, 2.0, 2.85, 1.8) - np.where((np.floor(u + decale) + np.floor(v)) % 3 == 0, 0.25, 0.0)
        return ton('pave', k - ((((u + decale) % 1) < 0.08) | ((v % 1) < 0.1)) * 0.8)
    h = lambda s: montee(s) + 0.006
    o.coque('route', None, *faces(ruban(-DEMI, DEMI, h, h)), pave_route)
    # Le talus d'herbe, côté terre, et une bordure de pierres.
    o.coque('talus', None, *faces(ruban(-DEMI - 0.9, -DEMI, lambda s: 0 * s - 0.02, h)), nappe('herbe', 1.0, 1.8, 0.7))
    for n, s in enumerate(np.arange(0.3, LONG, 0.3)):
        x, z, nx, nz = axe(s)
        lacet = np.arctan2(nx, nz)
        Ry = np.array([[np.cos(lacet), 0, np.sin(lacet)], [0, 1, 0], [-np.sin(lacet), 0, np.cos(lacet)]])
        o.forme(Bo(f'bordure{n}', None, V(x - nx * DEMI, montee(s), z - nz * DEMI), V(0.095, 0.045 + g.uniform(-0.01, 0.01), 0.05), R=Ry, couleur=K['bord']))

    # Le muret, côté mer : il tient la route et la dépasse ; des pierres taillées, une assise claire dessus.
    def maconnerie(P):
        s, _ = le_long(P)
        y = P[:, 1] - np.minimum(montee(s), 9) * 0.5             # les assises montent un peu avec la route
        v = y / 0.13
        u = s / 0.3 + np.floor(v) % 2 * 0.5
        k = k_nappe(P, 1.5, 2.3, 0.9, 1.0) - np.where((np.floor(u) + np.floor(v)) % 3 == 0, 0.25, 0.0) - (((u % 1) < 0.05) | ((v % 1) < 0.1)) * 0.7
        return ton('pierre', k)
    s = np.linspace(0.25, LONG, 30)
    x, z, nx, nz = axe(s)
    haut = montee(s) + 0.2
    prof = [(DEMI, montee(s) - 0.02), (DEMI, haut), (DEMI + 0.18, haut), (DEMI + 0.18, 0 * s - 0.03)]
    mur = np.stack([np.stack([x + nx * d, y, z + nz * d], -1) for d, y in prof], 1)
    for k, paint in enumerate((maconnerie, nappe('pierre', 2.3, 2.7, 0.4), maconnerie)):
        o.coque(f'muret{k}', None, *faces(mur[:, k:k + 2]), paint)
    x, z, nx, nz = axe(0.2)                                      # la borne du départ
    o.forme(Bo('borne', None, V(x + nx * (DEMI + 0.09), 0.16, z + nz * (DEMI + 0.09)), V(0.12, 0.17, 0.12), paint=pierre(0.3)))
    o.forme(Bo('borne_haut', None, V(x + nx * (DEMI + 0.09), 0.34, z + nz * (DEMI + 0.09)), V(0.14, 0.02, 0.14), couleur=K['bord']))

    # La colline, au bout de la rive : l'herbe monte, le bord descend dans l'eau.
    x, z = np.meshgrid(np.linspace(8.3, 14.5, 12), np.linspace(-4.2, FOND + 1.0, 14), indexing='ij')
    q = np.stack([x, 0 * x, z], -1).reshape(-1, 3)
    b = bruit(q, 1.4).reshape(x.shape)
    doux = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    y = doux((x - 8.3) / 3.6) * 2.4 * doux((z + 4.2) / 2.4) + (b - 0.5) * 0.35 * doux((x - 8.3) / 1.0) - 0.05 + (EAU - 0.25) * (1 - doux((z + 4.2) / 1.1))

    def flanc(P):
        k = doux((P[:, 1] - 0.05) / 0.25)[:, None]
        return nappe('sable', 1.6, 2.4, 0.8)(P) * (1 - k) + nappe('herbe', 1.2, 2.1, 0.9)(P) * k
    o.coque('colline', None, *faces(np.stack([x, y, z], -1), envers=True), flanc)
    # Quelques buissons sur le talus et la colline, des rochers au bord de l'eau.
    for i, (bx, by, bz, r) in enumerate(((8.7, 0.1, -1.6, 0.3), (9.2, 0.25, -1.1, 0.42), (9.9, 0.7, -0.4, 0.5), (9.0, 0.15, 0.4, 0.34), (10.8, 1.4, -1.5, 0.6), (11.3, 1.8, 0.6, 0.65))):
        for j in range(3):
            a = j * 2.1 + i
            o.forme(E(f'buisson{i}_{j}', None, V(bx + np.cos(a) * r * 0.5, by + r * 0.35, bz + np.sin(a) * r * 0.45), V(r * 0.62, r * 0.55, r * 0.62), couleur=K['feuille' if (i + j) % 2 else 'feuille2'], maille=0.35))
    for i, (rx, rz, r) in enumerate(((9.7, -3.1, 0.35), (10.4, -3.6, 0.5), (11.4, -3.7, 0.4))):
        o.forme(E(f'rocher{i}', None, V(rx, EAU + 0.1, rz), V(r, r * 0.8, r * 0.85), paint=pierre(0.35, graine=i), maille=0.3))
    # On touche la route pour monter au village (scene/quai.lieu.json).
    o.zone('route', [4.7, 0.2, 0.8], [1.0, 0.2, 0.8])
    return o
