# La bitte d'amarrage du bout du ponton (lot TQ, nuit de tempête) : un gros champignon de fonte boulonné sur les
# planches, SANS corde : la corde du bateau est tirée par le jeu (src/corde.ts, geste commun « tourner une corde ») et
# s'enroule autour du fût, tour après tour, pendant le nœud d'amarrage. Prise « poteau » : l'axe du fût où la corde
# s'enroule (centre au milieu, axe y, rayon, de bas en haut). Origine au pied, sur les planches.
from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet

R, BAS, HAUT = 0.055, 0.035, 0.16


def decrire():
    o = Objet('port_bitte', 'Bitte du ponton', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(fer='#3D4148', clair='#5A606A', rouille='#6B4A3A', boulon='#2A2D32')
    o.forme(Bo_socle(K))
    o.forme(Cy('fut', None, V(0, BAS - 0.01, 0), V(0, HAUT, 0), R, R * 0.9, couleur=K['fer'], cotes=14))
    o.forme(E('chapeau', None, V(0, HAUT + 0.02, 0), V(0.085, 0.035, 0.085), couleur=K['clair'], maille=0.4))
    for i, (x, z) in enumerate(((0.07, 0.07), (-0.07, 0.07), (0.07, -0.07), (-0.07, -0.07))):
        o.forme(Cy(f'boulon{i}', None, V(x, BAS, z), V(x, BAS + 0.012, z), 0.012, couleur=K['boulon'], cotes=6))
    o.prise('poteau', 'poteau', centre=[0.0, (BAS + HAUT) / 2, 0.0], axe=[0, 1, 0], rayon=R, bas=BAS + 0.01, haut=HAUT - 0.01)
    return o


def Bo_socle(K):
    from fabrique.base import Bo
    return Bo('socle', None, V(0, BAS / 2, 0), V(0.1, BAS / 2, 0.1), couleur=K['rouille'])
