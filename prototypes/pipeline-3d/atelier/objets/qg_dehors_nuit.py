# Dehors, la nuit de la tempête, vu par la fenêtre de la poste (lot TP) : un fond peint posé devant celui du jour
# (poste.py, « dehors_fenetre ») : ciel d'orage, colline sombre, deux maisons aux fenêtres allumées, l'arbre noir.
# La pluie, le vent et les éclairs sont joués par la page (ou la météo commune). Origine au pied ; la face regarde +z.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet


def decrire(ident='qg_dehors_nuit', nom='Dehors, la nuit de la tempête', calme=False, herbe=0.78):
    """`calme` : une nuit claire (des étoiles, pas de nuages d'orage) ; `herbe` : sa profondeur devant le fond."""
    o = Objet(ident, nom, image=512, mode='assemble', lisse=False)
    K = o.couleurs(ciel='#1E2A44', ciel2='#2C3A58', nuage='#3A4766', colline='#1A2B26', maison='#3B3A46', toit='#4A2A2A',
                   lumiere='#FFC96B', tronc='#141414', feuille='#16241C', herbe='#16261C', etoile='#F4EFD0')
    o.decor()
    def peint(P):
        z, y = -P[:, 0], P[:, 1]            # z : comme dans poste.py (vers le spectateur), vu de la pièce
        col = np.tile(K['ciel'], (len(P), 1))
        col[y > 1.45] = K['ciel2']
        if calme:
            for i in range(26):
                ez, ey = ((i * 0.618) % 1 - 0.5) * 2.1, 1.2 + ((i * 0.381) % 1) * 0.95
                col[np.hypot(z - ez, y - ey) < (0.012 if i % 4 else 0.02)] = K['etoile']
        else:
            col[np.sin(z * 4 + y * 3) * np.sin(y * 9 - z) > 0.55] = K['nuage']
        col[y < 0.95 + 0.12 * np.cos(z * 3.1) + 0.05 * np.cos(z * 7 + 1)] = K['colline']
        for mz, my, l in ((-0.3, 0.95, 0.17), (0.32, 0.9, 0.14)):
            col[(np.abs(z - mz) < l) & (y > my - 0.25) & (y < my)] = K['maison']
            col[(np.abs(z - mz - l * 0.4) < 0.035) & (np.abs(y - my + 0.12) < 0.04)] = K['lumiere']
            col[(y >= my) & (y < my + 0.17 - np.abs(z - mz) * 0.9)] = K['toit']
        col[((z - 0.05) / 0.025) ** 2 + ((y - 0.95) / 0.3) ** 2 < 1] = K['tronc']
        col[((z - 0.05) / 0.16) ** 2 + ((y - 1.28) / 0.16) ** 2 < 1] = K['feuille']
        return col
    o.forme(Bo('fond', None, V(0, 1.1, 0), V(1.1, 1.1, 0.01), paint=peint))
    o.forme(Bo('herbe', None, V(0, 0.0, 0.02 + herbe / 2), V(1.1, 0.01, herbe / 2), couleur=K['herbe']))
    return o
