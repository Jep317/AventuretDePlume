# Le professeur Anatole, la marmotte de l'observatoire (nuit de tempête, lettre « à l'observatoire » ;
# station du baromètre à la halte) : base commune rongeur.py (espèce 'marmotte'). Un savant distrait qui
# dort beaucoup (une marmotte !) : paupières lourdes mais un reste de sourire, lunettes rondes cerclées,
# deux grandes incisives ; pelage brun-gris, museau et ventre plus clairs. Pull bleu nuit à rayures
# couleur d'étoile, col de chemise blanc, pantalon de velours, bonnet de nuit à pompon (il s'endort
# partout). Parle lentement. Gestes à lui : expliquer. Look PROPOSÉ, à valider par Jérémie.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('anatole', 'Professeur Anatole', vrai=vrai, espece='marmotte', gestes=('expliquer',), k=0.88, tete=1.0, ventre=1.0,
                museau=1.0, grands_yeux=0.95, paupiere=0.78, sourire=0.55, sourcils=0.3, lunettes=True,
                chapeau='bonnet_nuit',
                couleurs=dict(fur='#8E7258', furDark='#5B4636', cream='#D9C6A8', nose='#4A3830', pink='#C9A58F', earIn='#B98E78',
                              pad='#B48A76', queue='#5B4636',
                              habit='#2E3D6B', habitDeep='#22305A', motif='#E9D58A', col='#FFFFFF', pantalon='#6A5442',
                              chapeau='#2E3D6B', chapeauDeep='#E9D58A', monture='#3A2A1E',
                              iris='#3A2A1E', irisLight='#6A4E36'),
                tenue=dict(genre='pull', motif='rayures', col=True))
    p.parole['rythme'] = 0.8
    return p
