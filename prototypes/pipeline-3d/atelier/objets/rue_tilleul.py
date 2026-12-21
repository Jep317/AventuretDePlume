# Décor de la rue de Mirabou : le grand tilleul (fiches : objet « tilleul », lettre coincée en haut ;
# « toucher : Plume fait un petit vol »). Plus grand que les maisons, une fourche haute bien visible où la
# lettre est coincée (accroche « lettre », le jeu y accroche l'objet lettre), une branche basse où Plume
# se pose en volant (place « perchoir »), un banc rond autour du pied. Origine au pied du tronc.
import numpy as np

from fabrique.base import C, Cy, V
from fabrique.ouvrage import Objet
from objets.village_arbre import faire

FOURCHE = V(0.5, 2.25, 0.55)


def decrire():
    o = Objet('rue_tilleul', 'Grand tilleul', image=512, mode='assemble', lisse=False)
    faire(o, h=3.0, r=1.45, feuilles=('#5C9A3E', '#7AB24F', '#4A8636'), graine=7,
          branches=(V(0.8, 3.0, 0.5), V(-0.7, 2.9, 0.2), V(0.2, 3.2, -0.6)))
    K = o.couleurs(ecorce='#5A4030', bois='#B5824E', banc='#8E6A42')
    # La branche basse du perchoir, vers la rue (+z), et la fourche où la lettre est coincée.
    o.forme(C('perche', None, V(0.03, 1.6, 0.0), V(-0.55, 1.95, 0.45), 0.06, 0.035, couleur=K['ecorce']))
    o.forme(C('fourche', None, V(0.03, 1.9, 0.0), FOURCHE + V(0.12, 0.35, 0.1), 0.075, 0.045, couleur=K['ecorce']))
    o.forme(C('fourche2', None, FOURCHE + V(-0.02, -0.05, -0.02), FOURCHE + V(-0.15, 0.45, 0.12), 0.05, 0.03, couleur=K['ecorce']))
    # Le banc rond autour du tronc.
    o.forme(Cy('banc', None, V(0, 0.22, 0), V(0, 0.27, 0), 0.62, couleur=K['bois'], cotes=16))
    for i in range(6):
        a = i * np.pi / 3
        o.forme(Cy(f'pied{i}', None, V(0.5 * np.cos(a), 0, 0.5 * np.sin(a)), V(0.5 * np.cos(a), 0.22, 0.5 * np.sin(a)), 0.03, couleur=K['banc'], cotes=6))
    o.accroche('lettre', list(FOURCHE + V(-0.05, 0.12, 0.08)), normale=(np.float64(-0.343), np.float64(0.296), np.float64(0.891)), haut=(np.float64(0.0), np.float64(0.949), np.float64(-0.315)))
    o.place('perchoir', [-0.5, 0.42], 0.3, y=1.98)
    o.zone('tilleul', [0, 2.2, 0], [1.4, 1.6, 1.4])
    return o
