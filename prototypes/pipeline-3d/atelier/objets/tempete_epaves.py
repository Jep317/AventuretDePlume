# Le barrage cédé, au matin (voies B, passe, C/D/E si le barrage n'a pas tenu, lot TH) : les fagots arrachés échoués
# en aval, sur les rochers et contre la berge, deux pieux cassés, des paquets de boue. Même origine que le barrage
# (repère du lieu décalé de BZ en z) ; la page montre en même temps un barrage plus bas (barrage.ts).
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._hutte import AVAL
from objets._tempete import BOUE

# (x, z depuis le barrage, lacet) : où les fagots sont venus s'échouer
FAGOTS = [(-1.3, 3.4, 0.3), (-1.0, 3.75, -0.5), (1.6, 7.9, 1.1), (2.25, 2.0, 1.4), (-2.3, 5.2, 0.15), (0.2, 1.1, 0.8), (-0.6, 10.7, -0.3)]


def decrire():
    o = Objet('tempete_epaves', 'Les fagots du barrage cédé, échoués en aval', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(saule='#8E8A55', saule2='#A49C62', lien='#C9AE72', pieu=hexton('bois', 1.2), casse=hexton('planche', 3.0), boue=BOUE[0])
    g = np.random.default_rng(17)
    y = AVAL + 0.02
    for i, (x, z, a) in enumerate(FAGOTS):
        u = V(np.cos(a), 0, np.sin(a)) * 0.45
        for k in range(4):
            d = V(g.uniform(-0.05, 0.05), 0.04 * (k // 2), g.uniform(-0.06, 0.06))
            o.forme(C(f'fagot{i}_{k}', None, V(x, y + 0.04, z) - u + d, V(x, y + 0.05, z) + u + d, 0.04, couleur=K['saule'] if k % 2 else K['saule2'], maille=0.3))
        o.forme(C(f'lien{i}', None, V(x, y + 0.02, z) - V(0, 0, 0.0), V(x, y + 0.13, z), 0.05, couleur=K['lien'], maille=0.3))
    for i, (x, z) in enumerate(((-0.4, 0.5), (0.9, 0.55))):
        o.forme(C(f'pieu{i}', None, V(x, AVAL - 0.2, z), V(x + 0.05, AVAL + 0.3, z + 0.08), 0.035, couleur=K['pieu'], maille=0.3))
        o.forme(E(f'pieu{i}_casse', None, V(x + 0.05, AVAL + 0.31, z + 0.08), V(0.03, 0.03, 0.03), couleur=K['casse'], maille=0.3))
    for i in range(5):
        o.forme(E(f'boue{i}', None, V(g.uniform(-2.2, 2.2), y, g.uniform(0.6, 4)), V(0.25, 0.04, 0.18), couleur=K['boue'], maille=0.4))
    return o
