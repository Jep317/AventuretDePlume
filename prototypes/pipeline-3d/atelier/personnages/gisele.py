# Gisèle, la chèvre de l'alpage (nuit de tempête, lettre « à l'alpage ») : base commune rongeur.py
# (espèce 'chevre' : la base du petit mammifère debout). Une montagnarde franche et chaleureuse, qui
# fait le fromage là-haut. Robe chamoisée (brun-roux, raie sombre, ventre et museau clairs), belles cornes
# annelées, barbiche claire ; robe vert sapin à petits carreaux, tablier de toile, foulard rouge noué
# derrière la tête. Gestes à elle : expliquer. Look PROPOSÉ, à valider par Jérémie.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('gisele', 'Gisèle', vrai=vrai, espece='chevre', gestes=('expliquer', 'applaudir'), k=0.92, tete=0.95, ventre=1.0,
                museau=1.0, grands_yeux=0.95, sourire=0.6, sourcils=0.25, cornes=1.0, barbiche=True,
                chapeau='bandeau',
                couleurs=dict(fur='#B5824F', furDark='#5A3D2A', cream='#F1E4CF', nose='#4E3B33', pink='#D9BFA0', earIn='#E3B9A0',
                              pad='#C9A584', queue='#6A4A33',
                              habit='#3F6B4A', habitDeep='#2C5036', motif='#5C8A66', col='#F5EEDD',
                              chapeau='#C8373B', chapeauDeep='#9E2629',
                              iris='#6B4A1E', irisLight='#A57A35'),
                tenue=dict(genre='robe', motif='carreaux', longue=True, manches=0.2, tablier=True))
    p.parole['rythme'] = 1.0
    return p
