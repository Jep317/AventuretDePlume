# Le carrefour de la galerie (lot RG) : un pilier de roche sépare deux galeries ; sur le pilier, deux plaques de bois
# gravées, chacune tournée vers sa galerie : à gauche « sortie » (la galerie qui monte vers la sortie du haut, la
# forêt), à droite « salle » (celle qui descend vers la salle des cristaux et le lac). Étiquettes vierges « sortie »
# et « salle » (le jeu y grave le texte du défi plaques-du-carrefour, P1, P3 ou P5) ; zones « sortie » et « salle » :
# l'entrée de chaque galerie, ce que l'enfant touche pour choisir. Rien ne désigne la bonne.
# Origine : au sol, au pied du pilier, côté où l'on arrive (+z). Les deux galeries partent vers -z, à gauche et à droite.
import numpy as np

from fabrique.base import Bo, E, V, Ry
from fabrique import roche
from fabrique.ouvrage import Objet

PLAQUE = (0.46, 0.22)       # une plaque (largeur, hauteur)
HP = 1.02                   # la hauteur du milieu des plaques (Plume : 90 cm ; Mamie lit de plus bas encore)
SOMBRE = np.array([0.8, 0.78, 0.74])          # la roche de la galerie, plus sombre que celle du dehors
TOURNE = 0.5                # chaque plaque est tournée vers sa galerie (rad)


def decrire():
    o = Objet('grottes_carrefour', 'Le carrefour aux deux plaques', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#8A6A44', bois2='#6E5234', fer='#3D4148')
    # Le pilier : une seule colonne de roche, du sol à la voûte, un peu creusée à la hauteur des plaques (27/12 : plus de ballons).
    na, nt = 44, 40
    aa, yy = np.meshgrid(np.linspace(np.pi, 3 * np.pi, na), np.linspace(-0.1, 2.55, nt), indexing='ij')
    r = 0.37 + 0.13 * np.clip(np.abs(yy - HP) - 0.15, 0, 1.2) ** 1.3
    N = np.stack([np.sin(aa), np.zeros_like(aa), np.cos(aa)], axis=-1).reshape(-1, 3)
    B = np.stack([np.sin(aa) * r * 0.95, yy, -0.35 + np.cos(aa) * r], axis=-1).reshape(-1, 3)
    calme = (0.35 + 0.65 * np.clip((np.abs(yy - HP) - 0.15) / 0.3, 0, 1)).reshape(-1)          # à plat derrière les plaques
    P = roche.poser(B, N, doux=calme, graine=6.0, taille=0.45)
    i, j = np.meshgrid(np.arange(na - 1), np.arange(nt - 1), indexing='ij')
    q = (i * nt + j).reshape(-1)
    F = np.concatenate([np.stack([q, q + nt, q + nt + 1], axis=1), np.stack([q, q + nt + 1, q + 1], axis=1)])
    peint = roche.peinture(graine=6.0, taille=0.45)
    o.coque('pilier', None, P, F, lambda Q: peint(Q) * SOMBRE)
    for k, (y, rr) in enumerate(((0.45, 0.45), (1.25, 0.4))):          # le corps que la sonde connaît, dans la colonne
        o.volume(E(f'pilier{k}', None, V(0, y, -0.35), V(rr * 0.9, 0.5, rr), proxy='meuble'))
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
    o.place('plume', (0.25, 1.0), np.pi)
    # l'une à côté de l'autre, 30 cm libres entre les deux corps (src/ecart.ts)
    o.place('mamie', (-0.47, 0.95), np.pi)
    return o
