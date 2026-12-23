# L'âne du port (courrier du jour, petit mot d1-3 : « mardi, un âne arrive au port avec un sac ») : base commune
# rongeur.py (espèce 'ane'). Doux et un peu lent : gris souris, bout du nez et tour des yeux clairs, longues
# oreilles, crinière en brosse ; salopette verte et chemise de toile. Son sac n'est pas à lui (src/petits-mots.ts).
# Look PROPOSÉ, à valider par Jérémie.
from personnages.rongeur import rongeur


def decrire(vrai=True):
    p = rongeur('ane', 'L’âne', vrai=vrai, espece='ane', gestes=('expliquer',), k=0.92, tete=0.97, ventre=1.0,
                museau=1.0, grands_yeux=1.0, sourire=0.7, sourcils=0.3, paupiere=0.95,
                couleurs=dict(fur='#8F8C93', furDark='#5A565E', cream='#EFE8DD', nose='#DDD3C8', pink='#77727A', earIn='#D9B8AE',
                              pad='#9A959C', queue='#8F8C93', criniere='#453F45', sabot='#3E383C',
                              habit='#5F8152', habitDeep='#F0E2C4', couture='#F2C879',
                              iris='#4A3020', irisLight='#80583A'),
                tenue=dict(genre='salopette'))
    p.parole['rythme'] = 0.9
    return p
