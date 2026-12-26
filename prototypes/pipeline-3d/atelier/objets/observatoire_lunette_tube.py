# Le tube de la grande lunette (lot MO) : long tube de laiton et de bois peint, pare-soleil, chercheur. Il s'accroche
# sur la tête du pied (observatoire_lunette, accroche « tete ») ; son axe est -z (l'objectif vers -z, l'oculaire vers
# +z), son origine est le pivot. La page le tourne vers ce qu'on regarde (src/regarder.ts, viser).
from fabrique.base import Cy, V
from fabrique.ouvrage import Objet

AVANT = 1.25               # l'objectif, devant le pivot
ARRIERE = 0.42             # l'oculaire, derrière


def decrire():
    o = Objet('observatoire_lunette_tube', 'Tube de la grande lunette', image=256, mode='assemble', lisse=False)
    K = o.couleurs(laiton='#D2A845', peint='#2F5F7E', verre='#9CC7DA', noir='#26282B')
    o.forme(Cy('oculaire', None, V(0, 0, ARRIERE), V(0, 0, ARRIERE - 0.1), 0.025, couleur=K['laiton'], cotes=12))
    o.forme(Cy('arriere', None, V(0, 0, ARRIERE - 0.1), V(0, 0, 0.1), 0.06, 0.08, couleur=K['laiton'], cotes=16))
    o.forme(Cy('collier', None, V(0, 0, 0.1), V(0, 0, -0.1), 0.1, couleur=K['laiton'], cotes=16))
    o.forme(Cy('tube', None, V(0, 0, -0.1), V(0, 0, -AVANT + 0.2), 0.085, 0.095, couleur=K['peint'], cotes=16))
    o.forme(Cy('pare_soleil', None, V(0, 0, -AVANT + 0.2), V(0, 0, -AVANT), 0.11, 0.115, couleur=K['laiton'], cotes=16))
    o.forme(Cy('verre', None, V(0, 0, -AVANT + 0.06), V(0, 0, -AVANT + 0.05), 0.09, couleur=K['verre'], cotes=16))
    o.forme(Cy('chercheur', None, V(0.0, 0.14, 0.05), V(0.0, 0.14, -0.4), 0.025, couleur=K['laiton'], cotes=10))
    for z in (0.0, -0.3):
        o.forme(Cy(f'pied_ch{z}', None, V(0, 0.09, z), V(0, 0.13, z), 0.008, couleur=K['laiton'], cotes=6))
    o.forme(Cy('lentille', None, V(0, 0, ARRIERE + 0.002), V(0, 0, ARRIERE - 0.002), 0.016, couleur=K['noir'], cotes=10))
    return o
