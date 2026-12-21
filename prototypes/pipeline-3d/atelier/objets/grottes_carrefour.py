# Le carrefour de la galerie (lot RG) : un pilier de roche sépare deux galeries ; sur le pilier, deux plaques de bois
# gravées, chacune tournée vers sa galerie : à gauche « sortie » (la galerie qui monte vers la sortie du haut, la
# forêt), à droite « salle » (celle qui descend vers la salle des cristaux et le lac). Étiquettes vierges « sortie »
# et « salle » (le jeu y grave le texte du défi plaques-du-carrefour, P1, P3 ou P5) ; zones « sortie » et « salle » :
# l'entrée de chaque galerie, ce que l'enfant touche pour choisir. Rien ne désigne la bonne.
# Origine : au sol, au pied du pilier, côté où l'on arrive (+z). Les deux galeries partent vers -z, à gauche et à droite.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V, Ry
from fabrique.ouvrage import Objet
from objets._grottes import roche, roche_douce

PLAQUE = (0.46, 0.22)       # une plaque (largeur, hauteur)
HP = 1.02                   # la hauteur du milieu des plaques (Plume : 90 cm ; Mamie lit de plus bas encore)
TOURNE = 0.5                # chaque plaque est tournée vers sa galerie (rad)


def decrire(doux=False):
    o = Objet('grottes_carrefour' + ('_doux' if doux else ''), 'Le carrefour aux deux plaques', image=512, mode='assemble', lisse=False)
    K = o.couleurs(roche='#6E675D', clair='#857D70', sombre='#514B43', bois='#8A6A44', bois2='#6E5234', fer='#3D4148')
    R = roche_douce(0.0, 2.4, pied='#6E655B', sommet='#948A7D') if doux else roche(K['roche'], K['clair'], K['sombre'])
    g = np.random.default_rng(11)
    # Le pilier : trois blocs empilés qui montent jusqu'à la voûte.
    for k, (y, r) in enumerate(((0.45, 0.5), (1.25, 0.42), (2.0, 0.48))):
        o.forme(E(f'pilier{k}', None, V(g.uniform(-0.04, 0.04), y, -0.35), V(r * 0.85, 0.5, r), paint=R, maille=0.4, proxy='meuble' if k < 2 else None))
    # Les plaques : des planches clouées sur deux taquets, chacune tournée vers sa galerie.
    for nom, s in (('sortie', -1), ('salle', 1)):
        a = -s * TOURNE
        Rot = Ry(a)
        c = np.array([s * 0.3, HP, 0.06])
        nz = Rot @ np.array([0, 0, 1.0])
        o.forme(Bo(f'plaque_{nom}', None, V(*c), V(PLAQUE[0] / 2, PLAQUE[1] / 2, 0.018), R=Rot, couleur=K['bois']))
        o.forme(Bo(f'cadre_{nom}', None, V(*(c - nz * 0.012)), V(PLAQUE[0] / 2 + 0.02, PLAQUE[1] / 2 + 0.02, 0.012), R=Rot, couleur=K['bois2']))
        for t in (-1, 1):
            p = c + Rot @ np.array([t * (PLAQUE[0] / 2 - 0.03), 0, 0.02])
            o.forme(E(f'clou_{nom}{t}', None, V(*p), V(0.008, 0.008, 0.006), couleur=K['fer'], maille=0.3))
        e = c + nz * 0.0185
        o.etiquette(nom, [round(v, 4) for v in e], PLAQUE[0] - 0.04, PLAQUE[1] - 0.03, normale=[round(v, 4) for v in nz])
        # l'entrée de la galerie, de ce côté du pilier
        o.zone(nom, (s * 0.95, 0.75, -0.6), (0.45, 0.75, 0.35))
    o.place('plume', (0.0, 1.0), np.pi)
    o.place('mamie', (-0.35, 0.95), np.pi)
    return o
