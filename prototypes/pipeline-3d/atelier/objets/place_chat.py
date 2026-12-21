# Place vivante : un chat roux roulé en boule qui fait la sieste (sur le muret, le banc ou une marche).
# Sa queue est un objet à part (place_chat_queue), accrochée à l'accroche « queue » : la page la fait
# battre doucement ; quand on touche le chat, il lève la tête (la page le soulève et le tourne un peu).
# Origine au sol, sous lui ; il regarde +x.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_chat', 'Chat roux', image=256, mode='assemble', lisse=True)
    K = o.couleurs(roux='#E0913F', clair='#F6D9AE', rayure='#B8692A', rose='#E9A0A0', nez='#C76B6B', oeil='#3B2A1E')
    o.forme(E('corps', None, V(0, 0.1, 0), V(0.2, 0.1, 0.14), couleur=K['roux'], maille=0.5))
    for i, x in enumerate((-0.12, -0.04, 0.04)):
        o.forme(E(f'rayure{i}', None, V(x, 0.17, 0), V(0.025, 0.035, 0.12), couleur=K['rayure'], maille=0.3))
    o.forme(E('tete', None, V(0.17, 0.12, 0.06), V(0.085, 0.075, 0.08), couleur=K['roux'], maille=0.5))
    o.forme(E('museau', None, V(0.235, 0.1, 0.07), V(0.035, 0.03, 0.04), couleur=K['clair'], maille=0.3))
    o.forme(E('nez', None, V(0.265, 0.115, 0.07), V(0.01, 0.008, 0.01), couleur=K['nez'], maille=0.3))
    for s in (-1, 1):
        o.forme(C(f'oreille{s}', None, V(0.16, 0.18, 0.06 + 0.045 * s), V(0.17, 0.235, 0.06 + 0.06 * s), 0.03, 0.004, couleur=K['roux'], plat=0.4, face=V(1, 0, 0)))
        o.forme(C(f'yeux{s}', None, V(0.235, 0.14, 0.07 + 0.03 * s - 0.008), V(0.237, 0.14, 0.07 + 0.03 * s + 0.008), 0.003, couleur=K['oeil']))
    o.forme(E('patte', None, V(0.2, 0.03, 0.1), V(0.06, 0.03, 0.035), couleur=K['clair'], maille=0.3))
    o.accroche('queue', [-0.18, 0.06, 0.06], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('chat', [0.04, 0.12, 0.03], [0.28, 0.14, 0.18])
    return o
