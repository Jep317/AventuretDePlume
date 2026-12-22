# Lulu, la petite dernière (environ 2 ans). Toute petite, très grosse tête, jambes courtes : elle marche encore
# en se dandinant. Grenouillère jaune, bavoir au petit cœur, nœud rose. Rit de tout.
# Geste à elle : applaudir (le geste est commun : tous les enfants applaudissent quand le pont est réparé).
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('lulu', 'Lulu', vrai=vrai, espece='mulot', gestes=('applaudir', 'rire'), k=0.36, main=0.45, tete=1.3, jambes=0.88, oreilles=1.1, sourire=0.8,
                aisance=dict(accroupi=0.22), museau=0.8, grands_yeux=1.12, sourcils=0.25,
                chapeau='noeud',
                couleurs=dict(fur='#C4895A', furDark='#93643F', cream='#F8F2E8', nose='#E8919C',
                              habit='#F3D46B', habitDeep='#E0B53E', col='#FFFFFF', chapeau='#F28AA0', chapeauDeep='#D9637D',
                              queue='#A87450', queueDessous='#E3C6AC', iris='#24170F', irisLight='#4A3322'),
                tenue=dict(genre='grenouillere', bavoir=True))
    p.parole['rythme'] = 1.0
    p.gestes = list(getattr(p, 'gestes', ())) + ['eternuer']   # gags sans paroles (mouvements.py, gags() ; src/gags.ts)
    return p
