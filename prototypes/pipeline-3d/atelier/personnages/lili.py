# Lili, la troisième (environ 7 ans). Rêveuse et timide : grandes oreilles, paupières un peu baissées, toujours
# une fleur sur l'oreille. Robe lavande à fleurettes et col blanc. Parle doucement.
# Geste à elle : timide, les mains jointes devant elle, la tête penchée, elle se tortille.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('lili', 'Lili', vrai=vrai, espece='mulot', gestes=('timide', 'applaudir'), k=0.5, main=0.6, tete=1.15, ventre=0.88, oreilles=1.15, paupiere=0.7, sourire=0.5, aisance=dict(pencher_ecart=0.2, timide_pli=0.8, timide_ecart=0.25), sourcils=0.35,
                chapeau='fleur',
                couleurs=dict(fur='#B07850', furDark='#7E5435', cream='#F6F0E6', nose='#DE8C98',
                              habit='#B9A3D9', habitDeep='#9580BF', motif='#FFFFFF', col='#FFFFFF',
                              chapeau='#F2C542', chapeauDeep='#E08A3A', queue='#966646', queueDessous='#DCBDA4',
                              iris='#2A1C14', irisLight='#5A3E2A'),
                tenue=dict(genre='robe', motif='fleurettes', col=True))
    p.parole['rythme'] = 0.85
    return p
