# Le théâtre du village (jeu annexe 2, demande de Jérémie du 22/12) : ce que la façade de la place (place_theatre.py) et
# la salle (theatre_dedans.py) ont en commun : leurs couleurs, et les deux masques (celui qui rit, celui qui pleure).
import numpy as np

from fabrique.base import C, Cy, E, Rx, T, V, hexa

ROUGE, ROUGE2, OR, CREME = '#A63A34', '#8A2C28', '#D8B25A', '#F3E6C8'          # ceux du rideau (src/theatre-objets.ts)


def masque(o, nom, centre, r, rit, encre='#4A2A1E', fond=CREME, bord=OR):
    """Un masque rond, tourné vers +z : deux yeux en arc, une grande bouche qui rit ou qui pleure. Tout est en relief (pas
    peint) : les traits restent nets de près, sur une petite image."""
    c = np.asarray(centre, float)
    s = 1 if rit else -1
    o.forme(Cy(nom, None, c - V(0, 0, 0.04), c + V(0, 0, 0.012), r, couleur=hexa(fond), cotes=32))
    o.forme(T(f'{nom}_bord', None, c + V(0, 0, 0.01), r, 0.09 * r, R=Rx(np.pi / 2), couleur=hexa(bord), maille=0.45))

    def trait(quoi, pts, rayon):
        p = [c + V(x * r, y * r, 0.014) for x, y in pts]
        for k in range(len(p) - 1):
            o.forme(C(f'{nom}_{quoi}{k}', None, p[k], p[k + 1], rayon(k) * r, rayon(k + 1) * r, couleur=hexa(encre), maille=0.25))
    A = np.linspace(0.12, np.pi - 0.12, 7)
    for i, cx in enumerate((-0.38, 0.38)):
        trait(f'oeil{i}', [(cx + 0.2 * np.cos(a), 0.2 + s * 0.17 * np.sin(a)) for a in A], lambda k: 0.05)
    # La bouche : un arc épais au milieu, fin aux coins (coins en haut : il rit).
    B = np.linspace(0, np.pi, 11)
    trait('bouche', [(0.55 * np.cos(a), (-0.2 if rit else -0.55) - s * 0.33 * np.sin(a)) for a in B], lambda k: 0.035 + 0.1 * np.sin(np.pi * k / 10))
    if not rit:
        o.forme(E(f'{nom}_larme', None, c + V(0.42 * r, -0.13 * r, 0.014), V(0.07, 0.11, 0.05) * r, couleur=hexa('#5C99BF'), maille=0.6))


def lanterne(o, nom, p, k=1.0, fer='#3D4148', verre='#FFE3A0'):
    """Une applique ronde au mur, vers +z."""
    p = np.asarray(p, float)
    o.forme(Cy(f'{nom}_bras', None, p, p + V(0, 0, 0.13 * k), 0.013 * k, couleur=hexa(fer), cotes=6))
    o.forme(E(f'{nom}_globe', None, p + V(0, 0.07 * k, 0.14 * k), V(0.06, 0.07, 0.06) * k, couleur=hexa(verre), maille=0.35))
    o.forme(Cy(f'{nom}_chapeau', None, p + V(0, 0.13 * k, 0.14 * k), p + V(0, 0.18 * k, 0.14 * k), 0.055 * k, 0.01, couleur=hexa(fer), cotes=10))
