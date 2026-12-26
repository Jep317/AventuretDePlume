# Le panneau du sentier du sommet (lot MA), à l'entrée du sentier qui monte en lacets et se perd dans les nuages : un
# poteau, une planche en flèche vers le haut (étiquette vierge « sommet » : le jeu y écrit ce que disent les fiches),
# une petite planche clouée en travers dessous (étiquette vierge « ferme », pour dire que le sentier est fermé : le
# texte viendra des fiches, relu par Jérémie) et un tas de pierres au pied.
# Origine : au pied du poteau ; la face écrite est tournée vers +z.
from fabrique.base import Bo, Cy, E, V, Rz
from fabrique.matieres import bois, hexton, pierre, planche
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('alpage_panneau', 'Le panneau du sommet', image=256, mode='assemble', lisse=False)
    o.forme(Cy('poteau', None, V(0, 0, 0), V(0, 1.55, 0), 0.05, cotes=7, paint=bois(), proxy='meuble'))
    o.forme(Bo('fleche', None, V(0.05, 1.35, 0.06), V(0.34, 0.09, 0.02), R=Rz(0.18), paint=planche(axe=(1, 0, 0))))
    o.forme(Bo('pointe', None, V(0.43, 1.42, 0.06), V(0.07, 0.07, 0.02), R=Rz(0.18 + 0.785), paint=planche(axe=(1, 0, 0))))
    o.forme(Bo('travers', None, V(0, 0.95, 0.07), V(0.3, 0.07, 0.02), R=Rz(-0.12), paint=planche(axe=(1, 0, 0))))
    for k, (x, z, r) in enumerate(((0.1, 0.05, 0.14), (-0.12, 0.08, 0.11), (0.02, -0.1, 0.12), (0.0, 0.02, 0.09))):
        o.forme(E(f'tas{k}', None, V(x, r * 0.6 + (0.1 if k == 3 else 0), z), V(r * 1.2, r * 0.7, r), paint=pierre(taille=0.15, graine=k), maille=0.35))
    o.etiquette('sommet', [0.02, 1.345, 0.081], 0.56, 0.14, normale=[0, 0, 1], haut=[-0.179, 0.984, 0])
    o.etiquette('ferme', [0, 0.95, 0.091], 0.54, 0.11, normale=[0, 0, 1], haut=[0.12, 0.993, 0])
    o.zone('panneau', (0.05, 1.15, 0.06), (0.4, 0.35, 0.08))
    return o
