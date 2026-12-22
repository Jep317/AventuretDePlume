# Farce de la rivière (lot F3) : une cane et ses trois canetons, en file sur l'eau ; quand on les touche, ils
# filent tous ensemble, font demi-tour et reviennent. Origine au niveau de l'eau, sous la cane ; ils nagent vers +z
# (les canetons suivent derrière, vers -z).
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def canard(o, n, z, s, K, petit=False):
    """Un canard flottant (corps, tête, bec, queue) à z, d'échelle s."""
    corps, tete = (K['petit'], K['petit_tete']) if petit else (K['cane'], K['cane_tete'])
    o.forme(E(f'corps{n}', None, V(0, 0.03 * s, z), V(0.07 * s, 0.05 * s, 0.11 * s), couleur=corps, maille=0.5))
    o.forme(C(f'queue{n}', None, V(0, 0.04 * s, z - 0.08 * s), V(0, 0.07 * s, z - 0.13 * s), 0.03 * s, 0.01 * s, couleur=corps, maille=0.3))
    o.forme(E(f'tete{n}', None, V(0, 0.12 * s, z + 0.08 * s), V(0.042 * s, 0.045 * s, 0.05 * s), couleur=tete, maille=0.4))
    o.forme(E(f'bec{n}', None, V(0, 0.11 * s, z + 0.135 * s), V(0.022 * s, 0.01 * s, 0.03 * s), couleur=K['bec'], maille=0.3))
    for k in (-1, 1):
        o.forme(E(f'oeil{n}{k}', None, V(0.034 * k * s, 0.13 * s, z + 0.1 * s), V(0.007 * s, 0.008 * s, 0.007 * s), couleur=K['oeil'], maille=0.3))
        if not petit:
            o.forme(E(f'aile{n}{k}', None, V(0.06 * k * s, 0.05 * s, z - 0.01 * s), V(0.02 * s, 0.035 * s, 0.075 * s), couleur=K['aile'], maille=0.3))
            o.forme(E(f'miroir{n}{k}', None, V(0.075 * k * s, 0.05 * s, z - 0.03 * s), V(0.006 * s, 0.012 * s, 0.025 * s), couleur=K['miroir'], maille=0.3))


def decrire():
    o = Objet('berge_cane', 'Une cane et ses canetons', image=128, mode='assemble', lisse=True)
    K = o.couleurs(cane='#9A7650', cane_tete='#8A6A48', aile='#7A5A3A', miroir='#3A5AB0', bec='#E0A040', oeil='#1E1E24', petit='#E8D060', petit_tete='#D8B848')
    canard(o, 0, 0.0, 1.6, K)
    for i, z in enumerate((-0.38, -0.58, -0.78)):
        canard(o, i + 1, z, 0.75, K, petit=True)
    return o
