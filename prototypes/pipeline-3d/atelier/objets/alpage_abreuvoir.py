# L'abreuvoir de l'alpage (lot MA, refait le 24/12 : « on dirait que la prise d'eau est en hauteur, et c'est quoi ? »,
# Jérémie). On suit l'eau d'un coup d'œil : le ruisseau est retenu par une planche entre deux pierres, plus haut dans la
# pente ; une rigole y puise À LA HAUTEUR DE L'EAU et descend sur ses tréteaux ; elle se déverse dans un bac de planches
# large et ouvert, tourné en travers (son long côté face à nous), plein presque à ras bord ; une goulotte rend le
# trop-plein au ruisseau, qui passe à côté. L'eau elle-même est posée par la page (src/alpage-monde.ts), sur les
# accroches « prise », « bec », « bac », « trop-plein » et « rejet ».
# Origine : au sol, au milieu du bac (ABREUVOIR de src/alpage-relief.ts) ; le bac est le long de x. Les hauteurs de la
# prise, de la planche et des pieds des tréteaux suivent le relief de ce fichier : les changer ensemble.
import numpy as np

from fabrique.base import Bo, Cy, E, V, unit
from fabrique.matieres import bois, hexton, pierre, planche
from fabrique.ouvrage import Objet

ABREUVOIR = (0.35, -1.6)            # où la page le pose
LONG, LARGE, H, EP = 0.95, 0.36, 0.55, 0.045     # demi-longueur (x), demi-largeur (z), bord du bac, épaisseur des planches
EAU = 0.485                         # l'eau du bac
PRISE = V(1.72, 1.04, -7.0)         # le fond de la rigole à la prise d'eau (repère du lieu)
BEC = V(0.75, 0.68, -1.76)          # le fond de la rigole au-dessus du bac (repère du lieu)


def decrire():
    o = Objet('alpage_abreuvoir', "L'abreuvoir", image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(fond=hexton('eau', 0.6), fer='#4A4744')
    ici = V(ABREUVOIR[0], 0, ABREUVOIR[1])
    lx, lz = planche(axe=(1, 0, 0)), planche(axe=(0, 0, 1))
    # le bac : quatre côtés et un fond, vraiment creux ; deux planches par long côté, un joint entre elles
    y0 = 0.1
    for s in (-1, 1):
        for k in (0, 1):
            h = (H - y0) / 2
            o.forme(Bo(f'cote{s}{k}', None, V(0, y0 + h * (k + 0.5), s * (LARGE - EP + 0.008 * k)), V(LONG, h / 2 - 0.006, EP), paint=lx, **({'proxy': 'meuble'} if k else {})))
        o.forme(Bo(f'bout{s}', None, V(s * (LONG - EP), (y0 + EAU - 0.03) / 2 if s > 0 else (y0 + H) / 2, 0), V(EP, (EAU - 0.03 - y0) / 2 if s > 0 else (H - y0) / 2, LARGE - EP * 2), paint=lz))
        # le bout droit est échancré : le trop-plein passe par là
        if s > 0:
            for t in (-1, 1):
                o.forme(Bo(f'echancrure{t}', None, V(LONG - EP, (EAU - 0.03 + H) / 2, t * 0.19), V(EP, (H - EAU + 0.03) / 2, 0.1), paint=lz))
        # les montants qui serrent les planches, et les deux pierres dessous
        for x in (-0.62, 0.62):
            o.forme(Bo(f'montant{s}{x}', None, V(x, 0.31, s * (LARGE + 0.03)), V(0.045, 0.28, 0.03), paint=bois()))
        o.forme(E(f'pierre{s}', None, V(s * 0.62, 0.04, 0), V(0.24, 0.12, 0.46), paint=pierre(taille=0.2, graine=s), maille=0.4))
    o.forme(Bo('fond', None, V(0, y0 + 0.02, 0), V(LONG - 0.02, 0.02, LARGE - 0.03), couleur=K['fond']))

    def rigole(nom, a, b, demi, bord):
        """Une rigole ouverte (un fond, deux joues) du fond a au fond b."""
        d = unit(b - a)
        cote = unit(np.cross(V(0, 1, 0), d))
        haut = np.cross(d, cote)
        R = np.stack([cote, haut, d], axis=1)
        m, l = (a + b) / 2, np.linalg.norm(b - a) / 2
        o.forme(Bo(nom, None, m - haut * 0.018, V(demi + 0.03, 0.018, l), R=R, paint=bois(axe=d)))
        for s in (-1, 1):
            o.forme(Bo(f'{nom}_joue{s}', None, m + cote * s * (demi + 0.015) + haut * (bord / 2), V(0.018, bord / 2, l), R=R, paint=planche(axe=d)))
        return cote
    p, b = PRISE - ici, BEC - ici
    cote = rigole('rigole', p, b, 0.1, 0.11)
    # ses tréteaux : deux pieds écartés et une traverse ; les pieds s'enfoncent un peu dans la pente
    for k, (u, sol) in enumerate(((0.2, 0.6), (0.42, 0.0), (0.64, 0.0), (0.86, 0.0))):
        c = p + (b - p) * u
        for s in (-1, 1):
            o.forme(Cy(f'pied{k}{s}', None, V(*(c + cote * s * 0.26)[[0]], sol - 0.12, (c + cote * s * 0.26)[2]), c + cote * s * 0.12 + V(0, 0.06, 0), 0.032, cotes=6, paint=bois()))
        a = cote * 0.2
        o.forme(Cy(f'traverse{k}', None, c - a - V(0, 0.06, 0), c + a - V(0, 0.06, 0), 0.028, cotes=6, paint=bois(axe=cote)))
    # la retenue : une planche en travers du ruisseau, calée entre des pierres ; l'eau monte derrière, jusqu'à la rigole
    z = -6.72
    o.forme(Bo('retenue', None, V(1.88, 0.86, z) - ici, V(0.5, 0.2, 0.03), paint=lx))
    for s in (-1, 1):                                  # plus haute sur les côtés : le ruisseau passe par le milieu
        o.forme(Bo(f'retenue{s}', None, V(1.88 + s * 0.35, 1.11, z) - ici, V(0.15, 0.06, 0.03), paint=lx))
    for k, (x, y, dz, r) in enumerate(((1.36, 0.95, -0.02, 0.17), (2.36, 0.95, 0.0, 0.18), (1.30, 1.02, -0.5, 0.13), (2.3, 1.0, -0.42, 0.14))):
        o.forme(E(f'cale{k}', None, V(x, y, z + dz) - ici, V(r, r * 0.8, r), paint=pierre(taille=0.15, graine=k + 3), maille=0.35))
    # la goulotte du trop-plein : elle passe dans l'échancrure et rend l'eau au ruisseau
    t0, t1 = V(LONG - 0.08, EAU - 0.035, 0), V(LONG + 0.4, EAU - 0.12, 0)
    rigole('goulotte', t0, t1, 0.07, 0.06)
    for nom, c in (('prise', p), ('bec', b), ('bac', V(0, EAU, 0)), ('trop-plein', t0), ('rejet', t1)):
        o.accroche(nom, c, normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('abreuvoir', (0, 0.35, 0), (LONG + 0.05, 0.35, LARGE + 0.05))
    return o
