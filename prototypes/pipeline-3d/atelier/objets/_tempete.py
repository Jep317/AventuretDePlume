# Mesures et peintures communes au barrage et à la hutte dans la nuit de tempête (lot TH, tempete_*.py).
# Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute. Même repère que le lieu de la hutte (_hutte.py).
#
# Ce qu'il y a de nouveau la nuit de tempête : la crue (l'eau monte, brune, rapide : src/barrage.ts, `inonder`), une
# grosse branche arrachée qui vient se coincer (contre le barrage ou contre la hutte) et que deux castors dégagent à la
# nage pendant que Plume tient la lanterne, trois pierres à caler au bout ouest du barrage, là où la crue ronge la
# berge ; au matin : la laisse de crue sur la berge, les flaques, et selon l'issue, la hutte éboulée d'un côté ou les
# fagots du barrage cédé échoués en aval.
import numpy as np

from fabrique.matieres import hexton
from objets._hutte import BZ, RIV

CRUE = 0.5                  # de combien l'eau monte au plus fort de la crue (m)
CALAGE = (-RIV - 0.55, BZ + 0.35)   # le bout ouest du barrage, sur la berge (x, z) : où l'eau ronge et où l'on cale
# Les trois places des pierres, dans le repère du calage : le long de la berge rongée, du barrage vers l'aval.
PLACES_PIERRES = [(0.05, -0.42), (0.12, 0.0), (0.05, 0.42)]
BOUE = (hexton('terre', 0.5), hexton('terre', 0.9), hexton('bois', 0.4))   # boue, boue claire, sombre (charte)


def feuillage(clair, fonce):
    """Des feuilles (vert foncé, quelques-unes retournées plus claires) : la peinture des touffes d'une branche arrachée."""
    clair, fonce = np.asarray(clair, float), np.asarray(fonce, float)

    def f(P):
        n = np.sin(P[:, 0] * 41 + np.sin(P[:, 2] * 23)) + np.sin(P[:, 1] * 37 - P[:, 0] * 11)
        return np.where((n > 0.7)[:, None], clair, fonce)
    return f
