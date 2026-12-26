# Place vivante : les pattes avant du chat roux (accrochées au poitrail, accroche « pattes »). Couché, elles sont allongées
# devant lui, le haut caché dans le poitrail ; quand il s'assoit, la page les tourne vers le bas et les fait sortir
# (src/chat.ts) : rien ne s'étire. Origine à l'épaule ; elles partent vers +x. Chaussettes crème, trois doigts dessinés.
import numpy as np

from fabrique.base import C, E, V, hexa, poil_sur
from fabrique.ouvrage import Objet
from objets.place_chat import CREME, ROUX, doux, meler


def peinture(P):
    col = poil_sur(np.tile(hexa(ROUX), (len(P), 1)), P, pas=0.0035, force=0.13, axe=(1, 0, 0))
    col = meler(col, CREME, doux(P[:, 0], 0.012, 0.03) * 0.94)
    z = np.abs(P[:, 2]) - 0.045
    for d in (-0.0085, 0.0085):
        col = meler(col, '#B98A62', (1 - doux(np.abs(z - d), 0.0008, 0.0022)) * doux(P[:, 0], 0.096, 0.101))
    return col


def decrire():
    o = Objet('place_chat_pattes', 'Pattes du chat', image=256, voxel=0.003, mode='fondu', lisse=True)
    o.morceaux.clear()
    for s in (-1, 1):
        m = f'patte{s}'
        o.morceau(m, tris=420)
        o.forme(C(f'{m}h', None, V(-0.085, 0.004, 0.036 * s), V(0.075, -0.015, 0.045 * s), 0.024, 0.021, paint=peinture), m)
        o.forme(E(f'{m}p', None, V(0.088, -0.0155, 0.045 * s), V(0.029, 0.0195, 0.0255), paint=peinture), m)
    return o
