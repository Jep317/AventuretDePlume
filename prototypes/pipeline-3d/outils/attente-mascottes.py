"""Les images d'attente (src/attente/) sans Plume, pour quand une mascotte joue : la même image, recadrée à côté de Plume
(src/attente/mascottes/). À relancer si une image change, après avoir revu son cadre.
Usage : python3 outils/attente-mascottes.py"""
from pathlib import Path
from PIL import Image

ICI = Path(__file__).parent.parent / 'src/attente'
# nom : gauche, haut, largeur du cadre, en 480e de la largeur de l'image (la hauteur suit les proportions)
CADRES = {
    'alpage': (35, 0, 400), 'barrage-nuit': (150, 30, 330), 'boulangerie-nuit': (60, 0, 275), 'foret': (152, 40, 328),
    'halte': (0, 60, 300), 'luge': (150, 0, 220), 'observatoire': (65, 0, 415), 'pont': (90, 0, 290), 'port-nuit': (224, 80, 256),
    'poste': (0, 75, 292), 'poste-dehors': (50, 0, 355), 'poste-matin': (0, 10, 262), 'poste-nuit': (166, 20, 314), 'rive-est': (0, 60, 300),
    'grottes': (5, 28, 230), 'ponton': (30, 5, 212), 'fin-tournee': (8, 62, 200), 'fin-nuit': (300, 20, 180), 'fin-la-haut': (100, 0, 295), 'fin-suite': (288, 30, 192),
    'gare': (100, 0, 272), 'fin-horloge': (0, 0, 416),
}
# sommet : pas de cadre ici, sa version sans Plume est la même vue prise sans Plume (mascottes/sommet.webp).
(ICI / 'mascottes').mkdir(exist_ok=True)
for f in sorted(ICI.glob('*.webp')):
    if f.stem not in CADRES: continue  # la casquette, les images de la gazette : sans Plume
    im = Image.open(f).convert('RGB')
    x, y, l = (v * im.width / 480 for v in CADRES[f.stem])
    im.crop((round(x), round(y), round(x + l), round(y + l * im.height / im.width))).resize(im.size, Image.LANCZOS).save(ICI / 'mascottes' / f.name, quality=72)
