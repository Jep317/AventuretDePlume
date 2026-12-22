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
