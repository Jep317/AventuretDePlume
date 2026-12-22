# Le banc de Gisèle (lot MA), contre la façade de la ferme : une planche épaisse sur deux pieds de bois brut, un dossier
# de deux planches ; à côté, son panier à laine (vide : le tricot viendra avec elle) et un tabouret à traire.
# Origine : au sol, au milieu du banc ; le dossier est au nord (-z), on s'y assoit tourné vers +z.
# Place « gisele » (assise, pour le geste commun s'asseoir) ; appui « assise ».
from fabrique.base import Bo, Cy, E, V, Rx
from fabrique.matieres import bois, hexton, planche
from fabrique.ouvrage import Objet

L, H = 0.75, 0.42


def decrire():
    o = Objet('alpage_banc', 'Le banc de Gisèle', image=256, mode='assemble', lisse=False)
    K = o.couleurs(osier='#B8925A', osier2='#9A7444', sombre='#4A3A2A')
    o.forme(Bo('assise', None, V(0, H, 0), V(L, 0.045, 0.19), paint=planche(axe=(1, 0, 0)), proxy='meuble'))
    for s in (-1, 1):
        o.forme(Bo(f'pied{s}', None, V(s * (L - 0.15), H / 2, 0), V(0.05, H / 2, 0.16), paint=bois(), proxy='meuble'))
    for k, y in enumerate((H + 0.25, H + 0.45)):
        o.forme(Bo(f'dossier{k}', None, V(0, y, -0.2), V(L, 0.06, 0.02), R=Rx(-0.12), paint=planche(axe=(1, 0, 0))))
    for s in (-1, 1):
        o.forme(Bo(f'montant{s}', None, V(s * (L - 0.15), H + 0.25, -0.19), V(0.035, 0.28, 0.025), R=Rx(-0.12), paint=bois()))
    # le panier à laine, par terre à droite, et le tabouret à traire à gauche
    o.forme(Cy('panier', None, V(L + 0.35, 0, 0.1), V(L + 0.35, 0.26, 0.1), 0.17, 0.2, cotes=12,
               paint=lambda P: __import__('numpy').where(((P[:, 1] / 0.035) % 1 < 0.5)[:, None], K['osier'], K['osier2'])))
    o.forme(Bo('anse', None, V(L + 0.35, 0.36, 0.1), V(0.17, 0.015, 0.015), couleur=K['osier2']))
    o.forme(Cy('tabouret', None, V(-L - 0.35, 0.28, 0.15), V(-L - 0.35, 0.32, 0.15), 0.15, cotes=10, paint=planche()))
    o.forme(Cy('tabouret_pied', None, V(-L - 0.35, 0, 0.15), V(-L - 0.35, 0.28, 0.15), 0.035, cotes=6, couleur=K['sombre']))
    o.appui('assise', hauteur=H + 0.045, largeur=2 * L, profondeur=0.38)
    o.place('gisele', (0.25, 0.05), 0.0, assise=H + 0.045)
    return o
