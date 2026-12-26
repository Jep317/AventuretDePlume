# La roche naturelle, côté atelier (26/12, entrée des grottes ; README § 9, « La roche sans facettes »).
#
# Jérémie (26/12) : « surface de grotte bizarre, cailloux avec face visible ». Une roche ne se fait plus en boules à
# facettes empilées : c'est UNE peau continue, lisse à la lumière, dont le relief vient de trois choses qu'on lit de
# loin : de grosses masses séparées par des creux nets, des bancs de strates, un grain large. La peinture lit le MÊME
# relief (creux plus sombres, dessous des bancs à l'ombre, mousse sur le dessus) : forme et couleur tombent ensemble.
#
#   relief(P)                 -> de combien la roche sort (m) en chaque point de l'espace
#   poser(B, N, doux)         -> une surface de base (points B, normales N) devenue roche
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


def relief(P, graine=0.0, taille=1.0):
    """De combien la roche sort de sa surface de base (m). `taille` : plus petit pour un bloc isolé."""
    P = np.asarray(P, float) / taille
    a, b = _masses(P, graine)
    f = _banc(P, graine)
    # un banc : il sort d'un coup en bas (un dessous à l'ombre), puis recule doucement en montant
    banc = _doux(f / 0.14) * (1 - 0.85 * _doux((f - 0.14) / 0.86))
    grain = bruit(P, 0.28, graine + 7.7) - 0.5
    # une masse : un bloc au dessus presque plat, des bords qui tombent net dans le creux (une roche fendue, pas une dune)
    bloc = _doux(a / 0.3) * (0.75 + 0.25 * a)
    return taille * (0.55 * bloc + 0.2 * np.minimum(b / 0.45, 1) + 0.15 * banc + 0.05 * grain - 0.4)


def poser(B, N, doux=1.0, graine=0.0, taille=1.0):
    """Les points B d'une surface de base, poussés le long de leurs normales N jusqu'à la roche.
    `doux` (0 à 1, par point) : où le relief s'efface (le bord d'une ouverture, qui doit rester franc)."""
    s = np.zeros(len(B))
    for _ in range(8):          # le relief se lit là où le point ARRIVE (la peinture le relira au même endroit)
        s = 0.5 * s + 0.5 * relief(B + N * s[:, None], graine, taille) * doux
    return B + N * s[:, None]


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
