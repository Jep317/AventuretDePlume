# Le toit à deux pans des maisons (23/12) : deux pans épais posés sur un pignon, le triangle du mur sous le faîtage.
# Avant, un toit était une boîte tournée d'un huitième de tour : de face, rien à dire ; de côté, son bout faisait un
# grand losange qui couvrait le mur. Commun à toutes les maisons : _village.facade, _quai.maison, _quai.cabane, la
# boulangerie, l'aile du théâtre. Les pans passent exactement où passait la boîte : ce qui est posé dessus n'a pas bougé.
import numpy as np

from fabrique.base import Prisme

EP = 0.09                             # l'épaisseur d'un toit de maison


def toit_deux_pans(o, n, c, lx, lz, d, R=None, tuile=None, dessous=None, pignon=None, deborde=0.08, ep=EP, trou=None):
    """`c` : le milieu de la maison, en haut des murs ; faîtage le long de l'axe x de `R`, à `d` au-dessus de `c` ; les
    bords du toit à `d` du milieu, à la hauteur de `c`. `lx`, `lz` : les demi-côtés des murs ; `deborde` : ce dont le toit
    dépasse les pignons. `tuile` : la peinture des pans, `dessous` : la couleur des chants et du dessous ; `pignon` : la
    peinture du mur (None : pas de pignon, le toit continue celui d'à côté). Formes `toit<n>_0`, `toit<n>_1`, `pignon<n>`.
    `trou` : (x0, x1, z0, z1), une ouverture dans le pan de devant (côté +z), de z0 (en haut) à z1 (en bas) du faîtage :
    une lucarne dont on voit le DEDANS (sinon le pan la traverse, et l'on voit des tuiles par la fenêtre)."""
    R = np.eye(3) if R is None else np.asarray(R, float)
    c, v, b = np.asarray(c, float), ep * np.sqrt(2), ep / np.sqrt(2)

    def peau(P):
        Q = (P - c) @ R
        col = tuile(P)
        col[(np.abs(Q[:, 0]) > lx + deborde - 1e-3) | (Q[:, 1] + np.abs(Q[:, 2]) < d - 2e-3)] = dessous
        return col
    for i, s in enumerate((1, -1)):
        if trou is not None and s == 1:
            continue
        o.forme(Prisme(f'toit{n}_{i}', None, c, [(0, d), (s * d, 0), (s * (d - b), -b), (0, d - v)], lx + deborde, R=R, paint=peau))
    if trou is not None:
        # Le pan de devant en quatre morceaux autour du trou : à gauche, à droite, au-dessus, au-dessous.
        x0, x1, z0, z1 = trou
        r = 0.004                                       # ils se recouvrent d'un rien : pas de trait aux raccords
        L = lx + deborde
        entier = [(0, d), (d, 0), (d - b, -b), (0, d - v)]
        dessus = [(0, d), (z0, d - z0), (z0, d - v - z0), (0, d - v)]
        dessous_ = [(z1, d - z1), (d, 0), (d - b, -b), (z1, d - v - z1)]
        for k, (xa, xb, profil) in enumerate(((-L, x0, entier), (x1, L, entier), (x0 - r, x1 + r, dessus), (x0 - r, x1 + r, dessous_))):
            o.forme(Prisme(f'toit{n}_0{"gdhb"[k]}', None, c + R @ np.array([(xa + xb) / 2, 0, 0]), profil, (xb - xa) / 2, R=R, paint=peau))
    if pignon is not None:
        # Il monte d'un rien dans l'épaisseur des pans : pas de jour entre le mur et le toit.
        k = d - v + 0.01
        plein = [(-lz, 0), (lz, 0), (lz, k - lz), (0, k), (-lz, k - lz)]
        if trou is None:
            o.forme(Prisme(f'pignon{n}', None, c, plein, lx, R=R, paint=pignon))
        else:
            # Le comble est un bloc plein : il s'arrête derrière le trou, sinon il remplit la lucarne.
            x0, x1, z0, _ = trou
            creuse = [(-lz, 0), (z0, 0), (z0, k - z0), (0, k), (-lz, k - lz)]
            for j, (xa, xb, profil) in enumerate(((-lx, x0, plein), (x1, lx, plein), (x0, x1, creuse))):
                o.forme(Prisme(f'pignon{n}{"gdm"[j]}', None, c + R @ np.array([(xa + xb) / 2, 0, 0]), profil, (xb - xa) / 2, R=R, paint=pignon))
