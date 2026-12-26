# Place vivante : un chat roux tigré couché, pattes devant, qui fait la sieste sur le banc.
# Cinq objets : le corps (celui-ci), la tête (place_chat_tete, accroche « tete »), les paupières (place_chat_paupieres, sur la
# tête), les pattes avant (place_chat_pattes, accroche « pattes ») et la queue (place_chat_queue, accroche « queue »), pour que
# la page les anime à part (src/chat.ts) : il dort, ouvre un œil, s'assoit quand on le touche, fait sa toilette, se recouche.
# Le pelage (roux, rayures en pointe, poitrail crème) est peint d'après la place du point, pas d'après la forme : il passe
# d'une forme à l'autre sans couture. Refait le 26/12 (Jérémie : « le chat n'est pas très bien fait »).
# Origine au sol sous son arrière-train (le pivot quand il s'assoit) ; il regarde +x.
import numpy as np

from fabrique.base import C, E, V, bruit, hexa, poil_sur
from fabrique.ouvrage import Objet

ROUX, DOS, RAYURE, CREME = '#E8954A', '#DB8038', '#AE5A26', '#FAE8CC'


def doux(x, a, b):
    """0 avant a, 1 après b, sans marche entre les deux (des bords nets mais jamais en escalier)."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def meler(col, autre, k):
    return col * (1 - k[:, None]) + hexa(autre) * k[:, None]


def pelage(P):
    x, y, z = P[:, 0], P[:, 1], np.abs(P[:, 2])
    onde = (bruit(P, 0.05) - 0.5) * 0.02
    col = np.tile(hexa(ROUX), (len(P), 1))
    col = meler(col, DOS, doux(y, 0.09, 0.17) * 0.8)
    # Les rayures partent du dos et finissent en pointe sur le flanc.
    pointe = np.clip((0.165 - y) / 0.115, 0, 1.2)
    s = np.cos((x + onde - 0.35 * z) * 2 * np.pi / 0.062)
    seuil = 0.25 + 0.8 * pointe
    col = meler(col, RAYURE, doux(s, seuil, seuil + 0.22) * (1 - doux(x, 0.27, 0.3)))
    # Le ventre et le poitrail crème.
    ventre = doux(0.038 + onde - y, -0.008, 0.008)
    poitrail = doux(x + onde * 0.6 - 0.32 + 1.05 * (0.1 - y) - 0.5 * np.maximum(z - 0.05, 0), -0.007, 0.007)
    col = poil_sur(col, P, pas=0.0035, force=0.13, axe=(1, -0.25, 0))
    return meler(col, CREME, np.maximum(ventre, poitrail) * 0.94)            # à 94 % : un soupçon de poil, pas de gris


def decrire():
    o = Objet('place_chat', 'Chat roux', image=512, voxel=0.004, tris=2600, mode='fondu', lisse=True)
    k = dict(paint=pelage)
    o.forme(E('hanches', None, V(0.075, 0.086, 0), V(0.098, 0.086, 0.098), **k))
    o.forme(E('ventre', None, V(0.165, 0.08, 0), V(0.14, 0.08, 0.09), **k))
    o.forme(E('poitrine', None, V(0.262, 0.088, 0), V(0.082, 0.086, 0.082), **k))
    o.forme(C('cou', None, V(0.27, 0.1, 0), V(0.35, 0.152, 0), 0.066, 0.05, **k))
    for s in (-1, 1):
        o.forme(E(f'cuisse{s}', None, V(0.085, 0.062, 0.078 * s), V(0.074, 0.06, 0.036), **k))
        o.forme(C(f'pied{s}', None, V(0.09, 0.018, 0.1 * s), V(0.128, 0.017, 0.106 * s), 0.018, 0.017, **k))
        o.forme(E(f'epaule{s}', None, V(0.262, 0.075, 0.056 * s), V(0.046, 0.058, 0.032), **k))
    o.accroche('tete', [0.33, 0.13, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('pattes', [0.3, 0.035, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('queue', [-0.02, 0.05, 0.03], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('chat', [0.2, 0.13, 0], [0.3, 0.16, 0.17])
    return o
