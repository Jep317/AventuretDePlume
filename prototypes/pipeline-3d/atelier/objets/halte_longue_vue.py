# La halte de la rive est (lot RE) : la longue-vue, au bout est du quai, tournée vers la montagne (geste commun
# « regarder au loin », src/regarder.ts). Le pied : un fût de fonte sur trois pattes, à la taille de Plume
# (l'oculaire à 0,62 m du plancher : ses yeux sont à 0,7 m). Le tube (halte_longue_vue_tube) s'accroche sur
# la tête (accroche « tete ») et la page l'oriente vers ce qu'on regarde. Origine au pied ; zone « oculaire ».
from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet
import numpy as np

TETE = 0.56


def decrire():
    o = Objet('halte_longue_vue', 'Pied de la longue-vue', image=256, mode='assemble', lisse=False)
    K = o.couleurs(fonte='#2F4A3E', laiton='#C9A040')
    for i in range(3):
        a = i * 2 * np.pi / 3 + 0.4
        o.forme(Cy(f'patte{i}', None, V(0, 0.18, 0), V(0.2 * np.cos(a), 0.0, 0.2 * np.sin(a)), 0.016, couleur=K['fonte'], cotes=8))
    o.forme(Cy('fut', None, V(0, 0.16, 0), V(0, TETE - 0.03, 0), 0.025, 0.02, couleur=K['fonte'], cotes=10))
    o.forme(Cy('bague', None, V(0, 0.16, 0), V(0, 0.2, 0), 0.04, couleur=K['laiton'], cotes=12))
    o.forme(E('rotule', None, V(0, TETE, 0), V(0.035, 0.035, 0.035), couleur=K['laiton'], maille=0.4))
    o.accroche('tete', [0, TETE, 0], normale=[0, 1, 0], haut=[0, 0, -1])
    o.zone('oculaire', [0, TETE, 0.1], [0.12, 0.1, 0.14])
    return o
