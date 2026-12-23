# Ce qu'on voit sur les maisons de pêcheurs du port (port_maison.py) : filet pendu, flotteurs, bouées de casier, rames, poissons
# qui sèchent, enseigne et girouette en poisson, hublot, planches d'angle. Repère d'une façade (_village.facade) : z = 0
# le nu du mur, +z la rue. Aucun texte. Le préfixe « _ » : ce n'est pas un objet.
import numpy as np

from fabrique.base import Bo, Cy, E, Prisme, Rx, Rz, T, V, hexa
from objets._quai import mailles

BOIS, CORDE, BLANC, ROUGE, METAL = '#8E6A42', '#D8BE86', '#F4F0E6', '#D9443A', '#3D4148'
JAUNE, BLEU, VERT = '#F0B93E', '#3E7DB8', '#4F9A7C'
FLOTTEURS = (ROUGE, JAUNE, BLANC, BLEU)
# Le profil couché regarde +z : l'axe x d'un prisme devient l'épaisseur vers la rue, son z la largeur.
FACE = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)


def corde(o, nom, a, b, creux, n=6, r=0.007, couleur=CORDE):
    """Une corde qui pend de `a` à `b`. Rend ses points."""
    pts = [a + (b - a) * t - V(0, creux * 4 * t * (1 - t), 0) for t in np.linspace(0, 1, n + 1)]
    for i in range(n):
        o.forme(Cy(f'{nom}{i}', None, pts[i], pts[i + 1], r, couleur=couleur, cotes=5))
    return pts


def angles(o, lx, lz, y0, h, couleur=BLANC):
    """Les planches blanches qui finissent un bardage : aux quatre coins, et la bande où il commence."""
    for i, (sx, z) in enumerate(((-1, 0), (1, 0), (-1, -2 * lz), (1, -2 * lz))):
        o.forme(Bo(f'angle{i}', None, V(sx * lx, (y0 + h) / 2, z), V(0.055, (h - y0) / 2, 0.055), couleur=couleur))
    o.forme(Bo('bande', None, V(0, y0, -lz), V(lx + 0.035, 0.04, lz + 0.035), couleur=couleur))


def filet(o, x, y, larg, haut, z=0.07, couleur='#4F8FA0', fil='#2E5966', pans=11):
    """Un filet pendu à une perche contre le mur : des pans qui ondulent, plus longs sur les bords, des lièges en haut."""
    o.forme(Cy('perche', None, V(x - larg - 0.1, y, z), V(x + larg + 0.1, y, z), 0.018, couleur=BOIS, cotes=8))
    for s in (-1, 1):
        o.forme(Bo(f'perche_patte{s}', None, V(x + s * larg * 0.8, y, z / 2), V(0.014, 0.014, z / 2), couleur=METAL))
    peint = mailles(hexa(couleur), hexa(fil), pas=0.055, part=0.2)
    bas = lambda u: -haut * (0.7 + 0.3 * u * u)
    for i in range(pans):
        t = -1 + (2 * i + 1) / pans
        g, d = t - 1.15 / pans, t + 1.15 / pans           # les bords du pan, un peu sous ses voisins (pas de jour) ; le bas suit la courbe
        o.forme(Prisme(f'filet{i}', None, V(x, y, z + 0.003 * (-1) ** i), [(g * larg, 0), (d * larg, 0), (d * larg, bas(d)), (g * larg, bas(g))], 0.005, R=FACE, paint=peint))
        if i % 2 == 0:
            o.forme(E(f'liege{i}', None, V(x + t * larg, y - 0.03, z + 0.03), V(0.034, 0.024, 0.024), couleur='#E6B24A', maille=0.35))


def flotteurs(o, nom, a, b, creux=0.12, n=7, r=0.05):
    """Une guirlande de flotteurs de toutes les couleurs, pendue de `a` à `b`."""
    pts = corde(o, nom, a, b, creux, n=n + 1)
    for i, p in enumerate(pts[1:-1]):
        o.forme(E(f'{nom}_flotteur{i}', None, p - V(0, r * 0.9, 0), V(r * 0.85, r * 1.1, r * 0.85), couleur=FLOTTEURS[i % 4], maille=0.45))


def bouees(o, nom, x, y, couleurs, z=0.06):
    """Des bouées de casier pendues à un clou, en grappe : un fuseau à bande blanche, son bâton."""
    o.forme(Cy(f'{nom}_clou', None, V(x, y, 0), V(x, y, z + 0.03), 0.012, couleur=METAL, cotes=6))
    for i, c in enumerate(couleurs):
        dx, dy = (i - (len(couleurs) - 1) / 2) * 0.13, 0.2 + 0.09 * (i % 2)
        p = V(x + dx, y - dy, z)
        o.forme(Cy(f'{nom}_fil{i}', None, V(x, y, z), p + V(0, 0.09, 0), 0.006, couleur=CORDE, cotes=5))
        o.forme(Cy(f'{nom}_haut{i}', None, p, p + V(0, 0.09, 0), 0.058, 0.02, couleur=c, cotes=10))
        o.forme(Cy(f'{nom}_milieu{i}', None, p - V(0, 0.06, 0), p, 0.058, couleur=BLANC, cotes=10))
        o.forme(Cy(f'{nom}_bas{i}', None, p - V(0, 0.15, 0), p - V(0, 0.06, 0), 0.025, 0.058, couleur=c, cotes=10))


def rames(o, x, h=1.5, couleur=ROUGE):
    """Deux rames debout contre le mur, croisées, la pelle peinte en l'air."""
    for i, s in enumerate((-1, 1)):
        a, b = V(x - s * 0.12, 0.0, 0.2 + 0.03 * i), V(x + s * 0.13, h, 0.05 + 0.03 * i)
        o.forme(Cy(f'rame{i}', None, a, b, 0.02, couleur='#C79A62', cotes=8))
        o.forme(Bo(f'pelle{i}', None, a + (b - a) * 0.88, V(0.065, 0.19, 0.012), R=Rz(-s * 0.165), couleur=couleur))
        o.forme(Bo(f'pelle_bande{i}', None, a + (b - a) * 0.82, V(0.067, 0.03, 0.014), R=Rz(-s * 0.165), couleur=BLANC))


def poisson(o, nom, c, l, couleur, ventre=None, R=None, ep=0.012):
    """Un poisson découpé dans une planche (corps, queue, nageoire, œil), la tête vers -x de `R`, long de 2 × `l`."""
    R = np.eye(3) if R is None else R
    c, col = np.asarray(c, float), hexa(couleur)
    clair = col * 0.5 + 0.5 if ventre is None else hexa(ventre)

    def peint(P):
        q = (P - c) @ R
        out = np.where((q[:, 1] < -0.08 * l)[:, None], clair, col)
        out[np.abs(q[:, 0] + 0.42 * l) < 0.035 * l] = col * 0.7                       # l'ouïe
        out[np.hypot(q[:, 0] + 0.66 * l, q[:, 1] - 0.09 * l) < 0.085 * l] = hexa('#2B2F36')
        return out
    corps = [(-1.0, 0.0), (-0.72, 0.27), (-0.25, 0.38), (0.2, 0.28), (0.6, 0.07), (0.6, -0.07), (0.2, -0.26), (-0.25, -0.36), (-0.72, -0.25)]
    # FACE envoie le z du profil sur x
    o.forme(Prisme(f'{nom}_corps', None, c, [(u * l, v * l) for u, v in corps], ep, R=R @ FACE, paint=peint))
    o.forme(Prisme(f'{nom}_queue_h', None, c, [(0.52 * l, 0.03 * l), (1.0 * l, 0.36 * l), (0.86 * l, -0.02 * l), (0.52 * l, -0.05 * l)], ep * 0.8, R=R @ FACE, couleur=col * 0.82))
    o.forme(Prisme(f'{nom}_queue_b', None, c, [(0.52 * l, 0.05 * l), (0.86 * l, 0.02 * l), (1.0 * l, -0.36 * l), (0.52 * l, -0.03 * l)], ep * 0.8, R=R @ FACE, couleur=col * 0.82))
    o.forme(Prisme(f'{nom}_dos', None, c, [(-0.3 * l, 0.3 * l), (0.12 * l, 0.52 * l), (0.2 * l, 0.24 * l)], ep * 0.8, R=R @ FACE, couleur=col * 0.82))


def secher(o, a, b, n=5, l=0.11):
    """Des poissons qui sèchent, pendus par la queue à une corde entre `a` et `b`."""
    pts = corde(o, 'sechoir', a, b, 0.04, n=n + 1)
    for i, p in enumerate(pts[1:-1]):
        poisson(o, f'seche{i}', p - V(0, l * 0.95, 0), l, ('#7F9DB0', '#A9B7BD', '#C98F6B')[i % 3], ventre='#E6E3D6', R=Rz(np.pi / 2 + 0.07 * (-1) ** i))


def enseigne(o, x, y, couleur, l=0.24):
    """Un poisson de bois peint, pendu à une potence de fer, vu de la rue comme du quai (il est de biais)."""
    o.forme(Bo('potence', None, V(x, y + 0.24, 0.26), V(0.014, 0.014, 0.26), couleur=METAL))
    o.forme(Bo('jambe', None, V(x, y + 0.14, 0.1), V(0.01, 0.01, 0.14), R=Rx(-0.8), couleur=METAL))
    for i, z in enumerate((0.17, 0.41)):
        o.forme(Bo(f'chaine{i}', None, V(x, y + 0.16, z), V(0.005, 0.08, 0.005), couleur=METAL))
    poisson(o, 'enseigne', V(x, y, 0.29), l, couleur, R=np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float), ep=0.018)


def girouette(o, x, y, z, couleur):
    """Au faîte du toit, une tige et un poisson qui dit d'où vient le vent."""
    o.forme(Cy('girouette_tige', None, V(x, y - 0.1, z), V(x, y + 0.4, z), 0.013, couleur=METAL, cotes=6))
    o.forme(E('girouette_boule', None, V(x, y + 0.2, z), V(0.03, 0.03, 0.03), couleur='#D9B44A', maille=0.35))
    poisson(o, 'girouette', V(x, y + 0.46, z), 0.2, couleur)


def hublot(o, nom, c, r=0.17, cote=0, cadre='#D9B44A', vitre='#7FA9C6'):
    """Une fenêtre ronde de bateau, cerclée de laiton ; `cote` 0 : dans la façade, ±1 : dans un pignon."""
    n = V(0, 0, 1) if cote == 0 else V(cote, 0, 0)
    R = Rx(np.pi / 2) if cote == 0 else Rz(np.pi / 2)
    o.forme(Cy(f'{nom}_vitre', None, c - n * 0.01, c + n * 0.015, r, couleur=vitre, cotes=20))
    o.forme(T(f'{nom}_cercle', None, c + n * 0.012, r, 0.028, R=R, couleur=cadre, maille=0.6))
