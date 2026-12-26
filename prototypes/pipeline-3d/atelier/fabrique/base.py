# Les mathématiques et les formes de base de la fabrique.
#
# Repère du jeu partout : x vers la gauche du personnage, y vers le haut, z vers l'avant, en
# mètres. La conversion vers Blender (z en haut) ne se fait qu'au moment d'écrire.
import math

import numpy as np

SIDES = (('L', 1.0), ('R', -1.0))


def V(*a):
    return np.array(a, dtype=float)


Zf = V(0, 0, 1)
Yu = V(0, 1, 0)
Xl = V(1, 0, 0)


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / np.linalg.norm(v)


def Rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def Ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def Rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def euler(x, y, z):
    """Le même ordre que three.js (XYZ)."""
    return Rx(x) @ Ry(y) @ Rz(z)


def axis_angle(axis, a):
    x, y, z = unit(axis)
    c, s = math.cos(a), math.sin(a)
    C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def segments(p0, p1, q0, q1):
    """La plus courte distance entre deux segments (échantillonnés : assez pour des phalanges)."""
    t = np.linspace(0, 1, 21)[:, None]
    A = p0 + (p1 - p0) * t
    B = q0 + (q1 - q0) * t
    return float(np.min(np.linalg.norm(A[:, None, :] - B[None, :, :], axis=2)))


def frame_y(y, hint):
    """Un repère dont l'axe y est donné, et dont l'axe z est au plus près de `hint`."""
    y = unit(y)
    z = unit(np.asarray(hint, dtype=float) - y * np.dot(hint, y))
    return np.stack([np.cross(y, z), y, z], axis=1)


def hexa(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def B3(p):
    """Du repère du jeu vers celui de Blender."""
    p = np.asarray(p, dtype=float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], axis=-1)


def G3(p):
    """Du repère de Blender vers celui du jeu."""
    p = np.asarray(p, dtype=float)
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], axis=-1)


def L(v):
    """Une liste de nombres arrondis, pour les fiches."""
    return [round(float(x), 5) for x in np.asarray(v).reshape(-1)]


# ─── Maillages de base ────────────────────────────────────────────────────────
def sphere_mesh(nu=28, nv=14, upto=None):
    """Sphère de rayon 1, pôle sur +y. `upto` : ne garde que les anneaux jusqu'à cet angle (coque ouverte)."""
    verts = [(0.0, 1.0, 0.0)]
    rings = nv - 1 if upto is None else nv
    for i in range(1, rings + 1):
        ph = (math.pi if upto is None else upto) * i / nv
        for j in range(nu):
            th = 2 * math.pi * j / nu
            verts.append((math.sin(ph) * math.cos(th), math.cos(ph), math.sin(ph) * math.sin(th)))
    faces = []
    for j in range(nu):
        faces.append((0, 1 + (j + 1) % nu, 1 + j))
    for i in range(rings - 1):
        a, b = 1 + i * nu, 1 + (i + 1) * nu
        for j in range(nu):
            k = (j + 1) % nu
            faces.append((a + j, a + k, b + k))
            faces.append((a + j, b + k, b + j))
    if upto is None:
        last = len(verts)
        verts.append((0.0, -1.0, 0.0))
        a = 1 + (rings - 1) * nu
        for j in range(nu):
            faces.append((last, a + j, a + (j + 1) % nu))
    return np.array(verts), np.array(faces)


def torus_mesh(major, minor, nu=36, nv=12):
    verts = []
    for i in range(nu):
        u = 2 * math.pi * i / nu
        for j in range(nv):
            v = 2 * math.pi * j / nv
            r = major + minor * math.cos(v)
            verts.append((r * math.cos(u), minor * math.sin(v), r * math.sin(u)))
    faces = []
    for i in range(nu):
        for j in range(nv):
            a, b, c, d = i * nv + j, ((i + 1) % nu) * nv + j, ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv
            faces.append((a, c, b))
            faces.append((a, d, c))
    return np.array(verts), np.array(faces)


def cylinder_mesh(nu=20):
    """Cylindre fermé de rayon 1, de y = 0 à y = 1 (faces vers l'extérieur)."""
    th = 2 * np.pi * np.arange(nu) / nu
    ring = np.stack([np.cos(th), np.zeros(nu), np.sin(th)], axis=1)
    verts = np.concatenate([ring, ring + [0, 1, 0], [[0, 0, 0], [0, 1, 0]]])
    cb, ct = 2 * nu, 2 * nu + 1
    faces = []
    for j in range(nu):
        k = (j + 1) % nu
        faces += [(j, nu + k, k), (j, nu + j, nu + k), (ct, nu + k, nu + j), (cb, j, k)]
    return verts, np.array(faces)


def patch_mesh(n_i, n_j, alpha0, alpha1, beta0, beta1):
    """Un quartier de boule : alpha autour de l'axe x (la charnière), beta en hauteur."""
    verts, faces = [], []
    for i in range(n_i + 1):
        al = alpha0 + (alpha1 - alpha0) * i / n_i
        for j in range(n_j + 1):
            be = beta0 + (beta1 - beta0) * j / n_j
            verts.append((math.cos(al), math.sin(al) * math.sin(be), math.sin(al) * math.cos(be)))
    for i in range(n_i):
        for j in range(n_j):
            a_, b_, c_, d_ = i * (n_j + 1) + j, (i + 1) * (n_j + 1) + j, (i + 1) * (n_j + 1) + j + 1, i * (n_j + 1) + j + 1
            faces.append((a_, c_, b_))
            faces.append((a_, d_, c_))
    return np.array(verts), np.array(faces)


def box_mesh():
    """Cube de demi-côté 1, faces vers l'extérieur."""
    v = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], dtype=float)
    q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    f = []
    for a, b, c, d in q:
        f += [(a, b, c), (a, c, d)]
    return v, np.array(f)


# ─── Les formes ───────────────────────────────────────────────────────────────
class Part:
    """Une forme : où elle est, quel os la porte, comment on la peint.

    k = 'e' œuf (centre c, rayons r, orientation R)
        'c' boudin (bouts a et b, rayons ra et rb ; `plat` l'aplatit le long de `face`)
        'y' cylindre à fonds plats (bouts a et b, rayons ra et rb : un tronc de cône si différents ;
            `cotes` : nombre de côtés). Pour les meubles et les décors (tonneau, poteau, phare).
        't' anneau (centre c, grand rayon M, petit rayon m, orientation R : l'axe est y)
        'b' boîte (centre c, demi-côtés r, orientation R)
        'p' prisme (centre c, `profil` : un contour convexe de points (z, y), étiré de -l à l le long de x, orientation R)
    proxy  : genre du volume de contrôle ('corps', 'membre', 'doigt', 'souple', 'objet', 'meuble'),
             ou None si la forme n'en donne pas.
    partie : la partie du corps à laquelle elle appartient pour le contrôle (par défaut son os).
    epouse : pour une pièce portée, la forme suit la peau du personnage qui est dessous au lieu
             d'un seul os.
    coupe  : un œuf coupé à plat à cette hauteur (le bas d'un pull, qui laisse voir le ventre dessous) ;
             rase : coupé à plat au-dessus de cette hauteur (le haut d'un pantalon).
    doux   : dans un morceau 'assemble' à facettes, cette forme-là est ronde à la lumière (une chaudière, un dôme).
    """

    def __init__(self, nom, os_, k, couleur='#FFFFFF', paint=None, proxy=None, partie=None, sig=None, epouse=False, **kw):
        self.nom, self.os, self.k = nom, os_, k
        self.couleur = hexa(couleur) if isinstance(couleur, str) else np.asarray(couleur, float)
        self.paint = paint
        self.proxy = proxy
        self.partie = partie or os_
        self.epouse = epouse
        self.plat, self.face, self.maille, self.coupe, self.rase = 1.0, None, 1.0, None, None
        self.__dict__.update(kw)
        if k in 'eb':
            self.c, self.r = np.asarray(self.c, float), np.asarray(self.r, float)
            self.R = np.asarray(kw.get('R', np.eye(3)), float)
            self.taille = float(min(self.r))
        elif k == 'y':
            self.a, self.b = np.asarray(self.a, float), np.asarray(self.b, float)
            self.taille = float(min(self.ra, self.rb))
        elif k == 'c':
            self.a, self.b = np.asarray(self.a, float), np.asarray(self.b, float)
            self.taille = float(min(self.ra, self.rb)) * self.plat
            if self.plat != 1.0:
                # repère local : y le long du boudin, z la face aplatie
                self.F = frame_y(self.b - self.a, self.face if self.face is not None else Zf)
        elif k == 'p':
            self.c, self.profil = np.asarray(self.c, float), np.asarray(self.profil, float)
            self.R = np.asarray(kw.get('R', np.eye(3)), float)
            z, y = self.profil.T
            if (z * np.roll(y, -1) - np.roll(z, -1) * y).sum() < 0:      # toujours dans le même sens : les faces vers l'extérieur
                self.profil = self.profil[::-1]
            b = self.profil.max(axis=0) - self.profil.min(axis=0)
            self.r = np.array([self.l, b[1] / 2, b[0] / 2])
            self.taille = float(min(self.r))
        else:
            self.c = np.asarray(self.c, float)
            self.R = np.asarray(kw.get('R', np.eye(3)), float)
            self.taille = float(self.m)
        gros = max(self.ra, self.rb) if k in 'cy' else (float(np.mean(self.r)) if k in 'ebp' else self.m)
        self.sig = sig or max(0.08 * gros, 0.0012)

    def sdf(self, P):
        if self.k == 'e':
            Lc = (P - self.c) @ self.R
            k0 = np.linalg.norm(Lc / self.r, axis=1)
            k1 = np.linalg.norm(Lc / (self.r * self.r), axis=1)
            d = np.where(k1 < 1e-9, -self.taille, k0 * (k0 - 1) / np.maximum(k1, 1e-9))
            if self.coupe is not None:
                d = np.maximum(d, self.coupe - P[:, 1])
            return d if self.rase is None else np.maximum(d, P[:, 1] - self.rase)
        if self.k == 'b':
            q = np.abs((P - self.c) @ self.R) - self.r
            return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0)
        if self.k == 'p':
            Q = (P - self.c) @ self.R
            z, y = self.profil.T
            dz, dy = np.roll(z, -1) - z, np.roll(y, -1) - y
            n = np.hypot(dz, dy)
            bords = ((Q[:, 2:3] - z) * dy - (Q[:, 1:2] - y) * dz) / n
            return np.maximum(bords.max(axis=1), np.abs(Q[:, 0]) - self.l)
        if self.k == 'y':
            ab = self.b - self.a
            n = float(np.linalg.norm(ab))
            h = (P - self.a) @ (ab / n)
            t = np.clip(h / n, 0, 1)
            radial = np.linalg.norm(P - self.a - h[:, None] * (ab / n), axis=1) - (self.ra + (self.rb - self.ra) * t)
            axial = np.abs(h - n / 2) - n / 2
            q = np.stack([np.maximum(radial, 0), np.maximum(axial, 0)], axis=1)
            return np.linalg.norm(q, axis=1) + np.minimum(np.maximum(radial, axial), 0)
        if self.k == 'c':
            if self.plat != 1.0:
                s = np.array([1, 1, 1 / self.plat])
                Q = ((P - self.a) @ self.F) * s
                ab = ((self.b - self.a) @ self.F) * s
                t = np.clip((Q @ ab) / float(ab @ ab), 0, 1)
                return (np.linalg.norm(Q - t[:, None] * ab, axis=1) - (self.ra + (self.rb - self.ra) * t)) * self.plat
            ab = self.b - self.a
            t = np.clip(((P - self.a) @ ab) / float(ab @ ab), 0, 1)
            return np.linalg.norm(P - self.a - t[:, None] * ab, axis=1) - (self.ra + (self.rb - self.ra) * t)
        Lc = (P - self.c) @ self.R
        return np.hypot(np.hypot(Lc[:, 0], Lc[:, 2]) - self.M, Lc[:, 1]) - self.m

    def mesh(self):
        q = self.maille
        if self.k == 'e':
            v, f = sphere_mesh(max(8, round(32 * q)), max(4, round(16 * q)))
            v = self.c + (v * self.r) @ self.R.T
            if self.coupe is not None:
                v[:, 1] = np.maximum(v[:, 1], self.coupe)
            if self.rase is not None:
                v[:, 1] = np.minimum(v[:, 1], self.rase)
            return v, f
        if self.k == 'b':
            v, f = box_mesh()
            return self.c + (v * self.r) @ self.R.T, f
        if self.k == 'p':
            z, y = self.profil.T
            n = len(z)
            v = np.array([(x, y[i], z[i]) for x in (-self.l, self.l) for i in range(n)])
            f = [t for i in range(1, n - 1) for t in ((0, i, i + 1), (n, n + i + 1, n + i))]
            for i in range(n):
                j = (i + 1) % n
                f += [(i, n + i, n + j), (i, n + j, j)]
            return self.c + v @ self.R.T, np.array(f)
        if self.k == 'y':
            v, f = cylinder_mesh(getattr(self, 'cotes', max(8, round(20 * q))))
            F = frame_y(self.b - self.a, V(0.0123, 0.31, 1))
            n = float(np.linalg.norm(self.b - self.a))
            r = self.ra + (self.rb - self.ra) * v[:, 1]
            w = np.stack([v[:, 0] * r, v[:, 1] * n, v[:, 2] * r], axis=1)
            return self.a + w @ F.T, f
        if self.k == 'c':
            v, f = sphere_mesh(max(8, round(20 * q)), max(4, 2 * round(5 * q)))
            F = self.F if self.plat != 1.0 else frame_y(self.b - self.a, V(0.0123, 0.31, 1))
            haut = v[:, 1] >= -1e-9
            w = np.where(haut[:, None], v * self.rb, v * self.ra) * np.array([1, 1, self.plat])
            return np.where(haut[:, None], self.b, self.a) + w @ F.T, f
        v, f = torus_mesh(self.M, self.m, max(10, round(36 * q)), max(6, round(12 * q)))
        return self.c + v @ self.R.T, f

    def color(self, P):
        if self.paint:
            return self.paint(P)
        return np.tile(self.couleur, (len(P), 1))

    def volume(self, prefixe=''):
        """Le volume de contrôle de la forme, tel qu'il est écrit dans la fiche."""
        d = dict(id=prefixe + self.nom, os=self.os, partie=self.partie or 'objet', genre=self.proxy, k={'t': 'e', 'y': 'c'}.get(self.k, self.k),
                 couleur=int(round(self.couleur[0] * 255)) << 16 | int(round(self.couleur[1] * 255)) << 8 | int(round(self.couleur[2] * 255)))
        if self.k in 'eb':
            d.update(c=L(self.c), r=L(self.r), R=L(self.R))
        elif self.k in 'cy':
            d.update(a=L(self.a), b=L(self.b), r=round((self.ra + self.rb) / 2 * (1 + self.plat) / 2, 5))
            if self.plat != 1.0:                                   # un boudin aplati : son vrai rayon, de combien et dans quel sens il est aplati
                d.update(plein=round((self.ra + self.rb) / 2, 5), plat=self.plat, face=L(self.F[:, 2]))
        else:
            d.update(c=L(self.c), r=L([self.M + self.m, self.m, self.M + self.m]), R=L(self.R))
        return d


def E(nom, os_, c, r, R=None, **kw):
    return Part(nom, os_, 'e', c=c, r=r, R=np.eye(3) if R is None else R, **kw)


def C(nom, os_, a, b, ra, rb=None, **kw):
    return Part(nom, os_, 'c', a=a, b=b, ra=ra, rb=ra if rb is None else rb, **kw)


def Cy(nom, os_, a, b, ra, rb=None, **kw):
    """Un cylindre à fonds plats (ou un tronc de cône), de a à b."""
    return Part(nom, os_, 'y', a=a, b=b, ra=ra, rb=ra if rb is None else rb, **kw)


def T(nom, os_, c, M, m, R=None, **kw):
    return Part(nom, os_, 't', c=c, M=M, m=m, R=np.eye(3) if R is None else R, **kw)


def Bo(nom, os_, c, r, R=None, **kw):
    return Part(nom, os_, 'b', c=c, r=r, R=np.eye(3) if R is None else R, **kw)


def Prisme(nom, os_, c, profil, l, R=None, **kw):
    """Un contour convexe (points (z, y)) étiré de -l à l le long de x : un pignon, un pan de toit."""
    return Part(nom, os_, 'p', c=c, profil=profil, l=l, R=np.eye(3) if R is None else R, **kw)


# ─── Motifs de peinture ───────────────────────────────────────────────────────
def uni(couleur):
    c = hexa(couleur) if isinstance(couleur, str) else np.asarray(couleur, float)
    return lambda P: np.tile(c, (len(P), 1))


def rayures(origine, axe, ref, n, fond, trait, part=0.125):
    """n bandes autour d'un axe ; `part` est la demi-largeur du trait dans la bande."""
    axe, ref = unit(axe), unit(ref)
    ref = unit(ref - axe * (ref @ axe))
    cote = np.cross(axe, ref)
    fond, trait = np.asarray(fond, float), np.asarray(trait, float)

    def f(P):
        v = P - origine
        u = (np.arctan2(v @ cote, v @ ref) / (2 * math.pi) * n) % 1.0
        k = np.clip((part - np.abs(u - 0.5)) / 0.02 + 0.5, 0, 1)   # bord adouci : net sans crénelage
        return fond + (trait - fond) * k[:, None]
    return f


def ellipse(P, c, R, rx, ry, depth=0.05):
    """Les points de P qui tombent dans une pastille posée en c (repère R : x, y dans la pastille)."""
    q = (P - c) @ R
    return ((q[:, 0] / rx) ** 2 + (q[:, 1] / ry) ** 2 < 1) & (np.abs(q[:, 2]) < depth)


def ecailles(centre, rayons, fond, trait, clair=None, pas=(0.42, 0.2), force=0.34):
    """Un plumage : de petits arcs en quinconce, tracés en longitude et hauteur autour d'un œuf."""
    centre, rayons = np.asarray(centre, float), np.asarray(rayons, float)
    fond, trait = np.asarray(fond, float), np.asarray(trait, float)
    clair = None if clair is None else np.asarray(clair, float)

    def f(P):
        n = (P - centre) / rayons
        lon = np.arctan2(n[:, 0], n[:, 2])
        lat = np.arcsin(np.clip(n[:, 1] / np.maximum(np.linalg.norm(n, axis=1), 1e-9), -1, 1))
        v = lat / pas[1]
        rang = np.floor(v)
        u = lon * np.cos(np.clip(lat, -1.2, 1.2)) / pas[0] + 0.5 * (rang % 2)
        x, y = (u % 1.0) - 0.5, (v % 1.0)
        d = np.abs(np.hypot(x, (y - 1.0) * 0.9) - 0.5)          # un arc qui pend sous le haut de la case
        col = np.tile(fond, (len(P), 1))
        k = np.clip((0.07 - d) / 0.03, 0, 1) * force
        col = col + (trait - col) * k[:, None]
        if clair is not None:
            d2 = np.abs(np.hypot(x, (y - 0.8) * 0.9) - 0.5)
            k2 = np.clip((0.045 - d2) / 0.03, 0, 1) * force * 0.6
            col = col + (clair - col) * k2[:, None]
        return col
    return f


# ─── Grain de matière : poil, tissu, tricot, coutures ────────────────────────
# Des retouches qui s'appliquent à des couleurs déjà peintes (col) sur les points P d'un masque :
# elles ne changent pas la teinte, elles lui donnent un grain lisible de près (Jérémie, 21/12 :
# « vêtements pas très détaillés, texture des mains et des poils pas assez détaillée »).
def bruit(P, pas, graine=0.0):
    """Un bruit doux (valeurs entre 0 et 1) de période `pas` (mètres ou vecteur par axe), en 3D."""
    q = np.asarray(P, float) / np.asarray(pas, float) + graine
    i = np.floor(q)
    f = q - i
    f = f * f * (3 - 2 * f)

    def h(dx, dy, dz):
        n = (i[:, 0] + dx) * 12.9898 + (i[:, 1] + dy) * 78.233 + (i[:, 2] + dz) * 37.719
        return (np.sin(n) * 43758.5453) % 1.0
    x0 = h(0, 0, 0) * (1 - f[:, 0]) + h(1, 0, 0) * f[:, 0]
    x1 = h(0, 1, 0) * (1 - f[:, 0]) + h(1, 1, 0) * f[:, 0]
    x2 = h(0, 0, 1) * (1 - f[:, 0]) + h(1, 0, 1) * f[:, 0]
    x3 = h(0, 1, 1) * (1 - f[:, 0]) + h(1, 1, 1) * f[:, 0]
    y0 = x0 * (1 - f[:, 1]) + x1 * f[:, 1]
    y1 = x2 * (1 - f[:, 1]) + x3 * f[:, 1]
    return y0 * (1 - f[:, 2]) + y1 * f[:, 2]


def _module(col, masque, k):
    if masque is None:
        masque = np.ones(len(col), bool)
    col[masque] = np.clip(col[masque] * k[masque][:, None], 0, 1)
    return col


def poil_sur(col, P, masque=None, pas=0.0028, long=4.0, force=0.2, axe=None):
    """Des mèches fines : un bruit étiré le long de `axe` (par défaut la verticale), en deux tailles,
    plus une ombre douce de touffes. Éclaircit et fonce la couleur autour de sa valeur."""
    P = np.asarray(P, float)
    if axe is not None:                                     # étirer le long d'un axe quelconque
        a = unit(np.asarray(axe, float))
        b = unit(np.cross(a, [0.0, 0.0, 1.0]) if abs(a[2]) < 0.9 else np.cross(a, [1.0, 0.0, 0.0]))
        c = np.cross(a, b)
        P = np.stack([P @ b, P @ a, P @ c], axis=1)
    fin = bruit(P, (pas, pas * long, pas))
    moyen = bruit(P, (pas * 2.3, pas * long * 2.0, pas * 2.3), 7.1)
    touffe = bruit(P, pas * 9, 3.3)
    k = 1 + force * ((fin - 0.5) * 1.3 + (moyen - 0.5) * 0.8 + (touffe - 0.5) * 0.6)
    return _module(col, masque, k)


def trame_sur(col, P, masque=None, pas=0.0018, force=0.07, serge=False):
    """Le grain d'un tissu : fils croisés (toile) ou en diagonale (sergé, comme un jean), un peu irréguliers."""
    P = np.asarray(P, float)
    u, v = (P[:, 0] + P[:, 2]) / pas, P[:, 1] / pas
    if serge:
        t = np.sin((u + v) * math.pi)
    else:
        t = np.sin(u * math.pi) * np.sin(v * math.pi)
    k = 1 + force * (t * 0.7 + (bruit(P, pas * 12) - 0.5) * 1.2)
    return _module(col, masque, k)


def tricot_sur(col, P, masque=None, pas=0.006, force=0.16):
    """Un tricot : des colonnes de petits V (mailles) et un léger relief entre elles."""
    P = np.asarray(P, float)
    u, v = (P[:, 0] + P[:, 2]) / pas, P[:, 1] / (pas * 0.8)
    x = (u % 1.0) - 0.5
    m = ((v + np.abs(x) * 1.2) % 1.0)
    t = np.clip(1 - np.abs(m - 0.5) * 4, 0, 1) - 0.5 * (np.abs(x) > 0.42)
    k = 1 + force * (t - 0.3)
    return _module(col, masque, k)


def piqure(distance, long, largeur=0.0011, pas=0.0055):
    """Une couture en pointillés : vrai là où |distance| < largeur et dans un point sur deux le long de `long`."""
    return (np.abs(distance) < largeur) & (((long / pas) % 1.0) < 0.6)
