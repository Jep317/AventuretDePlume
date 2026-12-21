# Place vivante : un chat roux tigré couché en boule de pain (« loaf ») qui fait la sieste sur le banc.
# Quatre objets : le corps (celui-ci), la tête (place_chat_tete, accroche « tete »), les pattes avant
# (place_chat_pattes, accroche « pattes ») et la queue (place_chat_queue, accroche « queue »), pour que la page les anime à part : la queue bat, la tête dort ;
# quand on le touche, il se redresse assis, fait sa toilette (la tête lèche le poitrail), puis se recouche.
# Origine au sol sous son arrière-train (le pivot quand il s'assoit) ; il regarde +x.
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_chat', 'Chat roux', image=256, mode='assemble', lisse=True)
    K = o.couleurs(roux='#E58E3C', rayure='#B9642A', clair='#F8E2C0', rose='#E9A0A0')

    def tigre(P):
        col = np.tile(K['roux'], (len(P), 1))
        dessus = P[:, 1] > 0.07 + 0.25 * np.abs(P[:, 2])
        col[dessus & (np.sin(P[:, 0] * 55 + np.abs(P[:, 2]) * 18) > 0.45)] = K['rayure']
        col[P[:, 1] < 0.045] = K['clair']
        return col
    o.forme(E('corps', None, V(0.17, 0.085, 0), V(0.18, 0.085, 0.115), paint=tigre, maille=0.7))
    o.forme(E('hanches', None, V(0.07, 0.09, 0), V(0.1, 0.09, 0.125), paint=tigre, maille=0.6))
    o.forme(E('poitrail', None, V(0.3, 0.085, 0), V(0.08, 0.08, 0.095), couleur=K['clair'], maille=0.6))
    for s in (-1, 1):
        o.forme(E(f'cuisse{s}', None, V(0.07, 0.07, 0.105 * s), V(0.075, 0.06, 0.03), paint=tigre, maille=0.5))
    o.accroche('tete', [0.33, 0.13, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('pattes', [0.3, 0.035, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('queue', [-0.02, 0.05, 0.03], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('chat', [0.2, 0.13, 0], [0.3, 0.16, 0.17])
    return o
