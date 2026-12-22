# Ce que les pièces du VRAI vestiaire du jeu ont en commun (le « _ » tient ce fichier hors de la liste).
#
# Une pièce du vestiaire porte l'identifiant de l'objet du jeu (src/data/wardrobe.tsx : « beanie », « boots »…)
# et existe dans les mêmes couleurs : `COULEURS` dans son fichier, la première est celle de départ, comme dans le
# jeu. `decrire(p, c)` reçoit la couleur (hexa) ; la forme n'en dépend pas : une seule forme (.glb), une image par
# couleur. outils/vestiaire.ts vérifie que ces listes et ces teintes sont bien celles du jeu.
import numpy as np

from fabrique.base import V, hexa, unit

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
