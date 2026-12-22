# Mamie Bérénice, la taupe des grottes (pont, solution D ; le mystère des lettres) : base commune rongeur.py
# (espèce 'taupe'). « Douce, mystérieuse, parle des sons » ; elle n'a pas ses lunettes : elle tâte, elle écoute.
# Poil de velours gris-noir, long museau rose, tout petits yeux doux, grandes mains roses aux griffes claires ;
# robe bleu nuit à fleurettes jusqu'aux genoux, manches longues, châle violet tricoté (la couleur des lettres
# sans signature, un indice discret), petit chignon gris piqué de deux aiguilles. Parle lentement.
# Geste à elle : écouter, la main en cornet.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('berenice', 'Mamie Bérénice', vrai=vrai, bouche=dict(y=0.05, largeur=0.8, voile=0.2, levre='nose'), espece='taupe', gestes=('ecouter',), k=0.8, tete=1.0, ventre=1.0,
                main=0.92, grands_yeux=0.8, paupiere=0.95, museau=1.15, sourire=0.6, sourcils=0.3,
                chapeau='chignon',
                couleurs=dict(fur='#615D69', furDark='#3E3B44', cream='#6C6874', nose='#E9909E', pink='#EFA7B0', earIn='#5A5660',
                              pad='#E08E9A', griffe='#F4EBDD', queue='#E7A2AC',
                              habit='#2F4170', habitDeep='#223258', motif='#E9D9A8', col='#F2EBDD', chapeau='#D9A441',
                              echarpe='#7E4FA0', echarpeDeep='#5D3680', cheveux='#CFCBD2', bois='#8A5A34',
                              iris='#3A2D3E', irisLight='#6A5470'),
                tenue=dict(genre='robe', motif='fleurettes', longue=True, manches=0.27, chale=True))
    p.parole['rythme'] = 0.8
    return p
