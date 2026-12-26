# Décor du quai : un réverbère de fonte verte avec sa lanterne. Origine au pied.
from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet

H = 1.3


def decrire():
    o = Objet('quai_reverbere', 'Réverbère', image=256, mode='assemble', lisse=False)
    K = o.couleurs(fonte='#2F5A4C', clair='#3F7363', verre='#FCE9A8', flamme='#F7C548')
    o.forme(Cy('socle', None, V(0, 0, 0), V(0, 0.1, 0), 0.07, 0.05, couleur=K['fonte'], cotes=12))
    o.forme(Cy('fut', None, V(0, 0.1, 0), V(0, H, 0), 0.028, 0.02, couleur=K['fonte'], cotes=12))
    o.forme(Cy('bague', None, V(0, 0.35, 0), V(0, 0.38, 0), 0.036, couleur=K['clair'], cotes=12))
    o.forme(Cy('lanterne_bas', None, V(0, H, 0), V(0, H + 0.03, 0), 0.04, 0.07, couleur=K['fonte'], cotes=8))
    o.forme(Cy('verre', None, V(0, H + 0.03, 0), V(0, H + 0.17, 0), 0.06, 0.075, couleur=K['verre'], cotes=8))
    o.forme(E('flamme', None, V(0, H + 0.09, 0), V(0.02, 0.035, 0.02), couleur=K['flamme'], maille=0.3))
    o.forme(Cy('chapeau', None, V(0, H + 0.17, 0), V(0, H + 0.26, 0), 0.095, 0.01, couleur=K['fonte'], cotes=8))
    o.forme(E('pomme', None, V(0, H + 0.27, 0), V(0.018, 0.018, 0.018), couleur=K['clair'], maille=0.3))
    for i, (dx, dz) in enumerate(((0.07, 0), (-0.07, 0), (0, 0.07), (0, -0.07))):
        o.forme(Bo(f'montant{i}', None, V(dx * 0.95, H + 0.1, dz * 0.95), V(0.006, 0.07, 0.006), couleur=K['fonte']))
    return o
