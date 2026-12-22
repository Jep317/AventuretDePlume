# Triangles qui se recouvrent dans l'image peinte d'un modèle : là, deux endroits de la peau se partagent la même
# peinture (taches noires au coin des lèvres, par exemple).
#   python outils/superpositions.py pistache rubisvrai
import json
import os
import struct
import sys

import numpy as np

MODELES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modele')
TYPES = {5126: '<f4', 5123: '<u2', 5125: '<u4'}
TAILLES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
W, H = 2048, 1024


def lire(fichier):
    b = open(fichier, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j, donnees = json.loads(b[20:20 + n]), b[28 + n:]

    def acces(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        c = TAILLES[a['type']]
        debut = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(donnees, TYPES[a['componentType']], a['count'] * c, debut).reshape(-1, c)

    p = j['meshes'][0]['primitives'][0]
    return acces(p['attributes']['TEXCOORD_0']), acces(p['indices']).reshape(-1, 3), acces(p['attributes']['POSITION'])


def superpositions(uv, tri):
    T = uv[tri] * [W, H]
    C = T.mean(1, keepdims=True)
    T = C + (T - C) * 0.75  # un peu rétrécis : deux voisins ne comptent pas
    qui, fautifs = np.full((H, W), -1), set()
    for i, (a, b, c) in enumerate(T):
        x0, y0 = np.maximum(np.floor(np.min([a, b, c], 0)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(np.max([a, b, c], 0)).astype(int) + 1, [W, H])
        D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(D) < 0.05 or x1 <= x0 or y1 <= y0:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        u = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / D
        v = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / D
        dedans = (u > 0) & (v > 0) & (u + v < 1)
        zone = qui[y0:y1, x0:x1]
        deja = dedans & (zone >= 0)
        if deja.any():
            fautifs.add(i)
            fautifs.update(zone[deja].tolist())
        zone[dedans] = i
    return sorted(fautifs)


for nom in sys.argv[1:]:
    uv, tri, pos = lire(os.path.join(MODELES, nom, f'{nom}.glb'))
    f = superpositions(uv, tri)
    ou = f', vers {np.round(pos[tri[f]].mean((0, 1)), 2).tolist()}' if f else ''
    print(f'{nom} : {len(f)} triangles se recouvrent{ou}')
