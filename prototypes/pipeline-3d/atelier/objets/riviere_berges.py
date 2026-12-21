# Décor de la rive ouest (lot PC du pont) : les deux berges de la rivière et son lit. La rivière coule de -z
# (l'amont : la hutte et le barrage, au fond du plan large) vers +z (l'aval : les saules) ; le pont du moulin
# la traverse le long de x, en z = 0. Rive ouest (x < 0 : moulin, chemin de la place, gare) et rive est
# (x > 0 : halte du petit train, forêt). Origine au milieu de la rivière, au niveau des berges (y = 0).
# L'eau elle-même est faite par la page (elle coule) : son niveau est EAU. Aucune forme surveillée.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet

EAU = -1.6                         # niveau de l'eau (m, sous les berges)
BORD = 5.4                          # haut des berges : |x| = BORD en y = 0 ; elles descendent à 45° jusqu'au lit
FOND = -2.3                        # le lit
Z0, Z1 = -30.0, 16.0                # d'amont en aval
VOIE_Z = 0.0                        # la voie du petit train (axe du pont)


def chemin_z(x):
    """Le chemin des piétons, rive ouest : il vient de la place (devant, à gauche) et rejoint la tête du pont."""
    u = np.clip((-x - BORD) / 9.0, 0, None)
    return 1.15 + 3.2 * u ** 1.6


def decrire():
    o = Objet('riviere_berges', 'Les berges de la rivière', image=2048, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(herbe='#7FAF52', herbe2='#6C9E45', fleur='#F2E9A0', terre='#8E6E4A', galet='#A79C8A', galet2='#8A8174',
                   sable='#8F8466', fond='#5F6E5E', chemin='#C9AE7F', chemin2='#B59A6D')

    def sol(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]
        col = np.tile(K['herbe'], (len(P), 1))
        tache = (np.sin(x * 1.3 + np.sin(z * 0.7) * 2) * np.sin(z * 1.1 - x * 0.4)) > 0.35
        col[tache] = K['herbe2']
        fl = (np.sin(x * 23.0) * np.sin(z * 19.0) > 0.93)
        col[fl] = K['fleur']
        # le chemin des piétons (rive ouest), terre battue claire
        dch = np.abs(z - chemin_z(x))
        ch = (x < -BORD + 0.2) & (dch < 0.55 + 0.1 * np.sin(x * 2.1))
        col[ch] = K['chemin']
        col[ch & (np.sin(x * 9 + z * 7) > 0.8)] = K['chemin2']
        # la terre nue près de l'eau
        col[(np.abs(x) < BORD + 0.25) & ~ch] = K['terre']
        # les pentes : terre en haut, galets en bas, sable sous l'eau
        bruit = 0.18 * np.sin(z * 1.7 + x) + 0.1 * np.sin(z * 5.3)
        pente = (y < -0.25 + bruit) & (y < -0.03)
        col[pente] = K['terre']
        col[pente & (np.sin(z * 13 + y * 9) > 0.7)] = K['terre'] * 0.86
        gal = pente & (y < EAU + 0.35 + bruit * 0.5)
        cell = (np.floor(P[:, 2] / 0.16) + np.floor(y / 0.12) * 3) % 3
        col[gal] = np.where((cell[gal] == 0)[:, None], K['galet2'], K['galet'])
        col[y < EAU - 0.08] = K['sable']
        col[y < FOND + 0.12] = K['fond']
        return col

    for s, nom in ((-1, 'ouest'), (1, 'est')):
        # le plateau, de la berge jusqu'au loin
        o.forme(Bo(f'plateau_{nom}', None, V(s * (BORD + 8.6), -1.0, (Z0 + Z1) / 2), V(8.6, 1.0, (Z1 - Z0) / 2), paint=sol))
        # la pente de la berge, à 45° : une boîte tournée dont le dessus est la pente
        dx, dy = -s / np.sqrt(2), -1 / np.sqrt(2)                 # le long de la pente : vers l'eau, vers le bas
        nx, ny = -s / np.sqrt(2), 1 / np.sqrt(2)                 # sa normale : vers l'eau et le ciel
        mx, my = s * (BORD + FOND / 2), FOND / 2
        c = V(mx - nx * 0.6, my - ny * 0.6, (Z0 + Z1) / 2)
        R = np.array([[dx, nx, 0], [dy, ny, 0], [0, 0, 1]], float)
        o.forme(Bo(f'pente_{nom}', None, c, V(-FOND / np.sqrt(2) + 0.5, 0.6, (Z1 - Z0) / 2), R=R, paint=sol))
    o.forme(Bo('lit', None, V(0, FOND - 0.2, (Z0 + Z1) / 2), V(BORD, 0.2, (Z1 - Z0) / 2), paint=sol))
    return o
