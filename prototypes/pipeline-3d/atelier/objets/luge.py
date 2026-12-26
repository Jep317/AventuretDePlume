# La luge de Là-haut (descente de la montagne, 22/12) : une luge de bois à patins courbés, un coussin rouge, une petite
# lanterne accrochée devant (elle éclaire la piste le soir). Faite à la taille de Plume.
# Origine : au sol, sous le milieu ; l'avant est vers +z. Le dessus des lattes est à PONT.
# Place « plume » (assise sur le coussin) ; accroche « flamme » (la lumière de la lanterne, posée par la page).
import numpy as np

from fabrique.base import Bo, C, Cy, E, V, Rx
from fabrique.matieres import bois, planche
from fabrique.ouvrage import Objet

PONT, X = 0.17, 0.19


def decrire():
    o = Objet('luge', 'La luge', image=256, mode='assemble', lisse=False)
    K = o.couleurs(coussin='#B8402F', galon='#F1ECE0', fer='#6B6660', corde='#D8BE86', verre='#FFD98A')
    # les patins : une ligne qui glisse à plat puis remonte en crosse devant
    profil = [(-0.5, 0.05), (-0.44, 0.022), (-0.1, 0.018), (0.26, 0.02), (0.4, 0.045), (0.5, 0.11), (0.545, 0.2), (0.52, 0.285), (0.455, 0.31)]
    for s in (-1, 1):
        for i, ((za, ya), (zb, yb)) in enumerate(zip(profil, profil[1:])):
            o.forme(C(f'patin{s}_{i}', None, V(s * X, ya, za), V(s * X, yb, zb), 0.018, paint=planche(axe=(0, 0, 1)), maille=0.5))
        for k, z in enumerate((-0.32, 0.0, 0.28)):
            o.forme(Bo(f'montant{s}_{k}', None, V(s * X, (PONT + 0.02) / 2, z), V(0.014, PONT / 2 - 0.015, 0.02), paint=bois()))
    for k, z in enumerate((-0.32, 0.0, 0.28)):
        o.forme(Bo(f'traverse{k}', None, V(0, PONT - 0.035, z), V(X + 0.02, 0.012, 0.022), paint=bois(axe=(1, 0, 0))))
    # cinq lattes, dans le sens de la glisse
    for k in range(5):
        x = (k - 2) * 0.092
        o.forme(Bo(f'latte{k}', None, V(x, PONT - 0.012, -0.03), V(0.04, 0.012, 0.42 - 0.02 * abs(k - 2)), paint=planche(axe=(0, 0, 1)), proxy='objet'))
    o.forme(Cy('barre', None, V(-X, 0.31, 0.455), V(X, 0.31, 0.455), 0.014, cotes=8, paint=bois(axe=(1, 0, 0))))

    # le coussin, un galon clair au milieu
    def coussin(P):
        col = np.tile(K['coussin'], (len(P), 1))
        col[np.abs(np.abs(P[:, 0]) - 0.12) < 0.014] = K['galon']
        return col
    o.forme(E('coussin', None, V(0, PONT + 0.006, -0.16), V(0.215, 0.035, 0.2), paint=coussin))
    # la lanterne pendue à la barre
    zl = 0.5
    o.forme(Cy('lampe_pied', None, V(0, 0.19, zl), V(0, 0.2, zl), 0.036, cotes=8, couleur=K['fer']))
    o.forme(Cy('lampe_verre', None, V(0, 0.2, zl), V(0, 0.262, zl), 0.028, cotes=8, couleur=K['verre']))
    o.forme(Cy('lampe_toit', None, V(0, 0.262, zl), V(0, 0.292, zl), 0.038, 0.008, cotes=8, couleur=K['fer']))
    o.forme(C('lampe_anse', None, V(0, 0.29, zl), V(0, 0.312, 0.462), 0.006, couleur=K['fer'], maille=0.5))
    # la corde, enroulée sur la barre et ramenée sur les lattes
    for s in (-1, 1):
        o.forme(C(f'corde{s}', None, V(s * 0.1, 0.315, 0.45), V(s * 0.13, PONT + 0.01, 0.2), 0.008, couleur=K['corde'], maille=0.5))
    o.forme(C('corde_bout', None, V(-0.13, PONT + 0.01, 0.2), V(0.13, PONT + 0.01, 0.2), 0.008, couleur=K['corde'], maille=0.5))
    o.place('plume', (0.0, -0.14), 0.0, assise=PONT + 0.035)
    o.accroche('flamme', V(0, 0.232, zl))
    return o
