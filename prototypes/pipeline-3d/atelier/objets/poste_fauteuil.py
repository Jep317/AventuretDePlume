# Le fauteuil rouge de la poste, à la taille de Barnabé : assise, dossier et accoudoirs rembourrés,
# pieds de bois. Origine au sol, au milieu ; il regarde vers +z.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
from objets._poste import grossir


def decrire():
    o = Objet('poste_fauteuil', 'Fauteuil rouge', image=256, mode='assemble', lisse=True)
    K = o.couleurs(rouge='#B8432F', clair='#D9654B', bois='#6E4A2E', bouton='#E3C27A')
    for i, (x, z) in enumerate(((-0.2, -0.18), (0.2, -0.18), (-0.2, 0.18), (0.2, 0.18))):
        o.forme(C(f'pied{i}', None, V(x, 0.0 + 0.012, z), V(x, 0.1, z), 0.018, 0.022, couleur=K['bois']))
    o.forme(E('assise', None, V(0, 0.19, 0.02), V(0.27, 0.1, 0.24), couleur=K['rouge'], proxy='meuble', partie='meuble'))
    o.forme(E('coussin', None, V(0, 0.27, 0.04), V(0.2, 0.05, 0.18), couleur=K['clair']))
    o.forme(E('dossier', None, V(0, 0.45, -0.19), V(0.27, 0.3, 0.09), couleur=K['rouge'], proxy='meuble', partie='meuble'))
    for i, x in enumerate((-0.25, 0.25)):
        o.forme(C(f'accoudoir{i}', None, V(x, 0.3, -0.16), V(x, 0.3, 0.2), 0.07, couleur=K['rouge']))
    for i, x in enumerate((-0.12, 0.0, 0.12)):
        o.forme(E(f'capiton{i}', None, V(x, 0.5, -0.1), V(0.012, 0.012, 0.008), couleur=K['bouton']))
    grossir(o)
    return o
