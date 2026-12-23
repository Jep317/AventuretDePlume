# Le toit à deux pans des maisons (23/12) : deux pans épais posés sur un pignon, le triangle du mur sous le faîtage.
# Avant, un toit était une boîte tournée d'un huitième de tour : de face, rien à dire ; de côté, son bout faisait un
# grand losange qui couvrait le mur. Commun à toutes les maisons : _village.facade, _quai.maison, _quai.cabane, la
# boulangerie, l'aile du théâtre. Les pans passent exactement où passait la boîte : ce qui est posé dessus n'a pas bougé.
import numpy as np

from fabrique.base import Prisme

EP = 0.09                             # l'épaisseur d'un toit de maison


def toit_deux_pans(o, n, c, lx, lz, d, R=None, tuile=None, dessous=None, pignon=None, deborde=0.08, ep=EP):
    """`c` : le milieu de la maison, en haut des murs ; faîtage le long de l'axe x de `R`, à `d` au-dessus de `c` ; les
    bords du toit à `d` du milieu, à la hauteur de `c`. `lx`, `lz` : les demi-côtés des murs ; `deborde` : ce dont le toit
    dépasse les pignons. `tuile` : la peinture des pans, `dessous` : la couleur des chants et du dessous ; `pignon` : la
    peinture du mur (None : pas de pignon, le toit continue celui d'à côté). Formes `toit<n>_0`, `toit<n>_1`, `pignon<n>`."""
    R = np.eye(3) if R is None else np.asarray(R, float)
    c, v, b = np.asarray(c, float), ep * np.sqrt(2), ep / np.sqrt(2)

    def peau(P):
        Q = (P - c) @ R
        col = tuile(P)
        col[(np.abs(Q[:, 0]) > lx + deborde - 1e-3) | (Q[:, 1] + np.abs(Q[:, 2]) < d - 2e-3)] = dessous
        return col
    for i, s in enumerate((1, -1)):
        o.forme(Prisme(f'toit{n}_{i}', None, c, [(0, d), (s * d, 0), (s * (d - b), -b), (0, d - v)], lx + deborde, R=R, paint=peau))
    if pignon is not None:
        # Il monte d'un rien dans l'épaisseur des pans : pas de jour entre le mur et le toit.
        k = d - v + 0.01
        o.forme(Prisme(f'pignon{n}', None, c, [(-lz, 0), (lz, 0), (lz, k - lz), (0, k), (-lz, k - lz)], lx, R=R, paint=pignon))
