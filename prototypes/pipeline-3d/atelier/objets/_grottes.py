# Mesures et peintures communes aux grottes (grottes_*.py, lot RG de la tranche 3, solution D du pont).
# Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
#
# Deux lieux, deux repères (scene/grottes-entree.decor.json, scene/galerie.decor.json) :
#  - l'ENTRÉE (grottes.entree) : sur la colline à l'ouest de la rivière. y = 0 la petite terrasse devant la bouche,
#    où l'on joue ; la bouche est au fond (z = BOUCHE_Z), tournée vers le spectateur (+z) ; la colline monte
#    derrière ; à droite (+x) la pente descend vers la vallée de la rivière, et au loin la montagne du Grand Sapin.
#    Le terrain, le ruisseau et le lointain sont faits par la page (src/grottes-relief.ts) ;
#  - la GALERIE (grottes.galerie) : le tunnel lui-même est tiré par la page (src/grottes-relief.ts, `galerie`), en
#    pénombre (src/penombre.ts). Les objets de l'atelier y sont posés : la porte de bois fermée, le carrefour aux deux
#    plaques gravées, les crochets d'entrée et de sortie.
# Aucun écrit n'est peint : l'inscription de la cloche et les plaques sont des étiquettes vierges (src/lire.ts).
BOUCHE_Z = -2.2            # le pied de la façade de la bouche (entrée)
BOUCHE_L = 1.5             # largeur de l'ouverture
BOUCHE_H = 1.75            # hauteur de l'ouverture (Mamie Bérénice et Plume y passent debout)
GALERIE_R = 1.05           # rayon moyen de la galerie (tunnel)
