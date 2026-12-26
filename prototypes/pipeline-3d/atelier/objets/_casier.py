# Un meuble à cases CREUSES (le casier de tri, les casiers du mur de la poste) : des planches une à une, avec leur
# profondeur, au lieu d'une boîte pleine où les trous sont peints en noir. Vu de près, un bord FABRIQUÉ reste net à
# toute distance et ne coûte aucun point d'image ; un bord peint se brouille (lot « de près », 26/12).
import numpy as np

from fabrique.base import Bo, V


def cases(o, nom, centre, demi, cols, rangs, bord, bas, haut, K, paroi=0.0, fond=0.012, retrait=0.002, etiquette=None):
    """Les planches d'un meuble de `cols` × `rangs` cases ouvertes vers +z, dans la boîte `centre` ± `demi`.
    `bord` : la demi-épaisseur d'un montant ; `bas`, `haut` : ce que la tablette prend en bas et en haut de chaque case ;
    `paroi` : ce que la caisse ajoute autour. K : `bois` (dehors), `tranche` (le bord vu de face), `clair` et `creux`
    (le dedans, de l'ouverture au fond), `etiquette`. `etiquette` = (largeur, hauteur, dépassement) : la plaquette
    vierge sous chaque case. Les montants sont en retrait des tablettes : deux planches ne se disputent pas la même face."""
    (cx, cy, cz), (lx, ly, lz) = centre, demi
    x0, y0, avant = cx - lx + paroi, cy - ly, cz + lz
    cl, ch = 2 * (lx - paroi) / cols, (2 * ly - paroi) / rangs

    def peinture(P):
        col = np.tile(K['bois'], (len(P), 1))
        dedans = (np.abs(P[:, 0] - cx) < lx - 0.001) & (P[:, 1] > y0 + 0.003) & (P[:, 1] < y0 + rangs * ch + paroi - 0.003) & (P[:, 2] > cz - lz + 0.001)
        # vers le fond, le bois s'assombrit par quatre pas francs : la profondeur se lit même sans ombre portée
        t = np.clip((avant - P[:, 2]) / (2 * lz - fond), 0, 1)
        t = np.floor(t * 4 + 0.5)[:, None] / 4
        col[dedans] = (K['clair'] * (1 - t) + K['creux'] * t)[dedans]
        col[P[:, 2] > avant - retrait - 0.0005] = K['tranche']
        return col

    o.forme(Bo(f'{nom}_fond', None, V(cx, cy, cz - lz + fond / 2), V(lx, ly, fond / 2), paint=peinture))
    for c in range(cols + 1):
        g = cx - lx if c == 0 else x0 + c * cl - bord
        d = cx + lx if c == cols else x0 + c * cl + bord
        o.forme(Bo(f'{nom}_montant{c}', None, V((g + d) / 2, cy, cz + fond / 2 - retrait / 2), V((d - g) / 2, ly, lz - fond / 2 - retrait / 2), paint=peinture))
    # Une tablette va d'un montant à l'autre : elle s'arrête dans leur épaisseur.
    for r in range(rangs + 1):
        a = y0 if r == 0 else y0 + r * ch - haut
        b = cy + ly if r == rangs else y0 + r * ch + bas
        o.forme(Bo(f'{nom}_tablette{r}', None, V(cx, (a + b) / 2, cz + fond / 2), V(lx - 0.002, (b - a) / 2 - (0.001 if r in (0, rangs) else 0), lz - fond / 2), paint=peinture))
    if etiquette:
        l, h, e = etiquette
        for r in range(rangs):
            for c in range(cols):
                o.forme(Bo(f'{nom}_etiquette{r}_{c}', None, V(x0 + (c + 0.5) * cl, y0 + r * ch + bas / 2, avant), V(l / 2, h / 2, e), couleur=K['etiquette']))
