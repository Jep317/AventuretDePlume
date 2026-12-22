# Noisette, écureuil de la berge aux saules (pont, solution C) : base commune rongeur.py (espèce 'ecureuil').
# Inventeur avec Moka : « construire des choses qui flottent ou qui volent ». Pelage roux vif, ventre crème,
# salopette verte à bretelles, grosses lunettes d'aviateur relevées sur le front. Le plus fonceur des deux :
# grand sourire, un sourcil plus haut (l'air malin), parle vite. Gestes à lui : expliquer (« j'ai une idée ! »), hourra.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('noisette', 'Noisette', vrai=vrai, espece='ecureuil', gestes=('expliquer', 'hourra'), k=0.72, tete=1.05, sourire=0.8,
                sourcils=0.15, sourcil_haut=(0.006, 0.0), grands_yeux=1.05,
                chapeau='lunettes_aviateur',
                couleurs=dict(fur='#C8662E', furDark='#8E4220', cream='#F5E6CF', nose='#5A3424', pink='#C98F78', earIn='#E2957F',
                              habit='#5E8C4A', habitDeep='#F2E3B6', chapeauDeep='#B8862F', cuir='#6B4228', verre='#A9D4E3',
                              pad='#C77E6C', iris='#2A1A10', irisLight='#5A3A22'),
                tenue=dict(genre='salopette'))
    p.parole['rythme'] = 1.3
    return p
