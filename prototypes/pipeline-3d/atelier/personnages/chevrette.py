# Chevrette, la petite de Gisèle (nuit de tempête : elle s'échappe, on la voit au loin à la longue-vue,
# on la retrouve au sommet) : base commune rongeur.py (espèce 'chevre'), en chevreau. Toute petite,
# grosse tête, museau court, grands yeux, deux petits boutons de cornes ; même robe chamoisée que sa mère,
# plus claire ; robe courte rouge coquelicot à pois blancs (visible de loin sur l'alpage), collier bleu et clochette dorée (on la repère de
# loin). Vive et rieuse. Gestes à elle : hourra, rire. Look PROPOSÉ, à valider par Jérémie.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('chevrette', 'Chevrette', vrai=vrai, espece='chevre', gestes=('hourra', 'rire'), k=0.62, main=0.72,
                aisance=dict(pencher_ecart=0.2, timide_pli=0.8, timide_ecart=0.25), tete=1.18, jambes=0.95, ventre=0.86,
                museau=0.8, grands_yeux=1.12, sourire=0.8, sourcils=0.2, oreilles=0.9, cornes=0.35, clochette=True,
                couleurs=dict(fur='#C99863', furDark='#6E4C33', cream='#F7EEDF', nose='#5A463D', pink='#E2C6A6', earIn='#EDC1A8',
                              pad='#D2AE8C', queue='#7A5A40',
                              habit='#D8423A', habitDeep='#B02E28', collier='#3E6FB0', motif='#FFFFFF', col='#FFFFFF',
                              iris='#6B4A1E', irisLight='#A57A35'),
                tenue=dict(genre='robe', motif='pois'))
    p.parole['rythme'] = 1.3
    return p
