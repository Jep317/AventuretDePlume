# Une brebis de Gisèle qui boit à l'abreuvoir (24/12) : elle montre à quoi sert le bac. Même allure que le mouton du
# petit train (train_mouton) et que les brebis vues à la longue-vue (halte_alpage) : laine crème en boules, tête et pattes
# brunes. Décor sans os : la page la fait à peine bouger. Origine : au sol, entre ses pattes ; elle regarde +z, le cou
# tendu par-dessus le bord du bac (alpage_abreuvoir), le museau dans l'eau.
import numpy as np

from fabrique.base import C, Cy, E, Rx, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('alpage_brebis', 'La brebis qui boit', image=256, mode='assemble', lisse=True)
    K = o.couleurs(laine='#FBF4E6', laine_f='#E9DDC6', tete='#4A3B36', nez='#E79C93', blanc='#FFFFFF', noir='#1E1A1A', patte='#3B2F2B')
    o.forme(E('corps', None, V(0, 0.52, -0.05), V(0.25, 0.23, 0.36), couleur=K['laine'], maille=0.4, proxy='objet'))
    for i in range(34):
        a, h = i * 2.39996, 1 - 2 * (i + 0.5) / 34
        r = np.sqrt(1 - h * h)
        o.forme(E(f'laine{i}', None, V(0.21 * r * np.cos(a), 0.53 + 0.2 * h, -0.05 + 0.33 * r * np.sin(a)), V(0.115, 0.105, 0.115), couleur=K['laine'] if i % 3 else K['laine_f'], maille=0.4))
    for x in (-0.13, 0.13):
        for z in (-0.27, 0.17):
            o.forme(Cy(f'patte{x}{z}', None, V(x, 0, z), V(x, 0.36, z), 0.038, couleur=K['patte'], cotes=8))
    # le cou penché, puis la tête, le front vers nous et le museau vers l'eau
    o.forme(C('cou', None, V(0, 0.64, 0.24), V(0, 0.72, 0.5), 0.13, 0.1, couleur=K['laine'], maille=0.5))
    c, R = V(0, 0.67, 0.64), Rx(0.95)              # la tête penchée : son avant (+z) pointe vers le bas
    t = lambda x, y, z: c + R @ V(x, y, z)
    o.forme(E('tete', None, c, V(0.105, 0.11, 0.17), R=R, couleur=K['tete'], maille=0.6))
    o.forme(E('museau', None, t(0, -0.01, 0.15), V(0.07, 0.06, 0.05), R=R, couleur=K['nez'], maille=0.5))
    for k, (x, y, z) in enumerate(((-0.06, 0.1, -0.1), (0.0, 0.12, -0.08), (0.06, 0.1, -0.1), (0, 0.08, -0.14))):
        o.forme(E(f'toupet{k}', None, t(x, y, z), V(0.06, 0.055, 0.06), couleur=K['laine'], maille=0.4))
    for s in (-1, 1):
        o.forme(E(f'oreille{s}', None, t(s * 0.16, 0.03, -0.08), V(0.085, 0.028, 0.045), couleur=K['tete'], maille=0.5))
        o.forme(E(f'oeil{s}', None, t(s * 0.062, 0.085, 0.03), V(0.03, 0.018, 0.034), R=R, couleur=K['blanc'], maille=0.5))
        o.forme(E(f'pupille{s}', None, t(s * 0.062, 0.1, 0.04), V(0.014, 0.008, 0.017), R=R, couleur=K['noir'], maille=0.5))
    return o
