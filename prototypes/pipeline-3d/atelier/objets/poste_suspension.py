# La suspension verte de la poste : un fil depuis le plafond (1,9 m), un abat-jour, l'ampoule.
# Origine au sol, à l'aplomb de la lampe (la page peut la balancer autour du haut du fil).
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
from objets._poste import grossir

HAUT, BAS = 1.9, 1.5


def decrire():
    o = Objet('poste_suspension', 'Suspension verte', image=256, mode='assemble', lisse=True)
    K = o.couleurs(fil='#3A2A1E', vert='#3F8A5A', fonce='#2C6242', ampoule='#FFF1B0', laiton='#C9A040')
    o.forme(C('fil', None, V(0, HAUT, 0), V(0, BAS + 0.08, 0), 0.004, couleur=K['fil']))
    o.forme(C('douille', None, V(0, BAS + 0.09, 0), V(0, BAS + 0.05, 0), 0.016, couleur=K['laiton']))
    o.forme(E('abat_jour', None, V(0, BAS + 0.02, 0), V(0.16, 0.055, 0.16), couleur=K['vert']))
    o.forme(E('dessous', None, V(0, BAS - 0.012, 0), V(0.14, 0.02, 0.14), couleur=K['fonce']))
    o.forme(E('ampoule', None, V(0, BAS - 0.03, 0), V(0.035, 0.03, 0.035), couleur=K['ampoule']))
    grossir(o)
    return o
