# La peau de Bérénice pour la nuit de tempête (lot CR3, 22/12) : sa deuxième lettre violette doit garder son mystère,
# alors cette nuit-là elle ne porte pas son châle violet mais un châle de pluie ocre. Même image que l'atelier, où seul
# le violet du châle (moitié gauche de l'image : les habits) change de teinte ; rien d'autre ne bouge.
#   python3 outils/peau-de-nuit.py   →  modele/berenice/berenice_nuit.png
# À relancer si l'atelier refait modele/berenice/berenice.png.
import os
import numpy as np
from PIL import Image

ici = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modele', 'berenice')
hsv = np.asarray(Image.open(os.path.join(ici, 'berenice.png')).convert('HSV')).copy()
h, s, v = hsv[..., 0].astype(np.int32), hsv[..., 1].astype(np.int32), hsv[..., 2].astype(np.int32)
violet = (h > 183) & (h < 220) & (s > 89) & (v > 76)
violet[:, hsv.shape[1] // 2:] = False            # la moitié droite : le pelage, les yeux
hsv[..., 0][violet] = 28                         # ocre
hsv[..., 1][violet] = np.clip(s[violet] * 0.95, 0, 255)
hsv[..., 2][violet] = np.clip(v[violet] * 1.3, 0, 235)
Image.fromarray(hsv, 'HSV').convert('RGB').save(os.path.join(ici, 'berenice_nuit.png'))
print('violet changé :', int(violet.sum()), 'points')
