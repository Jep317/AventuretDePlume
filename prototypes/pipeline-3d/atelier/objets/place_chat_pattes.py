# Place vivante : les pattes avant du chat roux (accrochées au poitrail, accroche « pattes »). Couché, elles
# sont allongées devant lui ; quand il s'assoit, la page les tourne vers le bas et les allonge pour qu'elles
# touchent l'assise. Origine à l'épaule ; elles partent vers +x.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet

LONG = 0.104                # de l'épaule au bout de la patte, couchée


def decrire():
    o = Objet('place_chat_pattes', 'Pattes du chat', image=64, mode='assemble', lisse=True)
    K = o.couleurs(clair='#F8E2C0', rose='#E9A0A0')
    for s in (-1, 1):
        o.forme(C(f'patte{s}', None, V(0, 0, 0.045 * s), V(0.09, -0.012, 0.05 * s), 0.025, 0.021, couleur=K['clair']))
        o.forme(E(f'pied{s}', None, V(0.095, -0.012, 0.05 * s), V(0.026, 0.018, 0.024), couleur=K['clair'], maille=0.4))
    return o
