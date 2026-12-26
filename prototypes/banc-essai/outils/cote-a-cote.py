#!/usr/bin/env python3
"""Planches « côte à côte » : les mêmes gestes de la scène A sur les trois pistes, image par image.

Usage : python3 outils/cote-a-cote.py <export web Godot> <relevé 3D> <relevé Godot> <rapport 2D .json> <travail> <sortie>

Pour chaque geste, on capture le même nombre d'images sur chaque piste. Les pistes ne jouent pas le geste à la
même vitesse (la scène dure 33 s en 2D et 49 s en 3D) : les images sont donc alignées sur les étapes du geste
(début, fin de chaque action), pas sur l'horloge. La page affiche l'instant réel de chaque piste.

Sorties dans <sortie> : une planche par geste et par colonne (8 × 5 images de 640 × 324) et donnees.json.
Il faut les pages construites (npx vite build --mode piste-2d, --mode piste-3d) et NODE_PATH=$(npm root -g).
"""
import json
import os
import subprocess
import sys
from PIL import Image

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GODOT, R3D, RGODOT, R2D, TRAVAIL, SORTIE = sys.argv[1:7]
L, H = 640, 324  # une image de planche
COLS, RANGS = 8, 5

# Étapes de chaque geste (secondes de la scène de chaque piste) et nombre d'images par tronçon.
GESTES = [
    dict(id='asseoir', nom="S'asseoir et se lever", images=[3, 14, 6, 14, 3],
         d2=[2.99, 3.39, 4.41, 5.46, 6.48, 6.78], d3=[9.89, 10.29, 11.79, 12.04, 13.34, 13.64],
         cam='0.9,1.0,0.9,-1.7,0.45,-0.6'),
    dict(id='ramasser', nom='Ramasser la pomme au sol', images=[4, 32, 4],
         d2=[7.58, 7.98, 9.34, 9.74], d3=[19.95, 20.35, 23.11, 23.51],
         cam='-2.9,0.8,1.6,-0.5,0.3,0.4'),
    dict(id='poser', nom='Poser la pomme sur la table', images=[4, 32, 4],
         d2=[15.11, 15.51, 16.81, 17.21], d3=[31.45, 31.85, 34.01, 34.26],
         cam='-2.0,1.0,0.7,1.1,0.55,-0.35'),
    dict(id='prendre', nom='Prendre la lettre sur la table', images=[3, 22, 15],
         d2=[17.78, 18.18, 19.38, 21.7], d3=[34.06, 34.26, 36.46, 36.86],
         cam='-2.0,1.0,0.7,1.1,0.55,-0.35'),
    dict(id='tendre', nom='Tendre la lettre, la saisir, la lâcher', images=[4, 12, 12, 12],
         d2=[27.28, 27.68, 28.70, 29.73, 31.0], d3=[41.32, 41.72, 43.5, 45.75, 47.5],
         cam='-0.6,1.0,3.5,2.05,0.5,0.85'),
]
COLONNES = [
    dict(id='p2d', nom='Pantin 2D', vue="vue de l'aperçu"),
    dict(id='p3d', nom='3D légère', vue="vue de l'aperçu"),
    dict(id='godot', nom='Godot', vue="vue de l'aperçu"),
    dict(id='cote', nom='3D légère', vue='caméra de côté'),
]

QUI = {'a': 'Barnabé', 'b': 'Plume'}
PARTIE = {
    'hips': 'ventre', 'chest': 'buste', 'head': 'tête', 'shinR': 'tibia droit', 'shinL': 'tibia gauche',
    'thighR': 'cuisse droite', 'thighL': 'cuisse gauche', 'footR': 'pied droit', 'footL': 'pied gauche',
    'handR': 'main droite', 'handL': 'main gauche', 'foreArmR': 'avant-bras droit', 'foreArmL': 'avant-bras gauche',
    'upperArmR': 'bras droit', 'upperArmL': 'bras gauche', 'souple': 'bonnet ou écharpe',
    'brasR': 'bras droit', 'brasL': 'bras gauche', 'coudeR': 'coude droit', 'coudeL': 'coude gauche',
}


def temps(cles, images):
    """Instants alignés sur les étapes : images[i] instants répartis sur le tronçon i."""
    ts = []
    for i, n in enumerate(images):
        a, b = cles[i], cles[i + 1]
        dernier = i == len(images) - 1
        for k in range(n):
            ts.append(a + (b - a) * (k / (n - 1 if dernier else n)))
    return [round(t, 2) for t in ts]


def nom(piece):
    """« a.hips » → « ventre de Barnabé » ; « chaise.1 » → « chaise »."""
    if '.' in piece:
        q, p = piece.split('.', 1)
        if q in QUI:
            return f"{PARTIE.get(p, p)} de {QUI[q]}"
        return q
    return piece


def cm(x):
    return f"{x * 100:.1f}".replace('.', ',') + ' cm'


def defauts3(rapport, t0, t1):
    """Endroits comptés par le contrôle dont le pire instant tombe dans le geste."""
    r = json.load(open(os.path.join(rapport, 'rapport.json')))
    figes = {g['paire'] for g in r['traversees']['groupes'] if t0 <= g['pire'] <= t1}
    out = []
    for g in r['strict']['groupes']:
        if t0 <= g['pire'] <= t1:
            a, b = g['paire'].replace('  (objet tenu)', '').split(' × ')
            out.append(dict(t=round(g['pire'], 2), quoi=f"{nom(a)} dans {nom(b)}", de=cm(g['profondeur']),
                            fige=g['paire'] in figes))
    return sorted(out, key=lambda d: (not d['fige'], d['t']))


def defauts2(t0, t1):
    r = json.load(open(R2D))
    out = []
    for d in r['strict']['liste']:
        if t0 <= d['tPire'] <= t1:
            if d['genre'] == 'saut':
                quoi = f"{nom(d['a'])} : saute d'une image à l'autre"
            elif d['genre'] == 'bras raccourci':
                quoi = f"{nom(d['a'])} : dessiné raccourci"
            else:
                quoi = f"{d['genre']} : {nom(d['a'])} et {nom(d['b'])}"
            out.append(dict(t=round(d['tPire'], 2), quoi=quoi, de=cm(d['pire']),
                            # même règle que controle2d.ts : un saut compte toujours, le reste s'il dure plus de 0,1 s
                            fige=d['pire'] > 0.01 and (d['genre'] == 'saut' or d['images'] / 60 > 0.1)))
    return sorted(out, key=lambda d: d['t'])


def capturer(g):
    env = dict(os.environ, W='960', H='540')
    t2 = [f"{t:.2f}" for t in temps(g['d2'], g['images'])]
    t3 = [f"{t:.2f}" for t in temps(g['d3'], g['images'])]
    d = {c['id']: os.path.join(TRAVAIL, g['id'], c['id']) for c in COLONNES}
    for p in d.values():
        os.makedirs(p, exist_ok=True)
    v = os.path.join(ICI, 'outils', 'vues.cjs')
    jobs = [
        (['node', v, os.path.join(ICI, 'dist/piste-2d/piste-2d.html'), d['p2d'], 'suivie', *t2], env),
        (['node', v, os.path.join(ICI, 'dist/piste-3d/piste-3d.html'), d['p3d'], 'suivie', *t3], env),
        (['node', os.path.join(ICI, 'godot/outils/vues.cjs'), GODOT, d['godot'], 'suivie', *t3], env),
        (['node', v, os.path.join(ICI, 'dist/piste-3d/piste-3d.html'), d['cote'], 'suivie', *t3], dict(env, CAM=g['cam'])),
    ]
    cles = ['p2d', 'p3d', 'godot', 'cote']
    faits = lambda i: all(os.path.exists(os.path.join(d[cles[i]], f'v-{t}.png')) for t in (t2 if i == 0 else t3))
    jobs = [j for i, j in enumerate(jobs) if not faits(i)]  # on ne refait pas les captures déjà là
    procs = [subprocess.Popen(c, env=e, cwd=ICI) for c, e in jobs]
    for p in procs:
        if p.wait() != 0:
            sys.exit(f"capture en échec pour {g['id']}")
    return {'p2d': t2, 'p3d': t3, 'godot': t3, 'cote': t3}, d


def planche(dossier, ts, sortie):
    s = Image.new('RGB', (L * COLS, H * RANGS), (240, 230, 214))
    for i, t in enumerate(ts):
        im = Image.open(os.path.join(dossier, f'v-{t}.png')).convert('RGB')
        im = im.crop((0, 0, 960, 486)).resize((L, H), Image.LANCZOS)  # sans la barre du lecteur
        s.paste(im, ((i % COLS) * L, (i // COLS) * H))
    s.save(sortie, 'JPEG', quality=80, optimize=True)
    return os.path.getsize(sortie)


os.makedirs(SORTIE, exist_ok=True)
donnees = dict(l=L, h=H, cols=COLS, colonnes=COLONNES, gestes=[])
for g in GESTES:
    ts, d = capturer(g)
    poids = 0
    for c in COLONNES:
        poids += planche(d[c['id']], ts[c['id']], os.path.join(SORTIE, f"{g['id']}-{c['id']}.jpg"))
    a2, b2, a3, b3 = g['d2'][0], g['d2'][-1], g['d3'][0], g['d3'][-1]
    donnees['gestes'].append(dict(
        id=g['id'], nom=g['nom'], n=sum(g['images']),
        t={k: [float(x) for x in v] for k, v in ts.items()},
        defauts=dict(p2d=defauts2(a2, b2), p3d=defauts3(R3D, a3, b3), godot=defauts3(RGODOT, a3, b3)),
    ))
    print(f"{g['id']} : {sum(g['images'])} images par piste, {poids / 1e6:.1f} Mo", flush=True)
json.dump(donnees, open(os.path.join(SORTIE, 'donnees.json'), 'w'), ensure_ascii=False)
print('fini')
