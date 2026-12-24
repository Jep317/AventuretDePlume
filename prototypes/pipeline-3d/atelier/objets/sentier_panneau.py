# Le panneau d'un carrefour du sentier du sommet (lot FD2) : deux poteaux, trois planches (une par chemin, le même bois, la
# même taille : rien ne désigne la bonne) et, dessus, une dalle de lauze où Chevrette peut se percher (place « chevrette »).
# Le vent a tourné les planches : elles penchent un peu. Au bout de chacune, une flèche claire : à gauche, tout droit (vers
# le haut), à droite. Étiquettes vierges et zones « gauche », « milieu », « droite » : le jeu y écrit ses trois mots.
# Origine : au sol, entre les poteaux ; la face écrite est tournée vers +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Ry, Rz
from fabrique.matieres import bois, hexton, pierre, planche
from fabrique.ouvrage import Objet

ECART, HAUT = 0.52, 1.86
L, H, Z = 0.76, 0.17, 0.085                      # demi-longueur et demi-hauteur d'une planche, son plan
PLANCHES = (('milieu', 1.56, 0.035, 0.0), ('gauche', 1.14, -0.05, -0.07), ('droite', 0.72, 0.045, 0.07))


def decrire():
    o = Objet('sentier_panneau', 'Le panneau du carrefour', image=512, mode='assemble', lisse=False)
    K = o.couleurs(fleche=hexton('planche', 3), clou='#3D4148')
    for i, s in enumerate((-1, 1)):
        o.forme(Cy(f'poteau{i}', None, V(s * ECART, -0.4, 0), V(s * ECART * 0.98, HAUT, 0), 0.06, cotes=8, paint=bois(), proxy='meuble'))
        for k, (dx, dz, r) in enumerate(((0.12, 0.08, 0.14), (-0.1, 0.1, 0.12), (0.02, -0.12, 0.15))):
            o.forme(E(f'cale{i}{k}', None, V(s * ECART + dx, r * 0.4, dz), V(r * 1.2, r * 0.75, r), R=Ry(k + i), paint=pierre(taille=0.2, graine=3 * i + k), maille=0.4))
    # la dalle du dessus, en deux lauzes, plate : une petite chèvre y tient debout
    o.forme(Bo('dalle', None, V(0, HAUT + 0.03, 0.01), V(0.72, 0.035, 0.24), R=Rz(0.0), paint=pierre(taille=0.3, graine=2.0), proxy='meuble'))
    o.forme(Bo('dalle2', None, V(0.05, HAUT + 0.085, 0.0), V(0.6, 0.025, 0.2), R=Ry(0.04), paint=pierre(taille=0.3, graine=7.0)))
    for nom, y, a, dx in PLANCHES:
        R = Rz(a)
        c = V(dx, y, Z)
        o.forme(Bo(f'planche_{nom}', None, c, V(L, H, 0.022), R=R, paint=planche(axe=(1, 0, 0))))
        for k, s in enumerate((-1, 1)):
            o.forme(Cy(f'clou_{nom}{k}', None, V(s * ECART, y + s * ECART * a, Z + 0.02), V(s * ECART, y + s * ECART * a, Z + 0.032), 0.014, cotes=6, couleur=K['clou']))
        # la flèche : une pointe claire, au bout de la planche de son côté ; tout droit : à gauche du mot, vers le haut
        cote = {'gauche': -1, 'droite': 1, 'milieu': -1}[nom]
        t = {'gauche': np.pi, 'droite': 0.0, 'milieu': np.pi / 2}[nom] + a
        p = c + R @ V(cote * (L - 0.13), 0, 0.024)
        d = V(np.cos(t), np.sin(t), 0)
        for k, s in enumerate((-1, 1)):         # deux traits en chevron
            q = t + np.pi + s * 0.75
            u = V(np.cos(q), np.sin(q), 0)
            o.forme(Bo(f'pointe_{nom}{k}', None, p + d * 0.06 + u * 0.065, V(0.075, 0.02, 0.008), R=Rz(q), couleur=K['fleche']))
        m = c + R @ V(-cote * 0.1, 0, 0.0225)
        haut = R @ V(0, 1, 0)
        o.etiquette(nom, [round(float(v), 4) for v in m], 1.12, 0.29, normale=[0, 0, 1], haut=[round(float(v), 4) for v in haut])
        o.zone(nom, (dx, y, Z), (L, H + 0.02, 0.06))
    o.place('chevrette', (0.05, 0.02), 0.0, y=HAUT + 0.11)
    o.appui('dessus', hauteur=HAUT + 0.11, largeur=1.1, profondeur=0.36)
    return o
