# Les matières du décor, côté atelier (charte du 21/12, README § 9). Même palette que les pages : scene/palette.json.
#
#   ton('pierre', 1.5)            -> une couleur (mélange doux entre deux tons de la rampe)
#   pierre(), bois(axe), planche(axe), ecorce_bouleau(), feuillage(), herbe(), terre()
#                                 -> des peintures (P -> couleurs) à donner en `paint=` à une forme
#
# Règle de la charte : le détail d'un décor vient de la FORME (plus de pièces, des bords cassés), pas d'un grain
# serré. Ces peintures ne font que de grandes taches douces (quelques dizaines de cm) et des veines larges ; le
# contraste entre voisins ne dépasse pas un ton de la rampe. Le grain fin (poil, tissu) reste aux personnages.
import json
import os

import numpy as np

from .base import bruit, hexa, unit

_ICI = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(_ICI, '..', '..', 'scene', 'palette.json'), encoding='utf-8') as f:
    PALETTE = json.load(f)
RAMPES = {k: np.array([hexa(h) for h in v]) for k, v in PALETTE.items() if isinstance(v, list)}
BRUME = hexa(PALETTE['brume'])


def ton(famille, k):
    """Un ton de la rampe (0 ombre … 3 clair) ; k fractionnaire (ou tableau de k) : un mélange."""
    r = RAMPES[famille]
    t = np.clip(np.asarray(k, float), 0, len(r) - 1)
    i = np.minimum(np.floor(t).astype(int), len(r) - 2)
    u = (t - i)[..., None]
    return r[i] * (1 - u) + r[i + 1] * u


def hexton(famille, k):
    """Le même ton, écrit '#rrggbb' (pour o.couleurs(...) et couleur=)."""
    c = np.clip(np.round(ton(famille, k) * 255), 0, 255).astype(int)
    return '#%02X%02X%02X' % tuple(c)


def _doux(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def nappe(famille, a=1.0, z=2.0, taille=0.35, graine=0.0):
    """Une matière unie qui glisse doucement entre les tons a et z, en taches de `taille` mètres."""
    def f(P):
        b = bruit(P, taille, graine) * 0.7 + bruit(P, taille * 0.45, graine + 5.3) * 0.3
        return ton(famille, a + (z - a) * _doux(b))
    return f


def k_nappe(P, a=2.0, z=2.7, taille=1.6, graine=0.0):
    """Le ton (k, fractionnaire) d'une nappe en chaque point : pour un sol POSÉ (pavés, dalles, planches) dont le
    dessin (pièces, joints) reste à l'objet. Usage : k = k_nappe(P) ; une pièce sur trois k - 0,25 ; les joints
    k - 0,8 (un ton au plus entre voisins) ; puis ton(famille, k). Charte, README § 9 (lot V, 21/12)."""
    # une seule octave (grandes taches) et des pas de 1/8 de ton, invisibles à l'œil : l'image reste légère
    return np.round((a + (z - a) * _doux(bruit(P, taille, graine))) * 8) / 8


def pierre(taille=0.3, mousse=0.0, haut=None, graine=0.0):
    """La pierre de l'île (bouche des grottes, piles, murets, rochers) : taches douces entre les tons 1 et 2, le
    dessous un ton plus sombre ; `mousse` (0 à 1) : de la mousse (herbe, ton 1) sur les faces du haut au-dessus de
    `haut` (m, en y ; ou une fonction de x, z)."""
    base = nappe('pierre', 0.9, 2.1, taille, graine)

    def f(P):
        col = base(P)
        if mousse > 0 and haut is not None:
            h = haut(P[:, 0], P[:, 2]) if callable(haut) else haut
            m = _doux((P[:, 1] - h) / 0.15) * _doux((bruit(P, taille * 0.8, graine + 2) - (1 - mousse)) / 0.15)
            col = col * (1 - m[:, None]) + ton('herbe', 0.8) * m[:, None]
        return col
    return f


def _veines(famille, axe, a, z, pas):
    axe = unit(np.asarray(axe, float))

    def f(P):
        P = np.asarray(P, float)
        b = unit(np.cross(axe, [0.0, 0.0, 1.0]) if abs(axe[2]) < 0.9 else np.cross(axe, [1.0, 0.0, 0.0]))
        c = np.cross(axe, b)
        # des veines larges le long de l'axe : bruit étiré (pas long, pas court en travers)
        v = bruit(np.stack([(P @ b) / pas, (P @ axe) / (pas * 8), (P @ c) / pas], axis=1), 1.0)
        return ton(famille, a + (z - a) * _doux(v))
    return f


def bois(axe=(0, 1, 0), pas=0.05):
    """Le vieux bois (troncs coupés, poutres, piquets) : veines larges le long de `axe`."""
    return _veines('bois', axe, 0.8, 2.2, pas)


def planche(axe=(1, 0, 0), pas=0.04):
    """Le bois travaillé et plus clair (planches, caisses, panneaux) : veines larges le long de `axe`."""
    return _veines('planche', axe, 0.8, 2.2, pas)


def ecorce_bouleau(taille=0.06):
    """L'écorce du bouleau : blanc cassé, quelques marques sombres en travers (larges, peu nombreuses)."""
    def f(P):
        col = ton('bouleau', 1.0 + bruit(P, 0.25) * 1.6)
        m = _doux((bruit(P * np.array([1.0, 5.0, 1.0]), taille * 3, 1.7) - 0.72) / 0.05)
        return col * (1 - m[:, None]) + ton('bouleau', 0.0) * m[:, None]
    return f


def feuillage(famille='feuillage', taille=0.25):
    """Un feuillage (feuillus, buissons ; famille 'sapin' pour les conifères) : plus clair en haut, taches douces."""
    def f(P):
        haut = _doux((P[:, 1] - P[:, 1].min()) / max(1e-6, float(np.ptp(P[:, 1]))))
        return ton(famille, 0.6 + 1.6 * haut * 0.7 + 0.5 * bruit(P, taille))
    return f


def herbe(taille=0.5):
    return nappe('herbe', 1.0, 2.0, taille)


def terre(taille=0.4):
    return nappe('terre', 1.0, 2.0, taille)


def lointain(col, d, pres=40.0, loin=160.0):
    """La perspective aérienne (même règle que src/matieres.ts) : col vers la brume selon la distance d."""
    t = _doux((np.asarray(d, float) - pres) / (loin - pres)) * 0.35
    return np.asarray(col) * (1 - t) + BRUME * t
