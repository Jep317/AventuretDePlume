# Le fauteuil rouge de la poste, à la taille de Barnabé assis : assise basse et profonde (son ventre rond s'y
# cale), dossier et accoudoirs rembourrés, pieds de bois courts. Origine au sol, au milieu ; il regarde vers +z.
# Il déclare sa place assise (`assis`) : le jeu y pose le personnage, le bassin sur le coussin (Personnage.asseoir).
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
from objets._poste import grossir

ASSISE = 0.175            # le dessus du coussin : bas, pour que ses courtes cuisses restent à plat et ses pieds au sol
LX = 0.47                 # le milieu des accoudoirs : ses bras pendent entre eux sans les toucher (ventre : 0,48 m)


def decrire():
    o = Objet('poste_fauteuil', 'Fauteuil rouge', image=256, mode='assemble', lisse=True)
    K = o.couleurs(rouge='#B8432F', clair='#D9654B', bois='#6E4A2E', bouton='#E3C27A')
    for i, (x, z) in enumerate(((-0.44, -0.32), (0.44, -0.32), (-0.44, 0.06), (0.44, 0.06))):
        o.forme(C(f'pied{i}', None, V(x, 0.01, z), V(x, 0.05, z), 0.02, 0.024, couleur=K['bois']))
    # L'assise s'arrête avant les genoux : les jambes pendent devant elle.
    o.forme(E('assise', None, V(0, 0.095, -0.1), V(0.5, 0.055, 0.19), couleur=K['rouge'], proxy='meuble', partie='meuble'))
    o.forme(E('coussin', None, V(0, 0.15, -0.09), V(0.38, 0.026, 0.16), couleur=K['clair']))
    o.forme(E('dossier', None, V(0, 0.48, -0.36), V(0.52, 0.4, 0.11), couleur=K['rouge'], proxy='meuble', partie='meuble'))
    for i, x in enumerate((-LX, LX)):
        o.forme(C(f'accoudoir{i}', None, V(x, 0.24, -0.3), V(x, 0.24, 0.06), 0.055, couleur=K['rouge'], proxy='meuble', partie='meuble'))
        o.forme(E(f'flanc{i}', None, V(x, 0.14, -0.12), V(0.05, 0.09, 0.19), couleur=K['rouge']))
    for i, x in enumerate((-0.2, 0.0, 0.2)):
        o.forme(E(f'capiton{i}', None, V(x, 0.62, -0.255), V(0.014, 0.014, 0.008), couleur=K['bouton']))
    o.appui('assise', hauteur=ASSISE, largeur=0.76, profondeur=0.3, centre=(0, -0.1))
    o.place('assis', (0.0, 0.0), 0.0, assise=ASSISE)
    grossir(o)
    return o
