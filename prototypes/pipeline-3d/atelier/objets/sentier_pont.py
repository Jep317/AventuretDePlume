# Le petit pont de pierre du sentier du sommet (lot FD2) : l'arche commune (_pont_voute.py), un passage de terre entre deux
# parapets, assez large pour la charrette de la fête (1,24 m). On marche dessus à y = PASSE_H (src/sentier-relief.ts : PONT).
from fabrique.base import Bo, V
from fabrique.matieres import nappe
from fabrique.ouvrage import Objet
from objets._pont_voute import LONG, pont_voute

DEMI, PASSE_H = 1.08, 0.05


def decrire():
    o = Objet('sentier_pont', 'Le pont de pierre', image=512, mode='assemble', lisse=False)
    o.decor()
    pont_voute(o, -DEMI, DEMI)
    o.forme(Bo('passage', None, V(0, PASSE_H / 2, 0), V(LONG + 0.1, PASSE_H / 2, DEMI - 0.2), paint=nappe('terre', 2.0, 2.6)))
    o.zone('pont', (0, 0.1, 0), (LONG, 0.5, DEMI))
    return o
