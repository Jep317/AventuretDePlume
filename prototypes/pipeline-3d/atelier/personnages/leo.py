# Léo, l'aîné des enfants d'Augustin (environ 11 ans). Grand, mince, les jambes longues : il a poussé d'un coup.
# Sérieux et responsable, il veut être meunier comme son père : petit tablier fariné, manches retroussées,
# béret de laine. Le sourire retenu de celui qui se sent grand. Geste à lui : expliquer, l'index levé.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('leo', 'Léo', vrai=vrai, espece='mulot', gestes=('expliquer', 'applaudir'), k=0.64, main=0.72, tete=1.08, jambes=1.1, ventre=0.85, sourire=0.4, sourcils=0.0, sourcil_haut=(-0.004, -0.004),
                aisance=dict(pencher_bras=0.75, incliner=0.3, pencher_ecart=0.3),
                chapeau='beret',
                couleurs=dict(fur='#B97E4A', furDark='#875733', cream='#F6F0E6', nose='#D9848F',
                              habit='#D8C089', habitDeep='#B89A5E', pantalon='#6A4E36', piece='#A88B5E',
                              chapeau='#5E6E45', chapeauDeep='#46532F', queue='#9C6C48', queueDessous='#DDBFA6',
                              iris='#1E1410', irisLight='#3A2A20'),
                tenue=dict(genre='chemise', manches=0.2, tablier=True, farine=True))
    p.parole['rythme'] = 1.0
    return p
