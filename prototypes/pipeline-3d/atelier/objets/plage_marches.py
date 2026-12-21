# Le départ du chemin qui monte de la plage est à la lisière de la forêt (lot RP) : quatre marches de rondins
# tenues par des piquets, dans la pente. Origine au pied de la première marche ; on monte vers -z, 16 cm par
# marche tous les 34 cm. Aucun texte.
from fabrique.base import C, Cy, V
from fabrique.ouvrage import Objet

N, PAS, H, DEMI = 4, 0.34, 0.16, 0.42


def decrire():
    o = Objet('plage_marches', 'Marches du chemin', image=128, mode='assemble', lisse=False)
    K = o.couleurs(rondin='#7A5A3A', piquet='#5E4430')
    for k in range(N):
        z, y = -k * PAS, k * H + 0.06
        o.forme(C(f'rondin{k}', None, V(-DEMI, y, z), V(DEMI, y, z), 0.06, couleur=K['rondin'], maille=0.4))
        for j, x in enumerate((-DEMI + 0.05, DEMI - 0.05)):
            o.forme(Cy(f'piquet{k}_{j}', None, V(x, y - 0.35, z + 0.08), V(x, y + 0.05, z + 0.08), 0.022, couleur=K['piquet'], cotes=6))
    return o
