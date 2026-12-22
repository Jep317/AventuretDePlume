# Le maillot de foot : une maille lisse, les côtés et le bas plus foncés, un col blanc en V, le numéro 10 devant et dans le dos.
import numpy as np

from fabrique.base import C, T, V, hexa, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import TEINTES, anneau, coque, ligne, nuance, tombe

COULEURS = ['bleu', 'rouge', 'vert', 'jaune', 'blanc']


def dix(x, y):
    """Le nombre 10 dans un cadre de hauteur 1 centré en (0, 0) : un drapeau, un fût, un rond allongé."""
    un = (np.abs(x + 0.36) < 0.095) & (np.abs(y) < 0.5)
    d = (y - 0.5) - 0.75 * (x + 0.36)                               # le petit trait du 1
    un |= (x < -0.3) & (x > -0.62) & (d < 0) & (d > -0.22)
    e = ((np.abs(x - 0.22) / 0.33) ** 2.4 + (np.abs(y) / 0.5) ** 2.4)
    i = ((np.abs(x - 0.22) / 0.145) ** 2.4 + (np.abs(y) / 0.31) ** 2.4)
    return un | ((e < 1) & (i > 1))


def decrire(p, c):
    a = Piece('jersey', p, 'corps', 'Maillot de foot', image=1024, tris=5200, voxel=0.004)
    cou, bas = p.info['ancres']['cou'], p.info['ancres']['tronc']['bas']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    e = 0.011
    fond, cote, bande = nuance(c, 0), nuance(c, -0.18), nuance(c, -0.12)
    if c == TEINTES['blanc']:
        fond, cote, bande = nuance('#F6F6F4', 0), nuance('#D5D8E2', 0), nuance('#E0E2EA', 0)
    encre = hexa('#3D3F8F') if c in (TEINTES['blanc'], TEINTES['jaune']) else nuance('#FFFFFF', 0)
    H, milieu = 0.115, 0.345

    def maille(P):
        t = np.abs(np.arctan2(P[:, 0], P[:, 2]))
        col = np.tile(fond, (len(P), 1))
        col[np.abs(t - np.pi / 2) < 0.38] = cote
        col[np.abs(np.abs(t - np.pi / 2) - 0.4) < 0.02] = (0.98, 0.98, 0.97)      # un liseré
        col[P[:, 1] < bas + 0.028] = bande
        col = trame_sur(col, P, pas=0.005, force=0.05)
        x = np.where(P[:, 2] > 0, P[:, 0], -P[:, 0])
        col[(np.abs(P[:, 0]) < 0.12) & dix(x / H, (P[:, 1] - milieu) / H)] = encre
        return col
    m, rx, rz = coque(a, p, e, bas, maille, c)
    anneau(a, 'ourlet', 'hips', m + V(0, 0.004, 0), rx + 0.7 * e, rz + 0.7 * e, 0.8 * e, couleur=bande)
    blanc = '#FBF8F0' if c != TEINTES['blanc'] else '#3D3F8F'
    a.forme(T('col', 'chest', o + V(0, 0.05 * ep, 0), r - 0.05 * ep, 0.5 * ep, couleur=blanc))
    S = tombe(p, e + 0.001, bas, o[1])
    for s in (1, -1):                                              # le V du col
        ligne(a, f'v{s}', [S(s * 0.5 * (1 - k), o[1] - 0.1 * ep - 0.08 * k) for k in np.linspace(0, 1, 6)], 0.0095, os_='chest', couleur=blanc, epouse=True)
    return a
