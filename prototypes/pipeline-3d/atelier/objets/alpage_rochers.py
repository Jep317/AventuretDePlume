# Les gros rochers de Chevrette, au-dessus de l'enclos (lot MA) : trois blocs de pierre étagés comme un escalier de
# géant, à facettes, la mousse sur le dessus, des éboulis et des touffes au pied ; Chevrette y grimpe et y joue à
# cache-cache (deux grosses pierres de côté pour se cacher derrière). Devant, au pied, une pierre plate où l'on pose la
# pomme (place « pomme » pour poser.ts ; toutes les pierres plates du pied sont de la même pierre : rien ne la
# désigne). Places de Chevrette : « chevrette.bas » (le premier bloc), « chevrette.haut » (tout en haut), et
# « chevrette.cache » (derrière la pierre de gauche) ; « plume » : devant la pierre plate.
# Origine : au pied du premier bloc, devant ; les rochers montent vers -z (la pente). Peinture : charte (pierre()).
import numpy as np

from fabrique.base import E, V, Ry
from fabrique.matieres import hexton, pierre
from fabrique.ouvrage import Objet

# les trois marches : (x, z) du milieu du dessus, hauteur du dessus, demi-tailles (x, z)
MARCHES = [((0.0, -1.2), 1.45, (1.7, 1.3)), ((0.9, -3.1), 3.0, (1.5, 1.2)), ((0.1, -4.9), 4.7, (1.3, 1.15))]
POMME = (-1.55, 0.75, 0.3)    # la pierre plate : x, z, hauteur du dessus


def decrire():
    o = Objet('alpage_rochers', 'Les rochers de Chevrette', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(herbe=hexton('herbe', 1.7), herbe2=hexton('herbe', 2.2))
    P = pierre(taille=0.5, mousse=0.5, haut=lambda x, z: 0.85 + 0.0 * x, graine=4.0)
    g = np.random.default_rng(12)
    for i, ((x, z), h, (rx, rz)) in enumerate(MARCHES):
        # un bloc : un gros œuf aplati dont le dessus est à h, plus des épaulements pour casser la forme
        ry = h / 2 + 0.25
        o.forme(E(f'bloc{i}', None, V(x, h - ry, z), V(rx, ry, rz), R=Ry(0.3 * i), paint=pierre(taille=0.5, mousse=0.55, haut=h - 0.35, graine=4.0 + i), maille=0.5, proxy='meuble'))
        for k in range(3):
            a = g.uniform(0, 2 * np.pi)
            o.forme(E(f'epaule{i}_{k}', None, V(x + np.cos(a) * rx * 0.75, h * 0.35, z + np.sin(a) * rz * 0.7), V(0.55, h * 0.35 + 0.1, 0.5), R=Ry(a),
                       paint=pierre(taille=0.4, mousse=0.3, haut=h * 0.5, graine=6.0 + i + k), maille=0.45))
        o.appui(f'marche{i}', hauteur=h, largeur=rx * 1.2, profondeur=rz * 1.2, centre=(x, z))
    # deux grosses pierres de côté (pour se cacher derrière) et des éboulis au pied
    for nom, (x, z, r, hh) in {'gauche': (-2.4, -2.6, 1.05, 1.6), 'droite': (2.8, -1.7, 0.85, 1.2)}.items():
        o.forme(E(f'pierre_{nom}', None, V(x, hh * 0.45, z), V(r, hh * 0.55, r * 0.85), R=Ry(0.7), paint=pierre(taille=0.4, mousse=0.45, haut=hh * 0.6, graine=9.0), maille=0.45, proxy='meuble'))
    for k in range(14):
        a = g.uniform(-2.6, 2.6)
        x, z = a * 1.1, 0.6 + 0.4 * g.random() - abs(a) * 0.3
        if np.hypot(x - POMME[0], z - POMME[1]) < 0.7:
            continue
        r = 0.08 + 0.14 * g.random()
        o.forme(E(f'eboulis{k}', None, V(x, r * 0.5, z), V(r * 1.3, r, r), R=Ry(a), paint=pierre(taille=0.2, graine=10 + k), maille=0.5))
    # trois pierres plates au pied, de la même pierre ; sur celle du milieu on pose la pomme
    for k, (x, z, h, r) in enumerate(((POMME[0], POMME[1], POMME[2], 0.32), (0.9, 0.95, 0.22, 0.28), (2.6, 0.2, 0.26, 0.3))):
        o.forme(E(f'plate{k}', None, V(x, h - 0.12, z), V(r, 0.12, r * 0.8), R=Ry(0.4 * k), paint=pierre(taille=0.3, graine=20 + k), maille=0.5, proxy='meuble'))
    for k in range(8):
        a = g.uniform(0, 2 * np.pi)
        o.forme(E(f'touffe{k}', None, V(1.6 * np.cos(a) - 0.2, 0.08, 0.4 + 0.5 * np.sin(a)), V(0.16, 0.12, 0.14), couleur=K['herbe'] if k % 2 else K['herbe2'], maille=0.35))
    x, z, h = POMME
    o.prise('pomme', 'place', centre=[x, h, z], long=[1, 0, 0], largeur=0.14)
    o.zone('pomme', (x, h + 0.08, z), (0.3, 0.12, 0.26))
    o.appui('pomme', hauteur=h, largeur=0.4, profondeur=0.35, centre=(x, z))
    (bx, bz), bh, _ = MARCHES[0]
    (hx, hz), hh, _ = MARCHES[2]
    o.place('chevrette.bas', (bx + 0.2, bz + 0.3), 0.3, y=bh)
    o.place('chevrette.haut', (hx, hz + 0.2), 0.2, y=hh)
    o.place('chevrette.cache', (-2.4, -3.8), 0.0)
    o.place('plume', (x + 0.1, z + 0.85), np.pi)
    o.zone('rochers', (0.3, 2.4, -3.0), (2.0, 2.4, 2.4))
    return o
