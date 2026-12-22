# Lola, la deuxième (environ 9 ans). Casse-cou et sportive : elle court, grimpe, saute. Salopette rouge en short,
# casquette à l'envers, taches de rousseur, un pansement au genou. Grand sourire, parle vite.
# Geste à elle : « hourra », elle se ramasse puis lève le poing.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('lola', 'Lola', vrai=vrai, espece='mulot', gestes=('hourra', 'applaudir'), k=0.56, main=0.66, tete=1.12, jambes=1.08, ventre=0.88, sourire=0.9, aisance=dict(pencher_ecart=0.25), grands_yeux=1.05, sourcils=0.1,
                chapeau='casquette_envers',
                couleurs=dict(fur='#C98A50', furDark='#93603A', cream='#F7F1E6', nose='#E08A95',
                              habit='#C8443A', habitDeep='#F1ECDF', chapeau='#2F6DB5', chapeauDeep='#24528A',
                              queue='#A87450', queueDessous='#E3C6AC', iris='#24170F', irisLight='#4A3322'),
                tenue=dict(genre='salopette', court=True, taches=True, pansement=True))
    p.parole['rythme'] = 1.3
    return p
