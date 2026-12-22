# Le vieux meuble de la poste (lot MQ, chapitre « Là-haut », 22/12) : une vieille commode de bois sombre, usée, contre
# le mur de gauche, près du tableau d'enquête. Au matin, la deuxième lettre violette est par terre devant lui. Au
# chapitre du mystère, on le poussera (un passage dessous) : rien de cela ne se voit ici, pas de terre fraîche.
# Deux grands tiroirs et un petit, des poignées de fer, le bois éraflé, un pied un peu de travers, un napperon dessus.
# Origine au sol, au milieu ; le dos est vers -z (contre le mur), la face regarde +z. À la taille de Barnabé.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rz
from fabrique.ouvrage import Objet

LX, LZ, H = 0.27, 0.17, 0.72        # demi-largeur, demi-profondeur, hauteur du dessus


def decrire():
    o = Objet('qg_vieux_meuble', 'Vieux meuble de la poste (commode)', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6B4A30', fonce='#3F2A1A', clair='#8A6444', use='#9C7A58', fer='#4A4A4E', napperon='#EFE6D2',
                   dentelle='#DCCFB2')
    pied = 0.07
    caisse_h = H - pied - 0.02

    def caisse(P):
        col = np.tile(K['bois'], (len(P), 1))
        # le fil du bois, des éraflures claires, les coins usés
        col[np.sin(P[:, 1] * 140 + np.sin(P[:, 0] * 23) * 2) > 0.95] = K['fonce']
        col[(np.abs(np.sin(P[:, 0] * 41 + P[:, 1] * 77)) > 0.997)] = K['use']
        avant = P[:, 2] > LZ - 0.012
        # trois tiroirs : un petit en haut, deux grands
        y = P[:, 1]
        bords = [pied + 0.03, pied + 0.03 + 0.24, pied + 0.03 + 0.48, H - 0.03]
        joint = np.zeros(len(P), bool)
        for b in bords:
            joint |= np.abs(y - b) < 0.006
        joint |= (np.abs(np.abs(P[:, 0]) - (LX - 0.03)) < 0.005) & (y > bords[0]) & (y < bords[-1])
        col[avant & joint] = K['fonce']
        col[avant & ~joint & (y > bords[0]) & (y < bords[-1]) & (np.abs(P[:, 0]) < LX - 0.03)] = K['clair']
        return col
    o.forme(Bo('caisse', None, V(0, pied + caisse_h / 2, 0), V(LX, caisse_h / 2, LZ), paint=caisse, proxy='meuble', partie='meuble'))
    o.forme(Bo('dessus', None, V(0, H - 0.01, 0.005), V(LX + 0.015, 0.012, LZ + 0.012), couleur=K['fonce'], proxy='meuble', partie='meuble'))
    o.forme(Bo('plinthe', None, V(0, pied + 0.012, 0.004), V(LX + 0.008, 0.014, LZ + 0.006), couleur=K['fonce']))
    # Les pieds tournés ; celui de devant à droite un peu de travers (le meuble boite, c'est un vieux meuble).
    for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        x, z = sx * (LX - 0.03), sz * (LZ - 0.03)
        R = Rz(0.08) if (sx, sz) == (1, 1) else None
        o.forme(Cy(f'pied{i}', None, V(x, 0.0, z), V(x, pied, z), 0.022, 0.016, R=R, couleur=K['fonce'], cotes=10))
    # Les poignées de fer (deux par grand tiroir, une au petit).
    for y, xs in ((pied + 0.03 + 0.12, (-0.13, 0.13)), (pied + 0.03 + 0.36, (-0.13, 0.13)), (H - 0.03 - 0.1, (0.0,))):
        for j, x in enumerate(xs):
            o.forme(Bo(f'poignee_{y:.2f}_{j}', None, V(x, y, LZ + 0.008), V(0.03, 0.006, 0.006), couleur=K['fer']))
            o.forme(E(f'clou_{y:.2f}_{j}', None, V(x, y + 0.012, LZ + 0.004), V(0.006, 0.006, 0.004), couleur=K['fer'], maille=0.3))
    # Un napperon de dentelle sur le dessus, et un vieux bougeoir.

    def dentelle(P):
        col = np.tile(K['napperon'], (len(P), 1))
        col[(np.sin(P[:, 0] * 260) * np.sin(P[:, 2] * 260)) > 0.6] = K['dentelle']
        return col
    o.forme(Bo('napperon', None, V(0.03, H + 0.003, 0.01), V(0.16, 0.0015, 0.11), paint=dentelle))
    o.forme(Cy('bougeoir', None, V(-0.16, H + 0.002, -0.04), V(-0.16, H + 0.012, -0.04), 0.04, couleur=K['fer'], cotes=16))
    o.forme(Cy('bougie', None, V(-0.16, H + 0.012, -0.04), V(-0.16, H + 0.1, -0.04), 0.012, couleur=K['napperon'], cotes=10))
    o.appui('dessus', H + 0.012, 2 * LX, 2 * LZ)
    return o
