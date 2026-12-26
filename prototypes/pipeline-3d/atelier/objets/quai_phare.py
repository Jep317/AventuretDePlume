# Décor lointain : un phare rayé rouge et blanc sur son rocher, au large. Repère des choses sur l'eau :
# origine à la hauteur du quai, le pied du rocher dans l'eau (EAU). Il se voit de loin (10 à 30 m) :
# formes grosses, peu de détails.
from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._quai import bandes
from objets.quai import EAU


def decrire():
    o = Objet('quai_phare', 'Phare sur son rocher', image=256, mode='assemble', lisse=False)
    K = o.couleurs(roche='#8F8C86', roche2='#A9A59C', algue='#5E7A4A', blanc='#F4F0E6', rouge='#C8453A', lampe='#FCE38A', toit='#3D4148', porte='#5E4430')
    for i, (x, z, r, h) in enumerate(((0, 0, 1.1, 0.7), (0.8, 0.4, 0.7, 0.45), (-0.7, 0.3, 0.6, 0.4), (0.2, -0.6, 0.8, 0.5))):
        o.forme(E(f'roche{i}', None, V(x, EAU, z), V(r, h, r * 0.9), couleur=K['roche' if i % 2 == 0 else 'roche2'], maille=0.35))
    o.forme(E('algues', None, V(0, EAU, 0), V(1.35, 0.12, 1.2), couleur=K['algue'], maille=0.35))
    b = EAU + 0.55
    o.forme(Cy('tour', None, V(0, b, 0), V(0, b + 2.4, 0), 0.38, 0.27, paint=bandes([K['blanc'], K['rouge']], 1, 0.48, origine=b), cotes=16))
    o.forme(Cy('galerie', None, V(0, b + 2.4, 0), V(0, b + 2.48, 0), 0.4, couleur=K['toit'], cotes=16))
    o.forme(Cy('lanterne', None, V(0, b + 2.48, 0), V(0, b + 2.8, 0), 0.2, couleur=K['lampe'], cotes=12))
    o.forme(Cy('toit', None, V(0, b + 2.8, 0), V(0, b + 3.05, 0), 0.26, 0.02, couleur=K['toit'], cotes=12))
    o.forme(Bo('porte', None, V(0, b + 0.2, 0.37), V(0.1, 0.18, 0.02), couleur=K['porte']))
    return o
