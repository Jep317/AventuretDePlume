# Lino, le quatrième (environ 5 ans). Farceur et gourmand : petit et rond, un épi sur la tête, une trace de
# confiture au coin de la bouche, pull rayé vert et jaune. Toujours un sourire en coin.
# Geste à lui : rire, plié en deux, les mains devant le ventre.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('lino', 'Lino', vrai=vrai, espece='mulot', gestes=('rire', 'applaudir'), k=0.44, main=0.54, tete=1.2, jambes=0.92, sourire=0.9, aisance=dict(accroupi=0.26), sourcils=0.05, sourcil_haut=(0.012, -0.002), museau=0.95,
                chapeau='epi',
                couleurs=dict(fur='#BC8047', furDark='#8A5A33', cream='#F6F0E6', nose='#DE8590',
                              habit='#5E9E5A', habitDeep='#3F7A3E', motif='#E8D36A', pantalon='#55688A', piece='#8EA0C0',
                              queue='#9C6C48', queueDessous='#DDBFA6', iris='#1E1410', irisLight='#3A2A20'),
                tenue=dict(genre='pull', motif='rayures', confiture=True))
    p.parole['rythme'] = 1.2
    return p
