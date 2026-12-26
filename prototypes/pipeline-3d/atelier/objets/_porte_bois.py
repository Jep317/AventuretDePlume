# La porte de bois du terrier de Mamie Bérénice (lots RG et ED2) : une vieille porte basse dans un encadrement de pierres
# taillées, la seule chose bâtie dans la galerie. Deux objets, pour qu'elle s'ouvre (src/porte-bois.ts) :
#  - grottes_porte_cadre : l'encadrement, le tympan de planches, l'accroche « gonds » ; origine au sol, au milieu du seuil ;
#    côté galerie, il regarde vers +z ; du terrier on voit l'autre face ;
#  - grottes_porte_battant : la porte seule, l'origine sur ses gonds, au sol ; elle s'ouvre vers la galerie (+z).
# Rien de violet : côté grottes, on ne sait pas encore qui habite là.
import numpy as np

from fabrique.base import Bo, C, E, T, V, Rx
from fabrique.ouvrage import Objet
from objets._village import planches

L, H = 0.78, 1.3            # l'ouverture
GONDS = -L / 2


def _couleurs(o):
    return o.couleurs(bois='#6E5234', joint='#4A3624', fer='#34373D', rouille='#6E4630', pierre='#8A8274', pierre2='#9C9486', joint_p='#5E584E')


def cadre():
    o = Objet('grottes_porte_cadre', "L'encadrement de la porte de bois", image=512, mode='assemble', lisse=False)
    K = _couleurs(o)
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
    o.forme(E('tympan', None, V(0, H, -0.04), V(L / 2, (L / 2) * 0.5, 0.03), paint=planches(K['bois'], K['joint'], axe=0, pas=0.13, part=0.07)))
    o.forme(Bo('linteau', None, V(0, H + 0.025, -0.035), V(L / 2, 0.025, 0.045), couleur=K['joint']))
    # de la poussière et une pierre tombée au pied
    o.forme(E('caillou', None, V(-L / 2 + 0.05, 0.05, 0.22), V(0.09, 0.05, 0.07), couleur=K['pierre2'], maille=0.3))
    o.accroche('gonds', (GONDS, 0, -0.03), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('porte', (0, H / 2, 0.0), (L / 2, H / 2, 0.08))
    o.place('plume', (0.0, 0.7), np.pi)              # devant, côté galerie
    o.place('dedans', (0.0, -0.6), 0.0)              # devant, côté terrier
    return o


def battant():
    o = Objet('grottes_porte_battant', 'La porte de bois', image=512, mode='assemble', lisse=False)
    K = _couleurs(o)
    m = L / 2                 # le milieu de la porte, depuis les gonds
    pl = planches(K['bois'], K['joint'], axe=0, pas=0.13, part=0.07)
    o.forme(Bo('porte', None, V(m, H / 2 + 0.02, 0), V(m - 0.004, H / 2 - 0.022, 0.035), paint=lambda P: pl(P - V(m, 0, 0)), proxy='meuble', partie='meuble'))
    for y in (0.3, H - 0.2):
        o.forme(Bo(f'penture{y:.1f}', None, V(m - 0.08, y, 0.04), V(m - 0.12, 0.022, 0.006), couleur=K['fer']))
        o.forme(E(f'clou{y:.1f}', None, V(0.06, y, 0.045), V(0.016, 0.016, 0.01), couleur=K['fer'], maille=0.3))
    o.forme(Bo('serrure', None, V(L - 0.13, 0.66, 0.042), V(0.05, 0.07, 0.01), couleur=K['rouille']))
    o.forme(Bo('trou', None, V(L - 0.13, 0.64, 0.053), V(0.008, 0.02, 0.003), couleur='#100E0C'))
    o.forme(T('anneau', None, V(L - 0.13, 0.5, 0.06), 0.045, 0.007, R=Rx(np.pi / 2), couleur=K['fer']))
    # la face du terrier : deux traverses, une écharpe, un gros loquet
    for y in (0.24, H - 0.24):
        o.forme(Bo(f'traverse{y:.1f}', None, V(m, y, -0.045), V(m - 0.04, 0.045, 0.012), couleur='#7E5E40'))
    o.forme(C('echarpe', None, V(0.08, 0.3, -0.045), V(L - 0.08, H - 0.3, -0.045), 0.032, plat=0.4, face=V(0, 0, 1), couleur='#7E5E40', maille=0.5))
    o.forme(Bo('loquet', None, V(L - 0.12, 0.66, -0.05), V(0.09, 0.014, 0.012), couleur=K['fer']))
    o.forme(E('pommeau', None, V(L - 0.17, 0.6, -0.055), V(0.022, 0.022, 0.018), couleur='#B98A3C', maille=0.5))
    return o
