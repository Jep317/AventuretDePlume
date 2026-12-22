# Farce de la rivière (lot F3) : une grenouille verte assise sur un nénuphar. Quand on la touche, elle saute dans
# l'eau (plouf) et revient. Origine sous ses pattes ; elle regarde +z (vers où elle saute).
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('berge_grenouille', 'Une grenouille', image=128, mode='assemble', lisse=True)
    K = o.couleurs(dos='#5E9E3C', tache='#3E7428', ventre='#E4E8B0', oeil='#F4F0D8', pupille='#1E1E24', bouche='#2E4E20')
    o.forme(E('corps', None, V(0, 0.045, -0.005), V(0.05, 0.038, 0.065), couleur=K['dos'], maille=0.5))
    o.forme(E('ventre', None, V(0, 0.035, 0.02), V(0.042, 0.028, 0.045), couleur=K['ventre'], maille=0.4))
    o.forme(E('tete', None, V(0, 0.07, 0.045), V(0.045, 0.028, 0.035), couleur=K['dos'], maille=0.5))
    o.forme(C('bouche', None, V(-0.03, 0.062, 0.07), V(0.03, 0.062, 0.07), 0.003, couleur=K['bouche'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'tache{s}', None, V(0.025 * s, 0.075, -0.01), V(0.012, 0.006, 0.014), couleur=K['tache'], maille=0.3))
        o.forme(E(f'oeil{s}', None, V(0.025 * s, 0.095, 0.05), V(0.016, 0.016, 0.016), couleur=K['oeil'], maille=0.3))
        o.forme(E(f'pupille{s}', None, V(0.028 * s, 0.1, 0.064), V(0.007, 0.008, 0.004), couleur=K['pupille'], maille=0.3))
        # Les cuisses repliées et les grands pieds palmés.
        o.forme(E(f'cuisse{s}', None, V(0.045 * s, 0.03, -0.035), V(0.02, 0.022, 0.04), couleur=K['dos'], maille=0.4))
        o.forme(E(f'pied{s}', None, V(0.055 * s, 0.006, -0.0), V(0.02, 0.005, 0.03), couleur=K['tache'], maille=0.3))
        o.forme(C(f'bras{s}', None, V(0.03 * s, 0.04, 0.05), V(0.035 * s, 0.005, 0.065), 0.007, couleur=K['dos'], maille=0.3))
    return o
