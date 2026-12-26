# Repères de l'alpage de Gisèle (lot MA du chapitre « Là-haut », 22/12), communs à ses objets et à la page
# (src/alpage-relief.ts reprend les mêmes nombres). Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
# Repère du lieu : la caméra regarde vers le nord (-z), depuis le sud. La cour de la ferme est plate, en y = 0 :
# la ferme et son étable au fond à gauche (façade tournée vers +z), l'abreuvoir à droite de la cour, où le ruisseau
# descendu de la montagne tombe d'un bec de bois. À droite, sur une terrasse taillée dans la pente et tenue par un
# muret de pierres sèches, l'enclos des bêtes ; derrière lui, plus haut, les gros rochers étagés où grimpe Chevrette.
# Au fond, le sentier du sommet monte en lacets et se perd dans les nuages ; la Grande Lanterne est au-dessus. Le
# chemin de la forêt des Murmures descend au sud-ouest.
FERME = (-4.0, -3.4)            # le pied de la porte de la ferme (la façade est en z = -3,4)
ENCLOS = (6.4, -6.2)            # le milieu de l'enclos, sur sa terrasse
ENCLOS_Y = 0.85                 # la terrasse de l'enclos, au-dessus de la cour
ENCLOS_L = (7.0, 5.0)           # largeur (x), profondeur (z) de l'enclos
ROCHERS = (8.6, -12.6)          # le pied des rochers de Chevrette
