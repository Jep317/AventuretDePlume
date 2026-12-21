# Le crochet de la corde-guide (lot RG) : un gros crochet de fer planté dans un piquet de bois calé dans la roche.
# À l'entrée, un rouleau de corde y pend (grottes_rouleau, accroche « rouleau ») ; à la sortie du haut (galerie), la
# corde déroulée y est nouée (la page tire la corde jusqu'à l'accroche « noeud »). Le même objet sert aux deux bouts.
# Origine : au pied du piquet ; le crochet sort vers +z.
from fabrique.base import Bo, C, Cy, E, T, V, Rx
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('grottes_crochet', 'Le crochet de la corde-guide', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6B5236', bois2='#55412B', fer='#3D4148', rouille='#7A4E32', pierre='#8E877B')
    o.forme(Cy('piquet', None, V(0, 0, 0), V(0, 0.95, 0), 0.05, 0.045, cotes=8, couleur=K['bois'], proxy='meuble'))
    o.forme(E('cale', None, V(0, 0.05, 0), V(0.14, 0.08, 0.12), couleur=K['pierre'], maille=0.3))
    o.forme(Bo('frette', None, V(0, 0.86, 0), V(0.052, 0.02, 0.052), couleur=K['fer']))
    # le crochet : une tige qui sort, puis un demi-anneau qui remonte
    o.forme(C('tige', None, V(0, 0.82, 0.03), V(0, 0.82, 0.12), 0.01, couleur=K['fer']))
    o.forme(T('boucle', None, V(0, 0.86, 0.14), 0.04, 0.009, R=Rx(1.5708), couleur=K['rouille']))
    o.accroche('rouleau', (0, 0.83, 0.15), normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('noeud', (0, 0.83, 0.15), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('crochet', (0, 0.75, 0.1), (0.12, 0.2, 0.12))
    return o
