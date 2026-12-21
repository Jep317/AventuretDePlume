# Décor du quai : une bitte d'amarrage en fonte, une amarre qui part vers l'eau, un rouleau de corde.
# Origine au pied de la bitte, sur le quai (y = 0) ; l'amarre descend vers -z (le bord du quai).
from fabrique.base import C, Cy, E, T, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('quai_bitte', 'Bitte et cordage', image=256, mode='assemble', lisse=False)
    K = o.couleurs(fer='#3D4148', rouille='#6B4A3A', corde='#D8BE86', ombre='#B79B66')
    o.forme(Cy('fut', None, V(0, 0, 0), V(0, 0.16, 0), 0.06, 0.05, couleur=K['fer']))
    o.forme(E('chapeau', None, V(0, 0.17, 0), V(0.085, 0.035, 0.085), couleur=K['fer'], maille=0.4))
    o.forme(Cy('socle', None, V(0, 0, 0), V(0, 0.02, 0), 0.085, couleur=K['rouille']))
    # L'amarre : deux tours autour du fût, puis elle part vers l'eau.
    for i, h in enumerate((0.07, 0.1)):
        o.forme(T(f'tour{i}', None, V(0, h, 0), 0.06, 0.013, couleur=K['corde'], maille=0.35))
    o.forme(C('amarre', None, V(0, 0.09, -0.06), V(0.05, 0.02, -0.32), 0.012, couleur=K['corde'], maille=0.35))
    # Le rouleau de corde à côté.
    for i, (r, h) in enumerate(((0.1, 0.014), (0.085, 0.038), (0.065, 0.06))):
        o.forme(T(f'rouleau{i}', None, V(0.24, h, 0.08), r, 0.016, couleur=K['corde'] if i % 2 == 0 else K['ombre'], maille=0.35))
    return o
