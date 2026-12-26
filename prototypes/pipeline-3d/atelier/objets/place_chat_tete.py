# Place vivante : la tête du chat roux (accrochée au corps, accroche « tete ») ; origine au cou, elle regarde +x. Crâne, joues,
# museau et oreilles fondus en une seule peau ; vrais yeux ronds comme ceux des habitants (blanc, iris vert, pupille, deux
# reflets) ; les paupières qui les ferment sont une pièce à part (place_chat_paupieres, accroche « paupieres »), que la
# page tourne autour de z (src/chat.ts). Moustaches fines, bouche en deux petits arcs.
import numpy as np

from fabrique.base import C, E, V, bruit, hexa, poil_sur
from fabrique.ouvrage import Objet
from objets.place_chat import CREME, DOS, RAYURE, ROUX, doux, meler

OEIL, ECART, RAYON = (0.0845, 0.063), 0.033, 0.0245       # le centre des yeux (x, y), leur écart (z), leur rayon


def oreille(s):
    return V(0.036, 0.096, 0.044 * s), V(0.032, 0.147, 0.062 * s)


def peau(P):
    x, y, z = P[:, 0], P[:, 1], np.abs(P[:, 2])
    onde = (bruit(P, 0.025) - 0.5) * 0.006
    col = np.tile(hexa(ROUX), (len(P), 1))
    col = meler(col, DOS, doux(y, 0.075, 0.11) * 0.8)
    # Le front : une rayure au milieu, une de chaque côté, en pointe vers les yeux ; deux traits sur chaque joue.
    haut = np.clip((y - 0.078) / 0.035, 0, 1)
    front = doux(y, 0.078, 0.084) * (1 - doux(np.minimum(np.abs(z + onde), np.abs(z + onde - 0.019 - 0.1 * (y - 0.08))) - 0.0055 * haut, -0.001, 0.0018))
    joue = (1 - doux(np.abs(np.abs(y + onde - 0.052 - 0.25 * (0.05 - x)) - 0.011) - 0.0045 * np.clip((0.062 - x) / 0.03, 0, 1), -0.001, 0.0018)) * doux(0.064 - x, 0, 0.006) * doux(z, 0.045, 0.05)
    col = meler(col, RAYURE, np.maximum(front, joue))
    # Le masque crème : museau, menton, bas des joues, et un filet entre les yeux.
    museau = doux(0.04 + onde - y + 0.35 * (x - 0.1), -0.003, 0.003) * doux(x, 0.045, 0.06)
    filet = (1 - doux(z - np.clip(0.0085 - 0.2 * (y - 0.045), 0, 0.02), -0.0015, 0.0015)) * doux(x, 0.09, 0.1) * (1 - doux(y, 0.07, 0.078))
    col = poil_sur(col, P, pas=0.0028, force=0.12, axe=(0.4, 1, 0))
    col = meler(col, CREME, np.maximum(museau, filet) * 0.95)
    # Un peu de rose aux pommettes.
    col = meler(col, '#EFA08A', 0.45 * (1 - doux(np.hypot(y - 0.03, z - 0.056), 0.003, 0.015)) * doux(x, 0.06, 0.08))
    # Le dedans des oreilles, rose, bordé de roux.
    a, b = oreille(1)
    d = (b - a) / np.linalg.norm(b - a)
    Q = np.stack([x, y, z], axis=1) - a
    h = Q @ d
    cote = np.linalg.norm(np.stack([h * d[1] - Q[:, 1], h * d[2] - Q[:, 2]], axis=1), axis=1)
    dedans = doux(0.02 - 0.3 * h - cote, -0.001, 0.0025) * doux(h, 0.004, 0.012) * doux(Q[:, 0] - h * d[0], 0.001, 0.004)
    return meler(col, '#F0B3A4', dedans)


def oeil(s):
    c = V(*OEIL, ECART * s)
    ez = V(1, 0.05, 0.3 * s) / np.linalg.norm(V(1, 0.05, 0.3 * s))      # vers où il regarde
    ex = np.cross(V(0, 1, 0), ez)
    ex /= np.linalg.norm(ex)
    ey = np.cross(ez, ex)

    def peint(P):
        u, v = (P - c) @ ex, (P - c) @ ey
        r = np.hypot(u, v) / RAYON
        col = np.tile(hexa('#FFFDF6'), (len(P), 1))
        col = meler(col, '#4E7A2E', 1 - doux(r, 0.61, 0.66))
        col = meler(col, '#9CC04A', (1 - doux(r, 0.53, 0.58)) * doux(-v / RAYON, -0.05, 0.25))
        col = meler(col, '#1D1712', 1 - doux(np.hypot(u / 0.82, v) / RAYON, 0.4, 0.45))
        col = meler(col, '#FFFFFF', 1 - doux(np.hypot(u + 0.2 * RAYON, v - 0.26 * RAYON) / RAYON, 0.13, 0.18))
        return meler(col, '#FFFFFF', 1 - doux(np.hypot(u - 0.2 * RAYON, v + 0.24 * RAYON) / RAYON, 0.05, 0.09))
    return E(f'oeil{s}', None, c, V(RAYON, RAYON, RAYON), paint=peint, maille=0.75)


def decrire():
    o = Objet('place_chat_tete', 'Tête du chat', image=512, voxel=0.0028, tris=3000, mode='fondu', lisse=True)
    k = dict(paint=peau)
    o.forme(E('crane', None, V(0.042, 0.056, 0), V(0.07, 0.062, 0.076), **k))
    o.forme(E('menton', None, V(0.096, 0.012, 0), V(0.02, 0.013, 0.018), **k))
    o.forme(E('nez_dos', None, V(0.1, 0.045, 0), V(0.024, 0.018, 0.015), **k))
    for s in (-1, 1):
        o.forme(E(f'joue{s}', None, V(0.058, 0.032, 0.042 * s), V(0.046, 0.034, 0.042), **k))
        o.forme(E(f'babine{s}', None, V(0.105, 0.0265, 0.0145 * s), V(0.0235, 0.0165, 0.0195), **k))
        a, b = oreille(s)
        o.forme(C(f'oreille{s}', None, a, b, 0.032, 0.008, plat=0.36, face=V(1, 0, 0.35 * s), **k))
    # Ce qui est trop fin pour fondre, ou doit rester net : les yeux, la truffe, la bouche, les moustaches.
    o.morceau('net', mode='assemble', lisse=True)
    for s in (-1, 1):
        o.forme(oeil(s), 'net')
        # La bouche suit la rondeur des babines : elle descend de la truffe, puis remonte vers la joue (un sourire).
        L = [V(0.105 + 0.0235 * np.sqrt(1 - ((y - 0.0265) / 0.0165) ** 2 - ((z - 0.0145) / 0.0195) ** 2), y, z * s)
             for y, z in ((0.031, 0.001), (0.0235, 0.001), (0.0185, 0.004), (0.0165, 0.009), (0.0168, 0.0145), (0.0192, 0.02), (0.0235, 0.0245))]
        for i in range(6):
            o.forme(C(f'bouche{s}{i}', None, L[i], L[i + 1], 0.0014, couleur='#6B3A28', maille=0.4), 'net')
        for i, dy in enumerate((0.012, 0.002, -0.009)):
            a = V(0.112, 0.0275 + dy * 0.45, 0.029 * s)
            m = a + V(-0.002, dy * 0.7, 0.034 * s)
            o.forme(C(f'moustache{s}{i}a', None, a, m, 0.0011, 0.0009, couleur='#FFFFFF', maille=0.4), 'net')
            o.forme(C(f'moustache{s}{i}b', None, m, m + V(-0.012, dy * 0.7 - 0.004, 0.03 * s), 0.0009, 0.0004, couleur='#FFFFFF', maille=0.4), 'net')
    o.forme(E('truffe', None, V(0.1245, 0.0375, 0), V(0.0075, 0.006, 0.0095), couleur='#D9776F', maille=0.5), 'net')
    o.accroche('paupieres', [*OEIL, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    return o
