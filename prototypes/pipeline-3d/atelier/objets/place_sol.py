# Décor de la place (lieu village.place) : le sol du carrefour. Une grande place pavée, une rosace de
# pavés autour de la fontaine, et les chemins qui en partent : la rue de Mirabou (au fond, entre la poste
# et l'auberge), le chemin du port (devant à gauche, il descend vers la mer), le chemin du moulin (à droite,
# en terre, dans l'herbe) : comme sur le plan de l'île, le port au sud-ouest et le moulin à l'est (Jérémie, 22/12). Chaque chemin finit par une zone qu'on touche pour y aller (navigation, lot N).
# Repère : x vers la droite de l'image, z vers le spectateur, y = 0 le dessus des pavés.
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet

FONTAINE = (0.4, -1.0)       # le centre de la rosace (la fontaine y est posée par place.decor.json)


def decrire():
    o = Objet('place_sol', 'Sol de la place', image=2048, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : l'herbe et la terre en nappes de la palette, les pavés en pierre de
    # l'île (k_nappe : grandes taches douces, une pièce sur trois un quart de ton plus sombre, joints moins d'un ton).
    K = o.couleurs(bord=hexton('pave', 1.9))
    fx, fz = FONTAINE
    pre, chemin = (lambda P: ton('herbe', k_nappe(P, 1.3, 2.2, 1.6, 7.0))), (lambda P: ton('terre', k_nappe(P, 2.2, 2.8, 0.9, 8.0)))

    def sol(P):
        x, z = P[:, 0], P[:, 2]
        col = pre(P)
        pave = (np.abs(x) < 6.2) & (z > -5.0) & (z < 3.4)
        # le chemin du port : une bande pavée vers la gauche et le devant
        port = (x < -3.5) & (np.abs((z - 1.6) - (-x - 3.5) * 0.35) < 0.75)
        rue = (x > -3.4) & (x < 0.5) & (z < -4.0)          # le départ de la rue de Mirabou (sa largeur, trottoirs compris)
        moulin = (x > 5.0) & (np.abs(z - 2.0 + (x - 5) * 0.05) < 0.6 + 0.08 * np.sin(x * 3))
        p = pave | port | rue
        r = np.hypot(x - fx, z - fz)
        a = np.arctan2(z - fz, x - fx)
        rang = np.floor(z / 0.16)
        u = (x / 0.2 + (rang % 2) * 0.5)
        k = k_nappe(P, 2.0, 2.9, 1.8) - np.where((np.floor(u) + rang) % 3 == 0, 0.25, 0.0)
        joint = ((z / 0.16) % 1 < 0.1) | (u % 1 < 0.07)
        ros = r < 2.6
        rr = r / 0.22
        k = np.where(ros, k_nappe(P, 2.5, 3.0, 1.2, 4.0), k)
        joint = np.where(ros, ((rr % 1) < 0.1) | (((a * r / 0.22) % 1) < 0.08), joint)
        k = k - joint * 1.3
        col[p] = ton('pave', k)[p]
        col[p & (np.abs(r - 2.6) < 0.06)] = K['bord']
        col[moulin] = chemin(P)[moulin]
        return col
    o.forme(Bo('sol', None, V(0, -0.05, 1.0), V(14.0, 0.05, 7.0), paint=sol))    # derrière z = -6 : le sol de la rue
    # La bordure de la place côté herbe (une marche de pierre), sauf où partent les chemins.
    for i, (x0, x1, z) in enumerate(((-6.2, 6.2, 3.4),)):
        o.forme(Bo(f'bordure{i}', None, V(-1.5, 0.03, z), V(4.7, 0.03, 0.06), couleur=K['bord']))
    o.zone('chemin.port', [-7.2, 0.3, 2.9], [1.2, 0.5, 1.0])
    o.zone('chemin.rue', [-1.3, 0.6, -5.2], [1.0, 0.8, 0.8])
    o.zone('chemin.moulin', [7.6, 0.3, 1.9], [1.4, 0.5, 0.8])
    return o
