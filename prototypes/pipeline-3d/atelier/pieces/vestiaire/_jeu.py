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


# ─── Les habits et ce qui se pose sur le buste (lot « cou et habits ») ───────
def tombe(p, marge, bas, haut=None, evase=0.0):
    """La surface d'un tissu qui tombe du cou, à `marge` du tronc : il ne rentre pas dans les creux, et sous le plus
    large du ventre il pend au lieu de suivre la peau (`evase` : de combien il s'écarte par mètre). Rend S(t, y) :
    le point à l'azimut t (0 : devant, pi : le dos) et à la hauteur y."""
    formes = [p.part(n) for n in p.info['ancres']['tronc']['formes']]
    haut = p.info['ancres']['cou']['centre'][1] if haut is None else haut
    ts, ys, ds = np.linspace(-np.pi, np.pi, 73), np.linspace(bas, haut, 40), np.linspace(0, 0.5, 334)
    T_, Y_, D_ = np.meshgrid(ts, ys, ds, indexing='ij')
    P = np.stack([D_ * np.sin(T_), Y_, D_ * np.cos(T_)], axis=-1).reshape(-1, 3)
    dedans = (np.min([q.sdf(P) for q in formes], axis=0) < marge).reshape(T_.shape)
    R = dedans.sum(axis=2) * (ds[1] - ds[0])
    for r in R:
        k = int(np.argmax(r))
        r[:k] = r[k] + evase * (ys[k] - ys[:k])
        env = [0]                                                    # l'enveloppe : un tissu tendu entre ses points d'appui
        for i in range(1, len(ys)):
            while len(env) > 1 and (r[env[-1]] - r[env[-2]]) * (ys[i] - ys[env[-2]]) <= (r[i] - r[env[-2]]) * (ys[env[-1]] - ys[env[-2]]):
                env.pop()
            env.append(i)
        r[:] = np.interp(ys, ys[env], r[env])

    def S(t, y):
        i = ((t + np.pi) % (2 * np.pi)) / (2 * np.pi) * 72
        k = min(int(i), 71)
        d = np.interp(y, ys, R[k]) * (k + 1 - i) + np.interp(y, ys, R[k + 1]) * (i - k)
        return V(d * np.sin(t), y, d * np.cos(t))
    return S


def les(a, nom, S, bord, haut, bas, c, paint, lignes=9, colonnes=40, epais=0.0065, pend=None):
    """Un pan de tissu posé sur la surface S, fait de lés (des boudins plats). bord(y) : l'azimut où il commence et celui
    où il finit ; haut(t), bas(t) : ses hauteurs. Sous `pend` il tient au bassin sans suivre les cuisses."""
    from fabrique.base import C
    G = np.zeros((lignes + 1, colonnes + 1, 3))
    for j in range(colonnes + 1):
        for i in range(lignes + 1):
            t = 0.0
            for _ in range(3):                                       # l'azimut dépend de la hauteur, et la hauteur de l'azimut
                y = haut(t) + (bas(t) - haut(t)) * i / lignes
                b0, b1 = bord(y)
                t = b0 + (b1 - b0) * j / colonnes
            G[i, j] = S(t, y)
    for i in range(lignes):
        for j in range(colonnes + 1):
            A, B = G[i, j], G[i + 1, j]
            if np.linalg.norm(B - A) < 0.002:
                continue
            g, d = max(j - 1, 0), min(j + 1, colonnes)
            tr = 0.5 * (G[i + 1, d] - G[i + 1, g] + G[i, d] - G[i, g]) / (d - g)
            large = max(0.8 * np.linalg.norm(tr), 1.2 * epais)
            u, L_ = unit(B - A), np.linalg.norm(B - A)               # le bout d'un boudin est rond : il s'arrête avant le bord
            if i == lignes - 1:
                B = B - u * min(0.85 * large, 0.9 * L_)
            if i == 0:
                A = A + u * min(0.85 * large, 0.05 * L_ if lignes == 1 else 0.9 * L_)
            colle = pend is None or 0.5 * (A[1] + B[1]) > pend
            a.forme(C(f'{nom}{i}_{j}', 'hips' if not colle else 'chest', A, B, large, plat=epais / large, face=unit(np.cross(tr, B - A)), paint=paint, couleur=c, epouse=colle))
    return G


def ligne(a, nom, pts, r, **kw):
    """Un cordon (une bordure, un ourlet) le long de points."""
    from fabrique.base import C
    for i in range(len(pts) - 1):
        a.forme(C(f'{nom}{i}', kw.get('os_', 'hips'), pts[i], pts[i + 1], r, **{k: v for k, v in kw.items() if k != 'os_'}))


def tasse_flancs(a, p, marge):
    """Les plumes ébouriffées des flancs rentrent sous l'habit, comme sous le pull."""
    tronc = p.info['ancres']['tronc']
    from fabrique.base import E
    a.tasser(tronc['tasse'], [E('sous' + q.nom, q.os, q.c, q.r + marge) for q in map(p.part, tronc['formes'])])


def coque(a, p, e, bas, paint, c):
    """Un habit fermé et ajusté : les œufs du tronc grossis de `e`, coupés à plat en bas (comme le pull). Rend le centre
    et les rayons du tour à la hauteur de la coupe, pour y poser un ourlet."""
    from fabrique.base import E
    formes = [p.part(n) for n in p.info['ancres']['tronc']['formes']]
    dessus = []
    for q in formes:
        n = E('coque' + q.nom, q.os, q.c + V(0, 0.4 * e, 0), q.r + V(e, 0.6 * e, e), paint=paint, couleur=c, epouse=True)
        n.coupe = bas
        dessus.append(a.forme(n))
    a.tasser(p.info['ancres']['tronc']['tasse'], dessus)
    g = max(formes, key=lambda q: q.r[0])
    h = (1 - ((bas - g.c[1]) / g.r[1]) ** 2) ** 0.5
    return V(g.c[0], bas, g.c[2]), g.r[0] * h, g.r[2] * h


def manteau(a, p, c, paint, ouvre=(0.3, 0.42, 0.3), bas=0.186, marge=0.011, evase=0.05):
    """Un manteau ouvert devant, qui tombe droit et s'échancre dans le dos pour laisser passer la queue. ouvre : l'azimut
    des bords au cou, au ventre, en bas. Rend S, les points des deux bords et ceux de l'ourlet."""
    cou = p.info['ancres']['cou']
    sommet = cou['centre'][1] - 0.1 * cou['epais']
    arche = p.info['ancres']['tronc']['bas'] + 0.05
    S = tombe(p, marge, bas, sommet, evase)

    def bord(y):
        k = np.clip((sommet - y) / (sommet - bas), 0, 1)
        o = np.interp(k, (0, 0.55, 1), ouvre)
        return o, 2 * np.pi - o

    def fin(t):
        k = np.clip((0.88 - abs(((t + 2 * np.pi) % (2 * np.pi)) - np.pi)) / 0.62, 0, 1)
        return bas + (arche - bas) * k * k * (3 - 2 * k)
    ventre = p.part(p.info['ancres']['tronc']['formes'][0]).c[1]
    G = les(a, 'drap', S, bord, lambda t: sommet, fin, c, paint, colonnes=48, pend=ventre - 0.02)
    tasse_flancs(a, p, marge - 0.004)
    return S, G[:, 0], G[:, -1], G[-1]


def pied_leve(a, p, nom, peinture, c, bas, os_=None):
    """Le bas d'une chaussure perchée (roues, crampons) : comme `pied_chausse`, mais son dessous est à la hauteur `bas`
    au-dessus du sol ; la patte y est tassée, donc Plume ne grandit pas. Rend les formes où tasser le pied."""
    from fabrique.base import E, Zf
    pd = p.info['ancres']['pieds']
    an, w, long, h = pd['cheville' + nom], pd['largeur'], pd['longueur'], pd['hauteur']
    d = 0.5 * (h - bas)
    av = V(an[0], bas + d, an[2])
    return [a.forme(E('pointe' + nom, 'foot' + nom, av + Zf * 0.55 * long, V(w, d, 0.5 * long), paint=peinture, couleur=c, proxy='corps')),
            a.forme(E('talon' + nom, 'foot' + nom, av + Zf * 0.08 * long, V(0.82 * w, d, 0.45 * long), paint=peinture, couleur=c, proxy='corps'))]


def tige(a, p, nom, peinture, c, large=0.8, evase=1.0, bas=0.0):
    """La tige d'une botte, sur le tibia (pas sur le pied : elle entrerait dans la cuisse). `large` : son rayon, en part
    de la largeur du pied ; `evase` : combien elle s'ouvre en haut. Rend la forme, le centre de son bord, son rayon et
    le repère de ce bord (y le long de la jambe)."""
    from fabrique.base import Cy, Zf, frame_y
    pd = p.info['ancres']['pieds']
    an, kn, long = pd['cheville' + nom], pd['genou' + nom], pd['longueur']
    r = large * pd['largeur']
    b, h = an + V(0, bas + 0.92 * r + 0.005 - an[1], 0.1 * long), an + V(0, pd['tige'] - an[1], 0.1 * long)
    y = unit(h - b)

    def cuir(P):                                                   # le dessus, à plat, est l'ombre du dedans
        col = np.array(peinture(P), float)
        q = P - h
        v = q @ y
        col[(v > -0.002) & (np.linalg.norm(q - v[:, None] * y, axis=1) < 0.86 * evase * r)] = nuance(c, -0.55)
        return col
    f = a.forme(Cy('tige' + nom, 'shin' + nom, b, h, 0.92 * r, evase * r, paint=cuir, couleur=c, proxy='membre'))
    return f, h, evase * r, frame_y(kn - an, Zf)


def harnais(a, p, attache, ep, couleur, x=0.72, marge=0.013):
    """Les deux bretelles de ce qui se porte sur le dos : du point `attache(s)` (dans l'objet) par-dessus l'épaule, puis
    sous le bras jusqu'au bas du dos. Elles suivent la peau. `marge` laisse la place d'un pull. Rend les points du devant de chaque côté (une boucle s'y pose)."""
    from fabrique.base import SIDES, C
    from pieces._outils import peau, sortir
    dos = p.info['ancres']['dos']
    bx, by, bz = dos['rayons']
    centre = dos['centre'] - unit(dos['normale']) * bz
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    devant = {}
    for nom, s in SIDES:
        pts = bretelle(p, s * x * bx, 0.12, 1.02, 0.6 * ep + marge)
        devant[nom], epaule = pts[-3], len(pts) - 2
        y0, y1 = pts[-1][1], dos['centre'][1] - 0.62 * by
        a0, a1 = np.arctan2(s * pts[-1][0], pts[-1][2] - centre[2]), np.pi - 0.3
        for k in np.linspace(0, 1, 11)[1:]:
            t = a0 + (a1 - a0) * k ** 1.5                          # elle descend d'abord, puis tourne : pas d'angle droit
            pts.append(sortir(corps, V(centre[0], y0 + (y1 - y0) * (1 - (1 - k) ** 2), centre[2]), V(s * np.sin(t), 0, np.cos(t)), 0.6 * ep + marge))
        pts.insert(0, np.asarray(attache(s), float))
        for i in range(len(pts) - 1):
            a.forme(C(f'bretelle{i}{nom}', 'chest', pts[i], pts[i + 1], ep, plat=0.5, face=unit(pts[i] - centre), couleur=couleur,
                      epouse=i < epaule))                         # sous le bras elles tiennent au buste : l'aile levée ne les emporte pas
    return devant


def cercle(a, nom, os_, c, rx, rz, m, n=24, **kw):
    """Comme `anneau`, mais rigide sur son os : le bord d'un panier ou d'un chausson, qui ne doit pas suivre la peau d'à côté."""
    from fabrique.base import C
    pts = [c + V(rx * np.sin(t), 0, rz * np.cos(t)) for t in np.linspace(0, 2 * np.pi, n + 1)]
    for i in range(n):
        a.forme(C(f'{nom}{i}', os_, pts[i], pts[i + 1], m, **kw))


def dossier(a, p, o, large, haut, couleur):
    """Le coussin entre le dos et ce qu'on y porte (centré en o) : il comble le vide que laisse la tête."""
    from fabrique.base import E
    from pieces._outils import peau, poser
    dos = p.info['ancres']['dos']
    s = poser(peau(p, os_=('chest', 'hips'), genres=('corps',)), V(0, o[1], dos['centre'][2]), dos['normale'], 0.004)
    a.forme(E('dossier', 'chest', V(0, o[1], (s[2] + o[2]) / 2), V(large, haut, (s[2] - o[2]) / 2 + 0.004), couleur=couleur))
