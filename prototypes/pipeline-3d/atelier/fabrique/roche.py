# La roche naturelle, côté atelier (26/12, entrée des grottes ; README § 9, « La roche sans facettes »).
#
# Jérémie (26/12) : « surface de grotte bizarre, cailloux avec face visible ». Une roche ne se fait plus en boules à
# facettes empilées : c'est UNE peau continue, lisse à la lumière, dont le relief vient de trois choses qu'on lit de
# loin : de grosses masses séparées par des creux nets, des bancs de strates, un grain large. La peinture lit le MÊME
# relief (creux plus sombres, dessous des bancs à l'ombre, mousse sur le dessus) : forme et couleur tombent ensemble.
#
#   relief(P)                 -> de combien la roche sort (m) en chaque point de l'espace
#   poser(B, N, doux)         -> une surface de base (points B, normales N) devenue roche
#   affleurement(l, h, L, H…) -> une façade autour d'une ouverture en arc, qui passe par-dessus et replonge dans la pente
#   chapeau(P, H…)            -> où cette façade porte l'herbe de la colline (passé sa crête)
#   rocher(c, r)              -> un bloc entier, posé (points, faces), à donner à o.coque(...)
#   peinture(mousse, haut)    -> la peinture qui va avec (palette commune : pierre, herbe)
import numpy as np

from .base import bruit, sphere_mesh
from .matieres import _doux, ton

BANC = 0.6            # épaisseur d'un banc de strate (m)


def _masses(P, graine):
    """Les grosses masses (0 dans un creux, 1 au plus bombé) et les moyennes."""
    a = np.abs(2 * bruit(P, 1.7, graine) - 1)
    b = np.abs(2 * bruit(P, 0.75, graine + 3.1) - 1)
    return a, b


def _banc(P, graine):
    """Où l'on est dans son banc de strate (0 en bas, 1 en haut) ; les bancs ondulent un peu."""
    return (P[:, 1] / BANC + 1.3 * bruit(P, 2.6, graine + 11.0)) % 1.0


def relief(P, graine=0.0, taille=1.0, marche=0.14):
    """De combien la roche sort de sa surface de base (m). `taille` : plus petit pour un bloc isolé ; `marche` : la part d'un banc
    où il sort (plus grand : des bancs plus doux, quand le maillage est trop large pour une marche nette)."""
    P = np.asarray(P, float) / taille
    a, b = _masses(P, graine)
    f = _banc(P, graine)
    # un banc : il sort d'un coup en bas (un dessous à l'ombre), puis recule doucement en montant
    banc = _doux(f / marche) * (1 - 0.85 * _doux((f - marche) / (1 - marche)))
    grain = bruit(P, 0.28, graine + 7.7) - 0.5
    # une masse : un bloc au dessus presque plat, des bords qui tombent net dans le creux (une roche fendue, pas une dune)
    bloc = _doux(a / 0.3) * (0.75 + 0.25 * a)
    return taille * (0.55 * bloc + 0.2 * np.minimum(b / 0.45, 1) + 0.15 * banc + 0.05 * grain - 0.4)


def poser(B, N, doux=1.0, graine=0.0, taille=1.0, marche=0.14):
    """Les points B d'une surface de base, poussés le long de leurs normales N jusqu'à la roche.
    `doux` (0 à 1, par point) : où le relief s'efface (le bord d'une ouverture, qui doit rester franc)."""
    s = np.zeros(len(B))
    for _ in range(8):          # le relief se lit là où le point ARRIVE (la peinture le relira au même endroit)
        s = 0.5 * s + 0.5 * relief(B + N * s[:, None], graine, taille, marche) * doux
    return B + N * s[:, None]


def ovale(a, rx, ry, n):
    """Le rayon d'un ovale carré (demi-largeur rx, hauteur ry) à l'angle a : la forme d'une ouverture en arc."""
    return (np.abs(np.cos(a) / rx) ** n + np.abs(np.sin(a) / ry) ** n) ** (-1 / n)


def affleurement(l, h, L, H, fond, retombe=0.9, z0=0.0, creux=1.0, graine=0.0, taille=1.0, marche=0.14, na=104, nt=40):
    """Une façade de roche en éventail autour d'une ouverture (demi-largeur l, hauteur h, dans le plan z0) : du bord de l'arche
    (t = 0) elle monte jusqu'à L et H, passe par-dessus et replonge derrière (t = 1), à `fond` mètres ; `creux` : de combien le
    bord de l'arche rentre. Rend (points, faces). Le terrain de la page doit monter à sa hauteur juste derrière. (Sorti de
    grottes_bouche à la deuxième grotte ; la même, côté pages : src/roche.ts.)"""
    A = np.linspace(-0.3, np.pi + 0.3, na)                        # sous le sol des deux côtés : le pied ne flotte jamais
    T = np.linspace(0, 1, nt) ** 1.25                             # plus serré près de l'arche

    def base(a, t):
        r0 = ovale(a, l, h, 2.8)
        r1 = ovale(a, L, H, 2.3) * (1 + 0.16 * np.sin(3 * a + 1.0 + graine) + 0.09 * np.sin(5 * a + 2.0 + graine) + 0.05 * np.sin(9 * a))
        q = t * np.pi / 2
        r = r0 + (r1 - r0) * np.sin(q) ** 0.9
        return np.stack([-np.cos(a) * r, np.sin(a) * (r - retombe * t ** 4), z0 - fond * (1 - np.cos(q)) ** 1.6], axis=-1)

    aa, tt = np.meshgrid(A, T, indexing='ij')
    B = base(aa, tt)
    e = 1e-3
    N = np.cross(base(aa + e, tt) - base(aa - e, tt), base(aa, tt + e) - base(aa, np.maximum(tt - e, 0)))
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    N *= np.sign(N[na // 2, nt // 3, 2])                          # vers le dehors
    P = poser(B.reshape(-1, 3), N.reshape(-1, 3), doux=((0.25 + 0.75 * np.clip(tt / 0.22, 0, 1)) * (1 - 0.7 * np.clip((tt - 0.5) / 0.25, 0, 1))).reshape(-1), graine=graine, taille=taille, marche=marche).reshape(na, nt, 3)
    # le tableau de l'arche : du bord, la roche rentre vers la gorge en s'évasant un peu (on ne voit jamais son épaisseur)
    S = np.linspace(1, 0, 6)[:-1]
    J = np.stack([np.concatenate([P[:, 0, :2] * (1 + 0.12 * s), P[:, 0, 2:3] - creux * s], axis=1) for s in S], axis=1)
    P = np.concatenate([J, P], axis=1).reshape(-1, 3)
    m = nt + len(S)
    i, j = np.meshgrid(np.arange(na - 1), np.arange(m - 1), indexing='ij')
    q = (i * m + j).reshape(-1)
    F = np.concatenate([np.stack([q, q + m, q + m + 1], axis=1), np.stack([q, q + m + 1, q + 1], axis=1)])
    c = P[F].mean(axis=1)
    nf = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if (nf[:, 2] * (c[:, 2] > -0.5)).sum() < 0:
        F = F[:, ::-1]
    return P, F


def chapeau(Q, L, H, z=-0.55, graine=9.0):
    """Le dessus d'un affleurement : passé la crête de la façade (`z`), la roche est couverte de l'herbe de la colline (la même
    teinte que le terrain de la page), d'un seul tenant ; le bord de l'herbe retombe un peu sur la crête, en festons.
    Rend (combien d'herbe, sa couleur)."""
    a = np.arctan2(np.maximum(Q[:, 1], 0), -Q[:, 0])
    haut = ovale(a, L, H, 2.3) * np.sin(a)                       # la hauteur du dessus, à cet endroit de l'éventail
    feston = 0.45 * (bruit(Q * np.array([1.0, 0.0, 0.0]), 0.5, 4.0) - 0.5)
    m = np.clip((z + feston - Q[:, 2]) / 0.12, 0, 1) * np.clip((Q[:, 1] - 0.6 * haut) / 0.25, 0, 1)
    return m, ton('herbe', 1.2 + 0.45 * bruit(Q, 1.4, graine))


def rocher(c, r, graine=0.0, tours=22, rangs=12):
    """Un bloc posé au sol : centre c, demi-axes r (x, y, z). Rend (points, faces)."""
    c, r = np.asarray(c, float), np.asarray(r, float)
    v, f = sphere_mesh(tours, rangs)
    v = v / np.linalg.norm(v, axis=1, keepdims=True)
    B = c + v * r
    N = v / r
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    P = poser(B, N, graine=graine, taille=float(np.mean(r)) * 0.9)
    P[:, 1] = np.maximum(P[:, 1], c[1] - r[1] * 0.75)          # le dessous est à plat, dans le sol
    return P, f


def peinture(mousse=0.0, haut=None, graine=0.0, taille=1.0):
    """La peinture de la roche : pierre de la palette, plus sombre dans les creux et sous les bancs, plus claire en
    haut ; `mousse` (0 à 1) au-dessus de `haut` (m, ou fonction de x, z), comme `pierre` de matieres.py."""
    def f(P):
        P = np.asarray(P, float)
        Q = P / taille
        a, b = _masses(Q, graine)
        fb = _banc(Q, graine)
        k = 0.55 + 1.0 * _doux(a / 0.3) + 0.35 * _doux(b / 0.4) + 0.45 * bruit(Q, 0.9, graine + 5.0)
        k -= 0.5 * (1 - _doux(fb / 0.16))                       # le dessous du banc
        col = ton('pierre', np.clip(k, 0.2, 2.5))
        if mousse > 0 and haut is not None:
            h = haut(P[:, 0], P[:, 2]) if callable(haut) else haut
            m = _doux((P[:, 1] - h) / 0.35) * _doux((bruit(P, 0.55, graine + 2.0) - (1 - mousse)) / 0.2)
            col = col * (1 - m[:, None]) + ton('herbe', 0.9 + 0.5 * bruit(P, 0.8, graine + 9.0)) * m[:, None]
        return col
    return f
