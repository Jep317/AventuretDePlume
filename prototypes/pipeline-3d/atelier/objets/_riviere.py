# Repères de la rivière du moulin (lot PC), communs au pont, au moulin et à ce qui pend dans l'eau. Le terrain
# lui-même (berges en relief, lit, eau qui coule) est fait par la page (src/relief.ts, src/riviere-relief.ts) :
# les mêmes nombres y sont repris. Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
EAU = -1.6                          # niveau de l'eau sous le pont (m, sous les berges)
BORD = 5.4                          # haut des berges au pont : |x| = BORD en y = 0 ; pente à 45° jusqu'à l'eau
FOND = -2.3                         # le lit, sous le pont
