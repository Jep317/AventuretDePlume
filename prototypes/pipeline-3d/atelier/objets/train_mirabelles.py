# Wagon « Mirabelles » : des cageots de petites prunes jaunes, bien trop pleins.
from fabrique.base import V
from objets._train import caisse, grappe, objet


def decrire():
    o = objet('train_mirabelles', 'Les cageots de mirabelles')
    K = o.couleurs(bois='#C99A5B', bois_f='#A4743C', j1='#F2C230', j2='#F6D35A', j3='#E8A92C')
    caisse(o, 'a', (-0.21, 0.16, 0.0), (0.2, 0.16, 0.2), K)
    caisse(o, 'b', (0.23, 0.16, 0.0), (0.2, 0.16, 0.2), K)
    caisse(o, 'c', (0.0, 0.52, -0.05), (0.24, 0.15, 0.2), K)
    cols = (K['j1'], K['j2'], K['j3'])
    grappe(o, 'h', 34, (0.0, 0.67, -0.05), 0.05, cols)
    for k, x in enumerate((-0.33, -0.27, 0.32, 0.38, 0.3, -0.38)):
        o.forme(__import__('fabrique.base', fromlist=['E']).E(f'p{k}', None, V(x, 0.36, 0.05 + 0.05 * (k % 3)), V(0.05, 0.05, 0.05), couleur=cols[k % 3], maille=0.4))
    return o
