# Décor de la rue de Mirabou (lieu village.rue-de-mirabou) : le sol. Une rue pavée le long de x, un
# trottoir de dalles devant les maisons (z < 0, où sont les boîtes aux lettres), le trottoir d'en face
# (maisons d'en face à z = 2,4), au bout, elle s'ouvre (à partir de x = 3,6) sur la
# place de la gare, vers +z ; la gare ferme la place (x = 13). La suite du sol, au-delà de z = 7 et de x = 13 : rue_gare_sol.py, qui peint avec `sol`. Le bout gauche de la rue (x = -10, dans la place ; scene/village.json) mène à la place : une zone qu'on touche pour y retourner.
# Repère : x vers la droite de l'image, z vers le spectateur ; y = 0 le dessus de la chaussée.
import numpy as np

from fabrique.base import Bo, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet

TROTTOIR = (-2.3, -1.3)      # le trottoir des maisons, de z à z (les façades sont à z = -2,3)
CHAUSSEE = (-1.3, 0.9)
FACE = 2.4                   # les façades d'en face (elles regardent -z)
PLACE = (3.6, 13.0, -1.3, 10.9)      # la place de la gare : de x à x, de z à z
ROND = (7.6, 6.9)            # l'arbre au milieu de la place, et le rond de dalles autour


def sol(P):
    """Le sol de la rue et de la place de la gare, peint dans le repère de la rue."""
    x, z = P[:, 0], P[:, 2]
    # Charte des matières (README § 9, lot V) : herbe en nappe de la palette ; pavés, dalles et bordures en pierre de
    # l'île (k_nappe : grandes taches douces, une pièce sur trois un quart de ton plus sombre, joints moins d'un ton) ;
    # le sable de l'aire de jeux et des abords du quai en nappe de sable.
    col = ton('herbe', k_nappe(P, 1.3, 2.2, 1.6, 7.0))
    sable = ton('sable', k_nappe(P, 1.8, 2.6, 0.5, 8.0))
    x0, x1, z0, z1 = PLACE
    place = (x > x0) & (x < x1) & (z > z0) & (z < z1)
    d = np.hypot(x - ROND[0], z - ROND[1])
    # la rue et la place : des pavés posés en éventail (comme une vieille rue)
    ch = ((z > CHAUSSEE[0]) & (z < CHAUSSEE[1]) & (x <= x0)) | place
    arc = (z - CHAUSSEE[0] + 0.25 * np.cos((x % 1.2) / 1.2 * 2 * np.pi)) / 0.14
    u = x / 0.16 + (np.floor(arc) % 2) * 0.5
    k = k_nappe(P, 2.0, 2.85, 1.8) - np.where((np.floor(u) + np.floor(arc)) % 3 == 0, 0.25, 0.0) - (((arc % 1) < 0.1) | ((u % 1) < 0.08)) * 1.3
    col[ch] = ton('pave', k)[ch]
    # les trottoirs, le tour de la place (0,9 m devant les maisons, 1 m sous la marquise de la gare), le rond de l'arbre
    tr = ((z > TROTTOIR[0]) & (z < TROTTOIR[1]) & (x < x1)) | ((z > CHAUSSEE[1]) & (z < FACE) & (x <= x0))
    tr |= place & ((z > z1 - 0.9) | (x > x1 - 1.05) | ((x < x0 + 0.6) & (z > CHAUSSEE[1])) | ((d > 1.15) & (d < 1.75)))
    kd = k_nappe(P, 2.5, 3.0, 1.4, 2.0) - np.where((np.floor(x / 0.4) + np.floor(z / 0.4)) % 2 == 0, 0.0, 0.2) - (((x / 0.4) % 1 < 0.04) | ((z / 0.4) % 1 < 0.04)) * 0.7
    col[tr] = ton('pave', kd)[tr]
    herbe = place & (d < 0.75)                                       # le carré de terre de l'arbre
    col[herbe] = ton('herbe', k_nappe(P, 1.6, 2.2, 0.6))[herbe]
    # L'aire de jeux, entre les maisons d'Hector et de Milo, et les abords du quai : un sol de sable tassé.
    jeux = (x > -2.0) & (x < 2.0) & (z > -4.4) & (z < TROTTOIR[0])
    quai = (x >= x1) & (x < 16.4) & (z > -2.6) & (z < 9.6) | (x > x1 - 1.6) & (x < x1) & (z > z1) & (z < z1 + 0.1)
    col[jeux | quai] = sable[jeux | quai]
    return col


def decrire():
    o = Objet('rue_sol', 'Sol de la rue de Mirabou', image=2048, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bord=hexton('pave', 1.9))
    o.forme(Bo('sol', None, V(2.3, -0.05, -2.0), V(10.7, 0.05, 9.0), paint=sol))    # x = -8,4 : là commence le sol de la place
    # Les bordures des trottoirs (une petite marche de pierre).
    x0 = PLACE[0]
    o.forme(Bo('bordure0', None, V(1.8, 0.025, TROTTOIR[1]), V(10.2, 0.03, 0.05), couleur=K['bord']))
    o.forme(Bo('bordure1', None, V((-8.4 + x0) / 2, 0.025, CHAUSSEE[1]), V((x0 + 8.4) / 2, 0.03, 0.05), couleur=K['bord']))
    o.zone('chemin.place', [-7.8, 0.4, -0.2], [0.8, 0.6, 1.2])
    return o
