# Des pattes tachées de violet (chapitre du mystère, lot ED3, 24/12) : la même image que l'atelier, où la peau des mains
# seules se teinte, d'après les os qui la portent. Rien n'est refabriqué : la page donne cette image à `habiller` à la
# place de l'autre, comme pour la nuit de tempête (outils/peau-de-nuit.py).
#   python3 outils/peau-violette.py [personnage…]   →  modele/<nom>/<nom>_<variante>.png
#   rosalie_mures : les deux pattes, jusqu'au poignet (le jus des mûres) ; berenice_encre : le bout des doigts (l'encre) ;
#   berenice_patte : la même main au bout d'un bras de pelage, pour la nuit de guet.
# À relancer si l'atelier refait le modèle ou son image.
import json
import os
import struct
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ICI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modele')
DOIGTS = ('finger', 'thumb')
# nom : (variante, teinte, force, les os teintés, la main violette jusqu'où : 0 au poignet, 1 au bout des doigts)
PEAUX = {
    'rosalie': ('mures', (110, 45, 140), 0.80, ('hand',) + DOIGTS, 0.10),
    'berenice': ('encre', (107, 63, 160), 0.78, ('hand',) + DOIGTS, 0.52),
}


def maillage(chemin):
    """Les sommets, les triangles, les poids par os et les coordonnées d'image du corps (un seul maillage peau)."""
    b = open(chemin, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j, bin_ = json.loads(b[20:20 + n]), b[28 + n:]
    types = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
    taille = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

    def lire(i):
        a = j['accessors'][i]
        v, t, c = j['bufferViews'][a['bufferView']], np.dtype(types[a['componentType']]), taille[a['type']]
        debut, pas = v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride', t.itemsize * c)
        brut = np.frombuffer(bin_, np.uint8, count=pas * (a['count'] - 1) + t.itemsize * c, offset=debut)
        return np.stack([np.frombuffer(brut[k * pas:k * pas + t.itemsize * c].tobytes(), t) for k in range(a['count'])]) if pas != t.itemsize * c else np.frombuffer(brut.tobytes(), t).reshape(a['count'], c)
    noeud = next(x for x in j['nodes'] if 'skin' in x)
    os_ = [j['nodes'][k]['name'] for k in j['skins'][noeud['skin']]['joints']]
    p = j['meshes'][noeud['mesh']]['primitives'][0]
    at = p['attributes']
    return lire(at['POSITION']).astype(float), lire(p['indices']).reshape(-1, 3).astype(int), lire(at['JOINTS_0']), lire(at['WEIGHTS_0']).astype(float), lire(at['TEXCOORD_0']).astype(float), os_


def patte(dossier, pos, tri, jo, po, uv, os_, img):
    """La patte seule (src/patte.ts) : la manche étoilée devient du pelage gris, sinon l'enfant reconnaît Mamie avant l'heure ;
    tout le reste de l'image, que personne ne voit, est effacé (elle pèse vingt fois moins)."""
    H, L = img.shape[:2]
    mains = np.array([o.endswith('R') and o.startswith(('hand',) + DOIGTS) for o in os_])
    bras = np.array([o.endswith('R') and o.startswith(('hand', 'foreArm', 'upperArm') + DOIGTS) for o in os_])
    wb, wm = (po * bras[jo]).sum(1), (po * mains[jo]).sum(1)
    garde, main = Image.new('L', (L, H)), Image.new('L', (L, H))
    for t in tri[(wb[tri] > 0.4).all(1)]:
        p = [tuple(x) for x in uv[t] * (L, H) - 0.5]
        ImageDraw.Draw(garde).polygon(p, fill=255, outline=255, width=1)
        if (wm[t] > 0.5).all():
            ImageDraw.Draw(main).polygon(p, fill=255, outline=255, width=1)
    # Autour de la main, la marge de l'image d'origine (douze points) : sinon chaque couture se voit comme une fêlure.
    g, m = np.asarray(garde) > 0, np.asarray(main) > 0
    large = np.asarray(main.filter(ImageFilter.MaxFilter(25))) > 0
    m = m | (large & ~g)
    poil = np.array((74, 70, 78), np.float32) + np.random.default_rng(3).normal(0, 5, (H, L, 1)).astype(np.float32)
    out = np.where(m[..., None], img, poil)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(os.path.join(dossier, 'berenice_patte.png'), optimize=True)


def teindre(nom):
    variante, teinte, force, noms, seuil = PEAUX[nom]
    dossier = os.path.join(ICI, nom)
    fiche = json.load(open(os.path.join(dossier, f'{nom}.json')))
    pos, tri, jo, po, uv, os_ = maillage(os.path.join(dossier, f'{nom}.glb'))
    img = np.asarray(Image.open(os.path.join(dossier, f'{nom}.png')).convert('RGB')).astype(np.float32)
    H, L = img.shape[:2]
    k = np.zeros((H, L), np.float32)
    po = po / po.sum(1, keepdims=True)
    for c in 'LR':
        m = fiche['mains'][c]
        siens = np.array([o.endswith(c) and o.startswith(noms) for o in os_])
        w = (po * siens[jo]).sum(1)
        a, d = np.array(m['poignet']), np.array(m['doigts'])
        bout = max(np.dot(np.array(x['base']) - a, d) + sum(x['len']) for x in m['chaine'])
        le_long = (pos - a) @ d / bout
        # Le bord n'est pas droit : il ondule autour de la main, comme une tache.
        bord = seuil + 0.05 * np.sin(pos[:, 2] * 160) + 0.04 * np.sin(pos[:, 1] * 230 + 1)
        dose = np.clip((le_long - bord) / 0.10, 0, 1) * (w > 0.45)
        for t in tri[(dose[tri] > 0).any(1)]:
            p = uv[t] * (L, H) - 0.5
            x0, y0 = np.floor(p.min(0)).astype(int) - 1
            x1, y1 = np.ceil(p.max(0)).astype(int) + 2
            x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, L), min(y1, H)
            X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
            M = np.array([p[1] - p[0], p[2] - p[0]]).T
            if abs(np.linalg.det(M)) < 1e-9:
                continue
            b = np.einsum('ij,jyx->iyx', np.linalg.inv(M), np.stack([X - p[0, 0], Y - p[0, 1]]))
            # Un point et demi de marge autour de chaque triangle : aucun liseré d'ancienne couleur à la couture.
            marge = 1.5 / max(1.0, np.sqrt(abs(np.linalg.det(M))))
            dedans = (b[0] >= -marge) & (b[1] >= -marge) & (b.sum(0) <= 1 + marge)
            v = dose[t[0]] + (dose[t[1]] - dose[t[0]]) * b[0] + (dose[t[2]] - dose[t[0]]) * b[1]
            bout_ = k[y0:y1, x0:x1]
            bout_[dedans] = np.maximum(bout_[dedans], np.clip(v[dedans], 0, 1))
    # La teinte garde la lumière de la peau : ses creux restent plus sombres.
    clair = img.mean(2, keepdims=True) / max(1.0, img[k > 0.5].mean())
    but = np.clip(np.array(teinte, np.float32) * (0.55 + 0.45 * clair), 0, 255)
    f = (k * force)[..., None]
    fin = img * (1 - f) + but * f
    Image.fromarray(fin.astype(np.uint8)).save(os.path.join(dossier, f'{nom}_{variante}.png'), optimize=True)
    if nom == 'berenice':
        patte(dossier, pos, tri, jo, po, uv, os_, fin)
    print(f'{nom}_{variante}.png : {int((k > 0.5).sum())} points teintés sur {H * L}')


for nom in sys.argv[1:] or PEAUX:
    teindre(nom)
