# Le tube de la longue-vue de la halte (lot RE) : laiton et cuir, trois tirages, un pare-soleil. Il s'accroche
# sur la tête du pied (halte_longue_vue, accroche « tete ») ; son axe est -z (l'objectif vers -z, l'oculaire
# vers +z), son origine est le pivot. La page le tourne vers ce qu'on regarde (src/regarder.ts, viser).
from fabrique.base import Cy, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('halte_longue_vue_tube', 'Tube de la longue-vue', image=256, mode='assemble', lisse=False)
    K = o.couleurs(laiton='#D2A845', cuir='#6B3F24', verre='#9CC7DA', noir='#26282B')
    o.forme(Cy('oculaire', None, V(0, 0, 0.2), V(0, 0, 0.12), 0.018, couleur=K['laiton'], cotes=12))
    o.forme(Cy('tirage1', None, V(0, 0, 0.12), V(0, 0, 0.02), 0.024, couleur=K['laiton'], cotes=14))
    o.forme(Cy('cuir', None, V(0, 0, 0.03), V(0, 0, -0.2), 0.032, couleur=K['cuir'], cotes=14))
    o.forme(Cy('bague', None, V(0, 0, -0.2), V(0, 0, -0.23), 0.036, couleur=K['laiton'], cotes=14))
    o.forme(Cy('objectif', None, V(0, 0, -0.23), V(0, 0, -0.36), 0.04, 0.044, couleur=K['laiton'], cotes=14))
    o.forme(Cy('verre', None, V(0, 0, -0.355), V(0, 0, -0.362), 0.036, couleur=K['verre'], cotes=14))
    o.forme(Cy('lentille', None, V(0, 0, 0.199), V(0, 0, 0.203), 0.012, couleur=K['noir'], cotes=10))
    return o
