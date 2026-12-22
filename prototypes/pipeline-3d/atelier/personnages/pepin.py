# Pépin, le hérisson de la forêt des Murmures (chapitre « Là-haut », lot PP) : base commune rongeur.py
# (espèce 'herisson'). Petit, timide, poète et musicien : on l'entend jouer de sa petite flûte de bois avant
# de le voir, et il se met en boule dès qu'on approche. Piquants brun châtaigne aux pointes crème, visage et
# ventre beige clair, truffe noire brillante, joues roses ; pull tricoté bleu ardoise (le bleu de l'encre de
# ses poèmes, sans le dire). Gestes à lui : timide, jouer de la flûte, se cacher (en boule, puis il file).
# Look PROPOSÉ, à valider par Jérémie.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('pepin', 'Pépin', vrai=vrai, espece='herisson', gestes=('timide', 'flute', 'cacher'), k=0.62, main=0.72,
                aisance=dict(pencher_ecart=0.42, timide_pli=0.8, timide_ecart=0.25, derriere=0.4), tete=1.15, jambes=0.95, ventre=0.86,
                museau=0.85, grands_yeux=1.1, sourire=0.55, sourcils=0.3, oreilles=1.0, outil='flute',
                couleurs=dict(fur='#B48A66', furDark='#5A3E2C', cream='#F3E4CC', nose='#231915', pink='#E9A9A0', earIn='#E6B3A2',
                              pad='#C9A285', piquant='#6A4630', piquantBout='#E8D6B4', bois='#B07A44',
                              habit='#56739A', habitDeep='#3F5A7E', iris='#2A1A10', irisLight='#5A3A22'),
                tenue=dict(genre='pull'))
    p.parole['rythme'] = 0.95
    p.repos_bras['pli'] = 0.72         # la main qui tient la flûte, fermée, passe un peu devant la cuisse
    return p
