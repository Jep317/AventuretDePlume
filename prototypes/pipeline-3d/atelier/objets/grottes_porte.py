# La porte de bois de la galerie (lot RG) : une vieille porte basse, fermée, dans un encadrement de pierres taillées
# (la seule chose bâtie de main d'homme dans la galerie). Elle ne s'ouvre pas : pas de charnière jouée, pas de zone
# d'ouverture. Ce qu'il y a derrière (le tunnel qui va sous le village) se découvrira bien plus tard : rien de violet.
# Origine : au sol, au milieu du seuil ; la porte regarde vers +z.
import numpy as np

from fabrique.base import Bo, C, E, T, V, Rx
from fabrique.ouvrage import Objet
from objets._village import planches

L, H = 0.78, 1.3            # l'ouverture


def decrire():
    o = Objet('grottes_porte', 'La porte de bois fermée', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6E5234', joint='#4A3624', fer='#34373D', rouille='#6E4630', pierre='#8A8274', pierre2='#9C9486', joint_p='#5E584E')
    # l'encadrement : des pierres taillées, un arc en plein cintre au-dessus
    g = np.random.default_rng(5)
    for s in (-1, 1):
        for k in range(5):
            y = 0.13 + k * 0.26
            o.forme(Bo(f'jambage{s}{k}', None, V(s * (L / 2 + 0.11 + (0.02 if k % 2 else 0)), y, 0), V(0.11 + (0.02 if k % 2 else 0), 0.125, 0.14),
                       couleur=K['pierre'] if (k + (s > 0)) % 2 else K['pierre2'], proxy='meuble'))
    for k in range(7):
        a = np.pi * k / 6
        x, y = -np.cos(a) * (L / 2 + 0.1), H + np.sin(a) * (L / 2 + 0.1) * 0.55
        o.forme(Bo(f'voussoir{k}', None, V(x, y, 0), V(0.1, 0.1, 0.14), couleur=K['pierre2'] if k % 2 else K['pierre']))
    o.forme(Bo('seuil', None, V(0, 0.02, 0.06), V(L / 2 + 0.2, 0.025, 0.12), couleur=K['pierre']))
    # la porte : des planches verticales, deux pentures, un anneau, une serrure ; un tympan de planches dans l'arc
    o.forme(Bo('porte', None, V(0, H / 2 + 0.02, -0.03), V(L / 2, H / 2, 0.035), paint=planches(K['bois'], K['joint'], axe=0, pas=0.13, part=0.07)))
    o.forme(E('tympan', None, V(0, H, -0.04), V(L / 2, (L / 2) * 0.5, 0.03), paint=planches(K['bois'], K['joint'], axe=0, pas=0.13, part=0.07)))
    for y in (0.3, H - 0.2):
        o.forme(Bo(f'penture{y:.1f}', None, V(-0.08, y, 0.01), V(L / 2 - 0.12, 0.022, 0.006), couleur=K['fer']))
        o.forme(E(f'clou{y:.1f}', None, V(-L / 2 + 0.06, y, 0.015), V(0.016, 0.016, 0.01), couleur=K['fer'], maille=0.3))
    o.forme(Bo('serrure', None, V(L / 2 - 0.13, 0.66, 0.012), V(0.05, 0.07, 0.01), couleur=K['rouille']))
    o.forme(Bo('trou', None, V(L / 2 - 0.13, 0.64, 0.023), V(0.008, 0.02, 0.003), couleur='#100E0C'))
    o.forme(T('anneau', None, V(L / 2 - 0.13, 0.5, 0.03), 0.045, 0.007, R=Rx(np.pi / 2), couleur=K['fer']))
    # de vieilles toiles d'araignée ? non : de la poussière et une pierre tombée au pied
    o.forme(E('caillou', None, V(-L / 2 + 0.05, 0.05, 0.22), V(0.09, 0.05, 0.07), couleur=K['pierre2'], maille=0.3))
    o.zone('porte', (0, H / 2, 0.02), (L / 2, H / 2, 0.06))
    o.place('plume', (0.0, 0.7), np.pi)
    return o
