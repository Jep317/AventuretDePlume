# Ce que les pièces du VRAI vestiaire du jeu ont en commun (le « _ » tient ce fichier hors de la liste).
#
# Une pièce du vestiaire porte l'identifiant de l'objet du jeu (src/data/wardrobe.tsx : « beanie », « boots »…)
# et existe dans les mêmes couleurs : `COULEURS` dans son fichier, la première est celle de départ, comme dans le
# jeu. `decrire(p, c)` reçoit la couleur (hexa) ; la forme n'en dépend pas : une seule forme (.glb), une image par
# couleur. outils/vestiaire.ts vérifie que ces listes et ces teintes sont bien celles du jeu.
import numpy as np

from fabrique.base import Part, V, hexa, unit

TEINTES = dict(rouge='#E8505B', orange='#F39C4A', jaune='#F7D038', dore='#E3AE2B', vert='#2FA36B', ciel='#8FD3F4', bleu='#2E86DE', marine='#3D3F8F',
               violet='#7B5CC4', rose='#F28AB2', blanc='#FFFFFF', argent='#C9CBD2', noir='#3A3D52', marron='#9A5B2E')
OR = hexa('#F7C948')
BLANC = hexa('#FBF8F0')


def nuance(c, k):
    """Assombrit (k < 0) ou éclaircit (k > 0) une couleur : la fonction `shade` du jeu."""
    c = hexa(c) if isinstance(c, str) else np.asarray(c, float)
    return c * (1 + k) if k < 0 else c + (1 - c) * k


def assise(p, tour, recul=-0.1, penche=-0.2):
    """Où un chapeau de rayon `tour` (part du rayon de la tête, 0 à 1) se pose sur la tête : le centre de son bord,
    son rayon, son inclinaison (un peu vers l'arrière : le front et les sourcils restent libres)."""
    from fabrique.base import Rx
    t = p.info['ancres']['tete']
    rx, ry, rz = t['rayons']
    h = (1 - tour * tour) ** 0.5
    return t['centre'] + V(0, h * ry, recul * rz), tour * (rx + rz) / 2, Rx(penche)


def coucher(a, p, angle):
    """Un chapeau couche ce qui se dresse sur la tête (les aigrettes de Plume : ancre `tete.dresse`) : l'os penche
    vers le dehors tant que la pièce est portée. La partie du corps n'est pas changée, seulement sa pose."""
    for nom, s in p.info['ancres']['tete'].get('dresse', {}).items():
        a.info.setdefault('plie', []).append(dict(os=nom, axe=V(0, 0, 1), angle=-s * angle))


def etoile(P, c, R, r, creux=0.45, fond=0.08):
    """Les points de P dans une étoile à cinq branches posée en c (repère R : x, y dans son plan)."""
    q = (P - c) @ R
    a = np.arctan2(q[:, 0], q[:, 1])
    d = np.hypot(q[:, 0], q[:, 1])
    s = np.abs(((a / (2 * np.pi / 5)) + 0.5) % 1.0 - 0.5) * 2            # 0 sur une branche, 1 dans un creux
    A, B = np.array([0.0, r]), np.array([np.sin(np.pi / 5), np.cos(np.pi / 5)]) * r * creux
    th = s * np.pi / 5
    n = np.array([B[1] - A[1], A[0] - B[0]])                             # le bord d'une branche : la droite A-B
    bord = (A @ n) / (np.sin(th) * n[0] + np.cos(th) * n[1])
    return (d < bord) & (np.abs(q[:, 2]) < fond)


def vers(z, y=(0, 1, 0)):
    """Un repère (x, y, z en colonnes) tourné vers z, le haut au plus près de y."""
    z = unit(z)
    y = unit(np.asarray(y, float) - z * float(np.dot(y, z)))
    return np.stack([np.cross(y, z), y, z], axis=1)


def anneau(a, nom, os_, c, rx, rz, m, n=40, **kw):
    """Un bourrelet couché autour d'un tour qui n'est pas rond (le bas d'un pull sur un ventre) : des boudins bout à bout."""
    from fabrique.base import C
    pts = [c + V(rx * np.sin(t), 0, rz * np.cos(t)) for t in np.linspace(0, 2 * np.pi, n + 1)]
    for i in range(n):
        a.forme(C(f'{nom}{i}', os_, pts[i], pts[i + 1], m, epouse=True, **kw))


def pied_chausse(a, p, nom, peinture, c, semelle, epais=0.0085):
    """Le bas d'une chaussure : la pointe et le talon, qui contiennent toute la patte, et la semelle. Rend les formes
    où tasser le pied."""
    from fabrique.base import E, Zf
    pd = p.info['ancres']['pieds']
    an, w, long, h = pd['cheville' + nom], pd['largeur'], pd['longueur'], pd['hauteur']
    av = an + V(0, 0.5 * h - an[1], 0)
    pied = [a.forme(E('pointe' + nom, 'foot' + nom, av + Zf * 0.55 * long, V(w, 0.5 * h, 0.5 * long), paint=peinture, couleur=c, proxy='corps')),
            a.forme(E('talon' + nom, 'foot' + nom, av + Zf * 0.08 * long, V(0.82 * w, 0.5 * h, 0.45 * long), paint=peinture, couleur=c, proxy='corps'))]
    a.forme(E('semelle' + nom, 'foot' + nom, V(an[0], epais + 0.0005, an[2] + 0.36 * long), V(1.02 * w, epais, 0.72 * long), couleur=semelle))
    return pied


def bretelle(p, x, de, a, marge, n=14, hauteur=0.2):
    """Les points d'une bretelle dans le plan vertical x : du dos (de = 0) par-dessus l'épaule (0,5) jusqu'au devant (1),
    posés sur la peau du tronc et de l'épaule à `marge`."""
    from pieces._outils import peau, sortir
    dos = p.info['ancres']['dos']
    m, by = unit(dos['normale']), dos['rayons'][1]
    centre = dos['centre'] - m * dos['rayons'][2] + V(x, hauteur * by, 0)
    tout = peau(p, os_=('chest', 'hips', 'upperArmL', 'upperArmR'))
    return [sortir(tout, centre, m * np.cos(k * np.pi) + V(0, 1, 0) * np.sin(k * np.pi), marge) for k in np.linspace(de, a, n)]


def bord_large(a, base, R, r0, r1, haut, ep, couleur, n=56, k=1.0, **kw):
    """Le bord d'un chapeau qui n'est pas plat (il se relève, il ondule) : des rayons plats du tour de tête r0 au dehors
    r1, à la hauteur haut(t) au bout (t : l'angle, 0 devant), et un ourlet. k : la profondeur pour une largeur de 1."""
    from fabrique.base import C
    pt = lambda t, r, y: base + R @ V(r * np.sin(t), y, k * r * np.cos(t))
    T_ = np.linspace(0, 2 * np.pi, n + 1)
    for i in range(n):
        t, suite = T_[i], T_[i + 1]
        bout = r1 - 0.7 * 0.75 * 2 * np.pi * r1 / n                # les rayons s'arrêtent un peu avant l'ourlet : sinon il est festonné
        A, M, B = pt(t, r0, 0), pt(t, (r0 + r1) / 2, 0.35 * haut(t)), pt(t, bout, 0.95 * haut(t))
        travers = pt(t + 0.05, r1, haut(t + 0.05)) - pt(t - 0.05, r1, haut(t - 0.05))
        large = lambda r: 0.75 * 2 * np.pi * r / n
        for j, (P, Q, ra, rb) in enumerate(((A, M, large(r0), large((r0 + r1) / 2)), (M, B, large((r0 + r1) / 2), large(r1)))):
            a.forme(C(f'aile{i}_{j}', 'head', P, Q, ra, rb, plat=ep / rb, face=np.cross(travers, Q - P), couleur=couleur, **kw))
        a.forme(C(f'ourlet{i}', 'head', pt(t, r1, haut(t)), pt(suite, r1, haut(suite)), 1.25 * ep, couleur=couleur, **kw))


def serre_tete(a, p, couleur, epais=0.0125, jusque=1.15, recul=-0.02):
    """Un serre-tête posé sur le dessus de la tête, d'un côté à l'autre. Rend une fonction : angle (0 : le sommet,
    positif vers sa gauche) -> le point de la tête sous le serre-tête, et la direction vers le dehors."""
    from fabrique.base import C
    from pieces._outils import sortir
    t = p.info['ancres']['tete']
    tete = p.part(t['evite'][0])
    c = t['centre'] + V(0, 0, recul)

    def en(ang, marge=0.0):
        d = V(np.sin(ang), np.cos(ang), 0)
        return sortir(lambda P: tete.sdf(np.atleast_2d(P)), c, d, marge), d
    pts = [en(x, 0.4 * epais) for x in np.linspace(-jusque, jusque, 25)]
    for i in range(24):
        a.forme(C(f'serre{i}', 'head', pts[i][0], pts[i + 1][0], epais, plat=0.7, face=pts[i][1], couleur=couleur))
    return en


# ─── Étoiles et lunes en relief, nappes de tissu (objets propres à Plume, 22/12) ───
def lune(P, c, R, r, fond=0.08):
    """Les points de P dans un croissant ouvert vers +x, de hauteur 2r, posé en c (le croissant du jeu, owl.tsx)."""
    q = (P - c) @ R
    return (np.hypot(q[:, 0] - 0.35 * r, q[:, 1]) < r) & (np.hypot(q[:, 0] - 1.1 * r, q[:, 1]) > 1.25 * r) & (q[:, 0] < 0.35 * r) & (np.abs(q[:, 2]) < fond)


def etoile_relief(a, nom, os_, c, R, r, epais=0.3, **kw):
    """Une étoile à cinq branches en volume, à plat dans le plan x, y du repère R."""
    from fabrique.base import C
    for i in range(5):
        t = 2 * np.pi * i / 5
        a.forme(C(f'{nom}{i}', os_, c, c + R @ V(np.sin(t), np.cos(t), 0) * 0.9 * r, 0.42 * r, 0.1 * r, plat=epais, face=R[:, 2], **kw))


def lune_relief(a, nom, os_, c, R, r, epais=0.6, n=12, **kw):
    """Le même croissant que `lune`, en volume : des boudins bout à bout, épais au milieu, fins aux cornes."""
    from fabrique.base import C
    y = np.sin(np.linspace(-1.35, 1.35, n + 1)) * r
    dehors, dedans = 0.35 * r - np.sqrt(r * r - y * y), 1.1 * r - np.sqrt(1.5625 * r * r - y * y)
    demi = np.maximum((dedans - dehors) / 2 * np.sqrt(1 - (y / r) ** 2) ** 0.5, 0.045 * r)
    pts = [c + R @ V(x, h, 0) for x, h in zip((dehors + dedans) / 2, y)]
    for i in range(n):
        a.forme(C(f'{nom}{i}', os_, pts[i], pts[i + 1], demi[i], demi[i + 1], plat=epais, face=R[:, 2], **kw))


def tour_tronc(p, t, y):
    """Le rayon du tronc (ancre « tronc ») à l'azimut t (0 : devant, pi : dans le dos) et à la hauteur y."""
    r = np.zeros(np.broadcast(t, y).shape)
    for g in (p.part(n) for n in p.info['ancres']['tronc']['formes']):
        h = np.sqrt(np.clip(1 - ((y - g.c[1]) / g.r[1]) ** 2, 0, 1))
        r = np.maximum(r, h / np.hypot(np.sin(t) / g.r[0], np.cos(t) / g.r[2]))
    return r


class Nappe(Part):
    """Un tissu : une grille de points (lignes × colonnes × 3) à qui on donne une épaisseur. Pour un pan qui n'est ni
    un œuf ni un boudin (un gilet ouvert, une toge)."""

    def __init__(self, nom, os_, grille, epais, **kw):
        from mathutils import Vector
        from mathutils.bvhtree import BVHTree
        G = np.asarray(grille, float)
        P = G.reshape(-1, 3)
        super().__init__(nom, os_, 'e', c=P.mean(0), r=np.maximum(np.ptp(P, axis=0) / 2, epais), sig=epais, **kw)
        n, m = G.shape[:2]
        N = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))
        N /= np.maximum(np.linalg.norm(N, axis=2), 1e-9)[:, :, None]
        self.demi = epais / 2
        i, j = [x.ravel() for x in np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij')]
        q = np.stack([i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j], axis=1)
        une = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        tour = np.concatenate([np.arange(m), np.arange(1, n) * m + m - 1, (n - 1) * m + np.arange(m - 2, -1, -1), np.arange(n - 2, 0, -1) * m])
        s, k = np.roll(tour, -1), n * m
        self.v = np.concatenate([P + self.demi * N.reshape(-1, 3), P - self.demi * N.reshape(-1, 3)])
        self.f = np.concatenate([une, une[:, ::-1] + k, np.stack([tour, tour + k, s + k], 1), np.stack([tour, s + k, s], 1)])
        T_ = self.v[self.f]
        if np.einsum('ij,ij->', T_[:, 0], np.cross(T_[:, 1], T_[:, 2])) < 0:      # les faces vers le dehors
            self.f = self.f[:, ::-1]
        self.arbre, self.Vector = BVHTree.FromPolygons([Vector(x) for x in P], une.tolist()), Vector

    def sdf(self, P):
        return np.array([self.arbre.find_nearest(self.Vector(x))[3] for x in np.atleast_2d(P)]) - self.demi

    def mesh(self):
        return self.v, self.f


def habit_ouvert(a, p, nom, haut, bas, ouvert, epais, ecart=0.004, ample=lambda t, y: 0.0, tombe=0.5, lignes=26, colonnes=72, **kw):
    """Un habit sans manches ouvert devant, posé sur le tronc de `haut` à `bas`. ouvert(k) : la demi-ouverture (angle) à la
    part k de la hauteur (0 : en haut) ; ample(t, k) : ce que le tissu s'écarte du corps ;
    tombe : sous le plus large du ventre, 0 : il rentre avec lui, 1 : il tombe droit. Rend les deux bords, de haut en bas."""
    k = np.linspace(0, 1, lignes + 1)[:, None]
    o = np.array([ouvert(float(x)) for x in k[:, 0]])[:, None]
    t = o + (2 * np.pi - 2 * o) * np.linspace(0, 1, colonnes + 1)[None, :]
    y = haut + (bas - haut) * np.repeat(k, colonnes + 1, axis=1)
    tronc = tour_tronc(p, t, y)
    r = tombe * np.maximum.accumulate(tronc, axis=0) + (1 - tombe) * tronc + ecart + epais / 2 + ample(t, np.repeat(k, colonnes + 1, axis=1))
    G = np.stack([r * np.sin(t), y, r * np.cos(t)], axis=2)
    a.forme(Nappe(nom, 'chest', G, epais, epouse=True, **kw))
    return G[:, 0], G[:, -1]


def sous_habit(a, p, epais):
    """Tasse les plumes des flancs sous un habit du tronc (des œufs qu'on ne voit pas : la nappe n'a pas de dedans)."""
    from fabrique.base import E
    tr = p.info['ancres']['tronc']
    a.tasser(tr['tasse'], [E('dessous' + q.nom, q.os, q.c, q.r + epais) for q in (p.part(n) for n in tr['formes'])])


def bandeau_tete(a, p, nom, tangage, de, a_, demi, n=26, plat=0.4, **kw):
    """Une sangle sur la peau de la tête, à la hauteur `tangage` (angle), de l'azimut `de` à `a_` (0 : devant)."""
    from fabrique.base import C
    c = p.info['ancres']['tete']['centre']
    pts = [p.sur_tete(t, tangage, 1.0) for t in np.linspace(de, a_, n + 1)]
    pts = [q + unit(q - c) * demi * plat * 0.9 for q in pts]
    for i in range(n):
        a.forme(C(f'{nom}{i}', 'head', pts[i], pts[i + 1], demi, plat=plat, face=unit(pts[i] - c), **kw))
    return pts


def ceinture(a, p, nom, y, demi, ecart=0.003, n=44, plat=0.4, **kw):
    """Une ceinture posée sur le ventre à la hauteur y."""
    from fabrique.base import C
    t = np.linspace(0, 2 * np.pi, n + 1)
    r = tour_tronc(p, t, np.full(n + 1, y)) + ecart + demi * plat
    pts = np.stack([r * np.sin(t), np.full(n + 1, y), r * np.cos(t)], axis=1)
    for i in range(n):
        a.forme(C(f'{nom}{i}', 'hips', pts[i], pts[i + 1], demi, plat=plat, face=V(np.sin(t[i]), 0, np.cos(t[i])), epouse=True, **kw))
