# L'enclos des bêtes de Gisèle (lot MA), commun à ses deux états : alpage_enclos (la clôture debout, la barrière
# fermée) et alpage_enclos_couche (au matin d'après la tempête quand les bêtes n'ont pas été rentrées : une moitié
# de la clôture couchée dans l'herbe, des piquets penchés, la barrière arrachée de ses gonds). Un rectangle de
# piquets de bois et de deux lisses, une petite cabane-abri dans le coin du fond, un auge de bois, la barrière
# sur le devant (côté cour). Origine : le milieu de l'enclos, au sol de sa terrasse.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx, Ry, Rz
from fabrique.matieres import bois, hexton, pierre, planche
from fabrique.ouvrage import Objet
from objets._alpage import ENCLOS_L

LX, LZ = ENCLOS_L[0] / 2, ENCLOS_L[1] / 2
PAS = 1.15
PORTE = (-1.6, 1.4)          # la barrière : son milieu en x (sur le devant), sa largeur


def _tour():
    """Les piquets du tour, dans l'ordre (x, z), le devant (z = +LZ) coupé par la barrière."""
    pts = []
    def ligne(a, b):
        n = max(1, int(round(np.hypot(b[0] - a[0], b[1] - a[1]) / PAS)))
        for i in range(n):
            pts.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    g, d = PORTE[0] - PORTE[1] / 2, PORTE[0] + PORTE[1] / 2
    ligne((d, LZ), (LX, LZ)); ligne((LX, LZ), (LX, -LZ)); ligne((LX, -LZ), (-LX, -LZ)); ligne((-LX, -LZ), (-LX, LZ)); ligne((-LX, LZ), (g, LZ))
    pts.append((g, LZ))
    return pts


def enclos(nom, titre, couche):
    o = Objet(nom, titre, image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(fer='#3D4148', sombre='#2A231D', paille='#CDB36A', lauze=hexton('pierre', 1.3), lauze2=hexton('pierre', 0.8))
    B = bois(axe=(0, 1, 0))
    pts = _tour()
    g = np.random.default_rng(7)
    # côté abîmé : la moitié droite du devant et le côté droit (vers le vent d'ouest… et la pente)
    tombe = lambda x, z: couche and (x > PORTE[0] + 0.8 and z > -LZ * 0.4)
    poses = []
    for i, (x, z) in enumerate(pts):
        h = 1.0 + 0.04 * g.standard_normal()
        if tombe(x, z):
            # le piquet penché ou couché dans l'herbe (jamais à travers le sol : il pivote sur son pied)
            a = 0.35 + 0.9 * g.random()
            R = Rx(-a) if abs(z - LZ) < 0.01 else Rz(-a)
            haut = np.array([x, 0, z]) + R @ np.array([0, h, 0])
            haut[1] = max(haut[1], 0.08)
            o.forme(Cy(f'piquet{i}', None, V(x, 0.02, z), V(*haut), 0.05, cotes=6, paint=B))
            poses.append((x, z, haut, True))
        else:
            o.forme(Cy(f'piquet{i}', None, V(x, -0.15, z), V(x, h, z), 0.05, cotes=6, paint=B, proxy='meuble' if i % 6 == 0 else None))
            o.forme(Cy(f'pointe{i}', None, V(x, h, z), V(x, h + 0.06, z), 0.05, 0.015, cotes=6, paint=B))
            poses.append((x, z, np.array([x, h, z]), False))
    # les lisses : deux par travée, entre deux piquets voisins (la barrière à part)
    for i in range(len(poses) - 1):
        (x0, z0, h0, t0), (x1, z1, h1, t1) = poses[i], poses[i + 1]
        if abs(z0 - LZ) < 0.01 and abs(z1 - LZ) < 0.01 and x0 < PORTE[0] + PORTE[1] / 2 + 0.01 and x1 > PORTE[0] - PORTE[1] / 2 - 0.01 and x0 > x1:
            continue
        for k, y in enumerate((0.45, 0.85)):
            if t0 or t1:
                # tombée : la lisse est par terre, en travers, un peu décalée
                a = np.array([x0, 0.05 + 0.04 * k, z0]) + np.array([0.15 * g.standard_normal(), 0, 0.25 + 0.2 * k])
                b = np.array([x1, 0.05 + 0.04 * k, z1]) + np.array([0.15 * g.standard_normal(), 0, 0.15 + 0.3 * k])
            else:
                a, b = np.array([x0, y, z0]), np.array([x1, y, z1])
            m, d = (a + b) / 2, b - a
            ang = np.arctan2(-d[2], d[0])
            o.forme(Bo(f'lisse{i}_{k}', None, V(*m), V(np.linalg.norm(d) / 2 + 0.04, 0.035, 0.025), R=Ry(ang) @ Rz(np.arcsin(np.clip(d[1] / max(1e-6, np.linalg.norm(d)), -1, 1))),
                       paint=bois(axe=(1, 0, 0))))
    # la barrière : un cadre de planches en Z, sur ses deux gonds (côté gauche) ; arrachée, elle est couchée devant
    bx, bl = PORTE
    g0 = bx - bl / 2
    if couche:
        cadre = lambda p: np.array([g0 + 0.2, 0.05, LZ + 0.9]) + Ry(0.4) @ Rx(-np.pi / 2 + 0.06) @ (np.asarray(p) - np.array([0, 0, 0]))
    else:
        cadre = lambda p: np.array([g0, 0, LZ]) + np.asarray(p)
    for k, y in enumerate((0.3, 0.62, 0.94)):
        c = cadre([bl / 2, y, 0])
        Rb = Ry(0.4) @ Rx(-np.pi / 2 + 0.06) if couche else np.eye(3)
        o.forme(Bo(f'barriere{k}', None, V(*c), V(bl / 2 - 0.03, 0.05, 0.02), R=Rb, paint=planche(axe=(1, 0, 0))))
    for k, x in enumerate((0.06, bl - 0.06)):
        c = cadre([x, 0.6, 0])
        Rb = Ry(0.4) @ Rx(-np.pi / 2 + 0.06) if couche else np.eye(3)
        o.forme(Bo(f'montant{k}', None, V(*c), V(0.04, 0.45, 0.025), R=Rb, paint=planche(axe=(0, 1, 0))))
    # ── La cabane-abri du coin du fond, à gauche : trois murs de planches, un toit d'une pente ─────────────────
    ax, az = -LX + 1.1, -LZ + 0.8
    o.forme(Bo('abri_fond', None, V(ax, 0.75, az - 0.7), V(1.0, 0.75, 0.04), paint=planche(axe=(1, 0, 0)), proxy='meuble'))
    for s in (-1, 1):
        o.forme(Bo(f'abri_cote{s}', None, V(ax + s * 0.98, 0.65, az - 0.1), V(0.04, 0.65, 0.6), paint=planche(axe=(0, 0, 1))))
    o.forme(Bo('abri_toit', None, V(ax, 1.48, az - 0.05), V(1.15, 0.05, 0.85), R=Rx(0.22), paint=lambda P: np.where((((P[:, 0] / 0.28) % 1) < 0.08)[:, None], K['lauze2'], K['lauze'])))
    for k in range(5):
        o.forme(E(f'paille{k}', None, V(ax - 0.6 + k * 0.3, 0.08, az - 0.35), V(0.2, 0.08, 0.18), couleur=K['paille'], maille=0.3))
    # ── L'auge de bois, contre le côté droit ─────────────────────────────────────────────────────────────────
    gx, gz = LX - 0.6, -0.6
    o.forme(Bo('auge', None, V(gx, 0.22, gz), V(0.2, 0.14, 0.7), paint=bois(axe=(0, 0, 1)), proxy='meuble'))
    o.forme(Bo('auge_creux', None, V(gx, 0.34, gz), V(0.14, 0.02, 0.64), couleur=K['sombre']))
    for s in (-1, 1):
        o.forme(Bo(f'auge_pied{s}', None, V(gx, 0.05, gz + s * 0.55), V(0.24, 0.05, 0.05), paint=bois(axe=(1, 0, 0))))
    return o
