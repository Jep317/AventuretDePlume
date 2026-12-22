# Augustin, le mulot meunier du moulin (pont du moulin) : même base que les souris et les loirs (rongeur.py).
# Pelage roux, ventre blanc ; chemise bleu-gris aux manches retroussées, pantalon de velours brun,
# tablier de toile enfariné, bonnet de meunier, petit marteau dans la poche. Inquiet et précis :
# sourcils un peu relevés au milieu, mais un reste de sourire (visage aimable).
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('augustin', 'Augustin', vrai=vrai, espece='mulot', k=0.84, chapeau='bonnet_meunier', outil='marteau',
                couleurs=dict(fur='#B97E4A', furDark='#875733', cream='#F6F0E6', nose='#D9848F',
                              habit='#7F97AF', habitDeep='#5F7690', motif='#93A9BF', pantalon='#6A4E36', piece='#A88B5E',
                              chapeau='#F1ECE2', chapeauDeep='#D6CCBB', queue='#9C6C48', queueDessous='#DDBFA6',
                              iris='#1E1410', irisLight='#3A2A20'),
                tenue=dict(genre='chemise', motif='rayures', manches=0.2, tablier=True, farine=True))
    p.parole['rythme'] = 1.1                 # vif, un peu pressé quand il s'inquiète
    p.gestes = list(getattr(p, 'gestes', ())) + ['eternuer']   # gags sans paroles (mouvements.py, gags() ; src/gags.ts)
    return p
