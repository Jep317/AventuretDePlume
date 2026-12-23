# Le chien du port (courrier du jour, petit mot d6-1 : « un cheval et un chien sont arrivés au port ») : base
# commune rongeur.py (espèce 'chien'). Petit, vif, toujours content : fauve et blanc, oreilles brunes tombantes,
# une tache autour de l'œil ; marinière rouge, collier bleu et sa médaille. Look PROPOSÉ, à valider par Jérémie.
from personnages.rongeur import rongeur


def decrire(vrai=True):
    p = rongeur('chien', 'Le chien', vrai=vrai, espece='chien', gestes=('rire',), k=0.76, tete=1.1, ventre=0.86, main=0.82,
                aisance=dict(pencher_ecart=0.22, timide_pli=0.8, timide_ecart=0.27),
                museau=1.0, grands_yeux=1.08, sourire=0.9, sourcils=0.25, clochette=True,
                couleurs=dict(fur='#E3B273', furDark='#7A4A2A', cream='#FFF6E6', nose='#2E2426', pink='#FFF0DA', earIn='#8A5430',
                              pad='#C99A86', queue='#E3B273', oreille='#8A5430',
                              habit='#CF4A3E', habitDeep='#A8352C', motif='#FFF6E8', pantalon='#3E5A7A', collier='#2F6FB0', cloche='#E9BE4C',
                              iris='#3A2418', irisLight='#74492C'),
                tenue=dict(genre='pull', motif='rayures'))
    p.parole['rythme'] = 1.25
    return p
