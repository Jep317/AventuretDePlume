# Le cheval du port (courrier du jour, petit mot d6-1 : « un cheval et un chien sont arrivés au port ») : base
# commune rongeur.py (espèce 'cheval'). Grand et fier : bai, liste blanche sur le nez, crinière et toupet crème ;
# pull bleu et écharpe jaune de voyageur. Look PROPOSÉ, à valider par Jérémie.
from personnages.rongeur import rongeur


def decrire(vrai=True):
    p = rongeur('cheval', 'Le cheval', vrai=vrai, espece='cheval', gestes=('applaudir',), k=1.02, tete=0.92, jambes=1.08, ventre=0.95,
                museau=1.06, grands_yeux=1.0, sourire=0.7, sourcils=0.2,
                couleurs=dict(fur='#A8643A', furDark='#6B3B20', cream='#E3BE9C', nose='#D9AE8C', pink='#7A4A2E', earIn='#E0AE92',
                              pad='#9A6847', criniere='#F0DCB4', sabot='#4A3428',
                              habit='#33628F', habitDeep='#254A6E', pantalon='#8A7A62', echarpe='#EBB43C', echarpeDeep='#C98F1E',
                              iris='#3E2618', irisLight='#7A4E2E'),
                tenue=dict(genre='pull', echarpe=True))
    p.parole['rythme'] = 1.0
    return p
