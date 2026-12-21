# L'île vue de loin, pour l'ouverture en mer : une colline verte, une plage, des rochers, le village
# (maisons aux toits rouges, la poste un peu plus grande), un petit quai de bois, des pins et un phare
# sur la pointe de droite. Elle regarde +z (vers le bateau qui arrive). Repère des choses sur l'eau :
# origine à la hauteur du quai, la plage au niveau de l'eau (EAU). Faite pour être vue de 15 à 40 m :
# environ 16 m de large et 4 m de haut. Aucun texte.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx
from fabrique.ouvrage import Objet
from objets._quai import bandes, maison
from objets.quai import EAU


def decrire():
    o = Objet('quai_ile', 'L\'île vue de loin', image=1024, mode='assemble', lisse=False)
    K = o.couleurs(sable='#EBD9A8', herbe='#86B65E', herbe2='#6A9E4A', foret='#4C8A4C', roche='#9A968E', roche2='#B5AFA3',
                   tronc='#6E4B2F', pin='#3E7A4A', bois='#8E6A42', planche='#B98F62', toit='#C0533A', toit2='#943C2A',
                   blanc='#F4F0E6', rouge='#C8453A', lampe='#FCE38A', fer='#3D4148', vitre='#5E8FB0',
                   mur1='#F3E3C3', mur2='#E9C7A0', mur3='#BFD8E0', mur4='#F2D16B', mur5='#E6B8B0')
    m = dict(maille=0.4)
    # La plage, les collines, les rochers.
    o.forme(E('plage', None, V(0, EAU, 0.6), V(8.5, 0.35, 4.2), couleur=K['sable'], **m))
    o.forme(E('colline', None, V(0.8, EAU, -1.2), V(5.2, 3.6, 3.2), couleur=K['herbe'], **m))
    o.forme(E('colline2', None, V(-3.6, EAU, -0.6), V(3.6, 2.1, 2.8), couleur=K['herbe2'], **m))
    o.forme(E('bois', None, V(2.2, EAU + 1.9, -1.6), V(2.4, 1.6, 1.8), couleur=K['foret'], **m))
    for i, (x, z, r, h) in enumerate(((6.4, 0.6, 1.6, 1.4), (7.4, -0.4, 1.2, 1.0), (-7.2, 0.8, 1.2, 0.8), (5.0, 2.6, 0.7, 0.5), (-5.8, 2.9, 0.6, 0.4))):
        o.forme(E(f'roche{i}', None, V(x, EAU, z), V(r, h, r * 0.8), couleur=K['roche' if i % 2 == 0 else 'roche2'], **m))
    # Des pins sur les collines.
    for i, (x, z, y, h) in enumerate(((-4.5, -1.0, 1.6, 1.2), (-2.8, -1.4, 1.8, 1.0), (3.6, -0.4, 2.0, 1.3), (4.4, -1.6, 1.6, 1.1), (-0.6, -2.4, 3.2, 1.0), (1.4, -2.6, 3.3, 1.2))):
        b = EAU + y
        o.forme(Cy(f'tronc{i}', None, V(x, b - 0.3, z), V(x, b + 0.2, z), 0.07, couleur=K['tronc'], cotes=6))
        o.forme(Cy(f'pin{i}', None, V(x, b, z), V(x, b + h, z), 0.4 * h, 0.03, couleur=K['pin'], cotes=8))
    # Le village : des maisons au bord de l'eau et sur la pente (maison commune : objets/_quai.py).
    maisons = (
        (-3.0, 2.6, 0.25, 0.4, 0.32, 0.55, 'mur1', 'toit', 0.1), (-2.0, 2.9, 0.22, 0.32, 0.3, 0.5, 'mur3', 'toit2', -0.05),
        (-1.0, 2.7, 0.25, 0.55, 0.38, 0.7, 'mur4', 'toit', 0.0),     # la poste, un peu plus grande
        (0.2, 2.5, 0.3, 0.35, 0.3, 0.55, 'mur5', 'toit2', 0.12), (1.2, 2.2, 0.45, 0.38, 0.3, 0.5, 'mur2', 'toit', -0.1),
        (-2.4, 1.2, 1.0, 0.35, 0.3, 0.5, 'mur2', 'toit', 0.15), (-0.4, 1.0, 1.3, 0.38, 0.3, 0.55, 'mur1', 'toit2', -0.1),
        (0.9, 0.6, 1.8, 0.32, 0.28, 0.5, 'mur3', 'toit', 0.05),
    )
    for n, (x, z, y, lx, lz, h, mur, toit, lacet) in enumerate(maisons):
        maison(o, n, (x, EAU + y, z), lx, lz, h, K[mur], K[toit], lacet, vitre=K['vitre'], porte=K['bois'])
    # Le petit quai de bois qui avance dans l'eau, devant le village, et ses pieux.
    o.forme(Bo('quai', None, V(-1.6, EAU + 0.22, 4.0), V(1.3, 0.06, 0.45), couleur=K['planche']))
    for i, x in enumerate((-2.7, -1.6, -0.5)):
        o.forme(Cy(f'pieu{i}', None, V(x, EAU - 0.2, 4.42), V(x, EAU + 0.36, 4.42), 0.06, couleur=K['bois'], cotes=6))
    # Le phare, sur la pointe de droite.
    b = EAU + 1.6
    o.forme(Cy('phare', None, V(6.6, b, 0.4), V(6.6, b + 1.9, 0.4), 0.32, 0.23, paint=bandes([K['blanc'], K['rouge']], 1, 0.38, origine=b), cotes=12))
    o.forme(Cy('phare_lampe', None, V(6.6, b + 1.9, 0.4), V(6.6, b + 2.15, 0.4), 0.18, couleur=K['lampe'], cotes=10))
    o.forme(Cy('phare_toit', None, V(6.6, b + 2.15, 0.4), V(6.6, b + 2.4, 0.4), 0.24, 0.02, couleur=K['fer'], cotes=10))
    return o
