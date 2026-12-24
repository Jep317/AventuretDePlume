# Le pont de la halte : la voie du petit train et, à côté (aval, vers qui regarde), le passage des piétons, séparés par
# une petite barrière de bois comme au pont du moulin. Remplace l'ancien ponceau. Voir _pont_voute.py.
from fabrique.base import Bo, V
from fabrique.matieres import nappe
from fabrique.ouvrage import Objet
from objets._pont_voute import LONG, pont_voute
from objets.pont import VOIE_Z, barriere
from fabrique.matieres import ton

PASSE0, PASSE1, PASSE_H = 0.44, 1.42, 0.05      # le passage, en z, et son dessus (src/halte-relief.ts : PONT)


def decrire():
    o = Objet('halte_pont', 'Le pont de la halte', image=512, mode='assemble', lisse=False)
    o.decor()
    pont_voute(o, VOIE_Z - 1.05, PASSE1 + 0.2)
    o.forme(Bo('passage', None, V(0, PASSE_H / 2, (PASSE0 + PASSE1) / 2), V(LONG + 0.1, PASSE_H / 2, (PASSE1 - PASSE0) / 2), paint=nappe('terre', 2.2, 2.8)))
    barriere(o, 'barriere', -LONG, LONG, 0.4, 0.0, 0.44, ton('bois', 1.8), pas=0.9, epais=0.035)
    return o
