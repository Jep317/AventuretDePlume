# Décor de la rue de Mirabou (lieu village.rue-de-mirabou) : le sol. Une rue pavée le long de x, un
# trottoir de dalles devant les maisons (z < 0, où sont les boîtes aux lettres), le trottoir d'en face
# (maisons d'en face à z = 2,4), au bout, la rue tourne vers +z (VIRAGE : x de 8,35 à 10,2) en longeant la maison du fond. Le bout gauche de la rue (x = -10, dans la place ; scene/village.json) mène à la place : une zone qu'on touche pour y retourner.
# Repère : x vers la droite de l'image, z vers le spectateur ; y = 0 le dessus de la chaussée.
import numpy as np

from fabrique.base import Bo, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet

TROTTOIR = (-2.3, -1.3)      # le trottoir des maisons, de z à z (les façades sont à z = -2,3)
CHAUSSEE = (-1.3, 0.9)
FACE = 2.4                   # les façades d'en face (elles regardent -z)
VIRAGE = (8.35, 10.2)        # au bout, la rue tourne vers +z entre ces x (vers la gare)


def decrire():
    o = Objet('rue_sol', 'Sol de la rue de Mirabou', image=2048, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : herbe en nappe de la palette ; pavés, dalles et bordures en pierre de
    # l'île (k_nappe : grandes taches douces, une pièce sur trois un quart de ton plus sombre, joints moins d'un ton) ;
    # le sable de l'aire de jeux en nappe de sable.
    K = o.couleurs(bord=hexton('pave', 1.9))
    pre, sable = (lambda P: ton('herbe', k_nappe(P, 1.3, 2.2, 1.6, 7.0))), (lambda P: ton('sable', k_nappe(P, 1.8, 2.6, 0.5, 8.0)))

    def sol(P):
        x, z = P[:, 0], P[:, 2]
        col = pre(P)
        # puis repart vers +x (vers la gare) entre z = 4,7 et 6,9
        virage = ((x > VIRAGE[0]) & (x < VIRAGE[1]) & (z >= CHAUSSEE[1] - 0.01) & (z < 6.9)) | ((x >= VIRAGE[1] - 0.01) & (z > 4.7) & (z < 6.9))
        ch = ((z > CHAUSSEE[0]) & (z < CHAUSSEE[1]) & (x < 10.2)) | virage
        # des pavés posés en éventail (comme une vieille rue)
        zz = z - CHAUSSEE[0]
        arc = (zz + 0.25 * np.cos((x % 1.2) / 1.2 * 2 * np.pi)) / 0.14
        u = x / 0.16 + (np.floor(arc) % 2) * 0.5
        arc = np.where(virage, (x - VIRAGE[0] + 0.25 * np.cos((z % 1.2) / 1.2 * 2 * np.pi)) / 0.14, arc)
        u = np.where(virage, z / 0.16 + (np.floor(arc) % 2) * 0.5, u)
        k = k_nappe(P, 2.0, 2.85, 1.8) - np.where((np.floor(u) + np.floor(arc)) % 3 == 0, 0.25, 0.0) - (((arc % 1) < 0.1) | ((u % 1) < 0.08)) * 1.3
        col[ch] = ton('pave', k)[ch]
        tr = ((z > TROTTOIR[0]) & (z < TROTTOIR[1])) | ((z > CHAUSSEE[1]) & (z < FACE)) | ((x > 10.2) & (z > TROTTOIR[0]) & (z < 7.0)) | ((x > VIRAGE[0] - 0.45) & (x <= VIRAGE[0]) & (z > CHAUSSEE[1]))
        tr &= ~virage
        kd = k_nappe(P, 2.5, 3.0, 1.4, 2.0) - np.where((np.floor(x / 0.4) + np.floor(z / 0.4)) % 2 == 0, 0.0, 0.2) - (((x / 0.4) % 1 < 0.04) | ((z / 0.4) % 1 < 0.04)) * 0.7
        col[tr] = ton('pave', kd)[tr]
        # L'aire de jeux, entre les maisons d'Hector et de Milo : un sol de sable tassé, doux pour les chutes.
        jeux = (x > -2.0) & (x < 2.0) & (z > -4.4) & (z < TROTTOIR[0])
        col[jeux] = sable(P)[jeux]
        return col
    o.forme(Bo('sol', None, V(2.3, -0.05, -2.0), V(10.7, 0.05, 9.0), paint=sol))    # x = -8,4 : là commence le sol de la place
    # Les bordures des trottoirs (une petite marche de pierre).
    o.forme(Bo('bordure0', None, V(0.9, 0.025, TROTTOIR[1]), V(9.3, 0.03, 0.05), couleur=K['bord']))
    o.forme(Bo('bordure1', None, V((-8.4 + VIRAGE[0]) / 2, 0.025, CHAUSSEE[1]), V((VIRAGE[0] + 8.4) / 2, 0.03, 0.05), couleur=K['bord']))
    o.forme(Bo('bordure_bout', None, V(VIRAGE[1], 0.025, 1.7), V(0.05, 0.03, 3.0), couleur=K['bord']))
    o.forme(Bo('bordure_virage', None, V(VIRAGE[0], 0.025, 3.95), V(0.05, 0.03, 3.05), couleur=K['bord']))
    o.zone('chemin.place', [-7.8, 0.4, -0.2], [0.8, 0.6, 1.2])
    return o
