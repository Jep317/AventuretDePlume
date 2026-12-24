# Le petit pont de pierre du petit train (24/12, Jérémie, devant l'ancien ponceau : « pas un vrai pont ça ») : une arche
# en plein cintre sous la voie, ses claveaux, deux parapets à couvertine et quatre dés aux angles. Commun à voie_pont
# (la voie seule) et halte_pont (la voie et le passage des piétons, comme au pont du moulin). Le « _ » : pas un objet.
# Repère : la voie le long de x (axe en z = VOIE_Z), l'eau va de -z à +z, le milieu de l'arche en x = 0, le sol en y = 0.
# Le ballast et les rails sont ceux de voie_ferree, posés dessus. Le terrain (la page) creuse le lit sous l'arche.
import numpy as np

from fabrique.base import Bo, V
from fabrique.matieres import nappe, pierre, ton

RAYON = 1.25                        # demi-ouverture de l'arche
CLE = -0.3                          # dessous de la clef de voûte
CLAVEAU = 0.24                      # épaisseur de l'anneau de pierres
LONG = 2.75                         # demi-longueur du pont
PARAPET, EP = 0.36, 0.11            # hauteur et demi-épaisseur des parapets
PAS = 0.25


def _tourne(q):
    return np.array([[np.cos(q), -np.sin(q), 0], [np.sin(q), np.cos(q), 0], [0, 0, 1]])


def _appareil(P):
    """La pierre de la charte, et des assises larges et douces (un demi-ton) : on lit un mur, pas un rocher."""
    c = pierre(0.35)(P)
    rang = np.floor(P[:, 1] / 0.26)
    u = (P[:, 0] + P[:, 2]) / 0.55 + (rang % 2) * 0.5
    c[((P[:, 1] / 0.26) % 1 < 0.1) | (u % 1 < 0.05)] = ton('pierre', 0.9)
    return c


def pont_voute(o, z0, z1, fond=-2.4):
    """Le corps du pont entre les nus z0 (amont) et z1 (aval) ; `fond` : le pied des culées, sous le lit."""
    cz, dz = (z0 + z1) / 2, (z1 - z0) / 2
    yc = CLE - RAYON                                    # le centre du cintre
    # les culées, puis les reins au-dessus de l'anneau, par tranches : leur bas en escalier est caché par les claveaux
    for s in (-1, 1):
        a, b = RAYON + CLAVEAU * 0.5, LONG
        o.forme(Bo(f'culee{s}', None, V(s * (a + b) / 2, fond / 2, cz), V((b - a) / 2, -fond / 2, dz), paint=_appareil))
        o.forme(Bo(f'piedroit{s}', None, V(s * (RAYON + CLAVEAU * 0.5), (fond + yc) / 2, cz), V(CLAVEAU / 2, (yc - fond) / 2, dz + 0.03), paint=_appareil))
    n = int(np.ceil((RAYON + CLAVEAU * 0.5) / PAS))
    for i in range(-n, n):
        x = (i + 0.5) * PAS
        bas = yc + np.sqrt(max(0.0, (RAYON + CLAVEAU * 0.5) ** 2 - x * x))
        o.forme(Bo(f'rein{i}', None, V(x, bas / 2, cz), V(PAS / 2, -bas / 2, dz), paint=_appareil))
    # l'anneau : treize claveaux, un peu en saillie, un ton plus clair ; la clef dépasse
    N = 13
    for k in range(N):
        t = np.pi * (k + 0.5) / N
        r = RAYON + CLAVEAU / 2
        clef = k == N // 2
        o.forme(Bo(f'claveau{k}', None, V(r * np.cos(t), yc + r * np.sin(t), cz), V(CLAVEAU / 2 + (0.02 if clef else 0), r * np.pi / N / 2 * 0.97, dz + (0.07 if clef else 0.04)),
                   R=_tourne(t), couleur=ton('pierre', 2.7 if clef else 2.1 + 0.35 * (k % 2))))
    # les parapets et leur couvertine, les quatre dés
    for z in (z0 + EP, z1 - EP):
        o.forme(Bo(f'parapet{z}', None, V(0, PARAPET / 2 - 0.02, z), V(LONG, PARAPET / 2 + 0.02, EP), paint=_appareil))
        o.forme(Bo(f'couvertine{z}', None, V(0, PARAPET + 0.03, z), V(LONG, 0.04, EP + 0.04), paint=nappe('pierre', 2.2, 2.8)))
        for s in (-1, 1):
            o.forme(Bo(f'de{z}{s}', None, V(s * LONG, (0.56 + fond) / 2, z), V(0.17, (0.56 - fond) / 2, 0.17), paint=_appareil))
            o.forme(Bo(f'chapeau{z}{s}', None, V(s * LONG, 0.59, z), V(0.21, 0.045, 0.21), couleur=ton('pierre', 2.7)))
