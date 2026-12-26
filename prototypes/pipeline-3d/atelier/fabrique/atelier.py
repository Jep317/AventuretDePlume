# L'atelier : fait d'une description (fabrique/ouvrage.py) un modèle pour le jeu, avec Blender
# sans écran. Les mêmes étapes pour un personnage, une pièce portée, un objet :
#   1. fondre les formes de chaque morceau en une peau (remaillage par voxels), l'alléger ;
#   2. déplier la peau (UV), planche par planche ;
#   3. peindre l'image de couleurs, forme par forme ;
#   4. poser le squelette et calculer de quel os dépend chaque point ;
#   5. ajouter les retouches de forme (expressions) et les mouvements ;
#   6. écrire : .glb (peau, os, mouvements), .png (couleurs), .json (fiche pour le jeu),
#      .blend (retouchable à la main), .npz (la peau, pour repeindre une tenue sans tout refaire) ;
#   7. contrôler ce qui vient d'être fabriqué (fabrique/verifier.py).
import json
import math
import os
import time

import bpy
import numpy as np
from mathutils import Quaternion, Vector
from PIL import Image

from .base import B3, G3, L, unit

T0 = time.time()


def log(*a):
    print(f'[{time.time() - T0:6.1f} s]', *a, flush=True)


def new_object(scene, nom, verts, faces):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([tuple(p) for p in B3(verts)], [], [tuple(int(i) for i in f) for f in faces])
    me.update()
    ob = bpy.data.objects.new(nom, me)
    scene.collection.objects.link(ob)
    return ob


def activate(scene, ob):
    for o in scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def composantes(n, faces):
    lab = np.arange(n)
    e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    while True:
        m = np.minimum(lab[e[:, 0]], lab[e[:, 1]])
        new = lab.copy()
        np.minimum.at(new, e[:, 0], m)
        np.minimum.at(new, e[:, 1], m)
        new = new[new]
        if np.array_equal(new, lab):
            return lab
        lab = new


def fondre(scene, parts, nom, tris, voxel, notes, plusieurs=False, garder=None):
    """Fond des formes en une seule peau. Ce qui ne touche pas le reste est signalé, jamais jeté en silence."""
    vs, fs, n = [], [], 0
    for p in parts:
        v, f = p.mesh()
        vs.append(v)
        fs.append(f + n)
        n += len(v)
    ob = new_object(scene, nom, np.concatenate(vs), np.concatenate(fs))
    activate(scene, ob)
    ob.data.remesh_voxel_size = voxel
    ob.data.remesh_voxel_adaptivity = 0
    bpy.ops.object.voxel_remesh()
    n0 = len(ob.data.polygons)
    m = ob.modifiers.new('lisse', 'SMOOTH')
    m.factor, m.iterations = 0.5, 4
    bpy.ops.object.modifier_apply(modifier='lisse')
    if garder is not None:
        # Autour d'une vraie bouche, la peau garde tous ses points (c'est là qu'elle se déforme) ; le reste est allégé.
        m = ob.modifiers.new('tri0', 'TRIANGULATE')
        bpy.ops.object.modifier_apply(modifier='tri0')
        co = np.zeros(len(ob.data.vertices) * 3)
        ob.data.vertices.foreach_get('co', co)
        fin = garder(G3(co.reshape(-1, 3)))
        vg = ob.vertex_groups.new(name='leger')
        vg.add(np.where(~fin)[0].tolist(), 1.0, 'REPLACE')
        vg.add(np.where(fin)[0].tolist(), 0.0, 'REPLACE')
        nfin = int(fin.sum()) * 2
        m = ob.modifiers.new('leger', 'DECIMATE')
        m.vertex_group = 'leger'
        m.vertex_group_factor = 50.0
        m.ratio = min(1.0, max(tris, nfin * 1.3) / len(ob.data.polygons))
        bpy.ops.object.modifier_apply(modifier='leger')
    else:
        m = ob.modifiers.new('leger', 'DECIMATE')
        m.ratio = min(1.0, tris / (2 * n0))
        bpy.ops.object.modifier_apply(modifier='leger')
        m = ob.modifiers.new('tri', 'TRIANGULATE')
        bpy.ops.object.modifier_apply(modifier='tri')
    me = ob.data
    v = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get('co', v)
    f = np.zeros(len(me.polygons) * 3, dtype=np.int64)
    me.polygons.foreach_get('vertices', f)
    bpy.data.objects.remove(ob)
    v, f = G3(v.reshape(-1, 3)), f.reshape(-1, 3)
    lab = composantes(len(v), f)
    ids, counts = np.unique(lab, return_counts=True)
    grand = ids[np.argmax(counts)]
    keep = lab == grand
    for i, c in zip(ids, counts):
        if i == grand:
            continue
        if plusieurs and c > 12:
            keep |= lab == i
            continue
        # Un morceau détaché : la forme la plus proche dit lequel. Petit, c'est une bulle prise entre
        # deux formes ; gros, c'est une forme qui ne touche pas le reste.
        P = v[lab == i]
        qui = parts[int(np.argmin([np.abs(p.sdf(P)).mean() for p in parts]))].nom
        notes.append(dict(grave=c > 40, quoi=f'{nom} : un morceau détaché de {c} points près de « {qui} » a été retiré' + (' (la forme ne touche pas le reste)' if c > 40 else '')))
    remap = -np.ones(len(v), int)
    remap[keep] = np.arange(keep.sum())
    fk = keep[f].all(axis=1)
    log(f'{nom} : {n0} carrés après fusion, {int(fk.sum())} triangles gardés, {len(ids)} morceau(x)')
    return v[keep], remap[f[fk]]


def assembler(parts):
    """Garde les formes telles quelles, bout à bout (meubles, objets à arêtes)."""
    vs, fs, qui, n = [], [], [], 0
    for i, p in enumerate(parts):
        v, f = p.mesh()
        vs.append(v)
        fs.append(f + n)
        qui.append(np.full(len(v), i))
        n += len(v)
    return np.concatenate(vs), np.concatenate(fs), np.concatenate(qui)


def deplier(scene, nom, verts, faces, angle=78.0, ranger='AABB', echelle=None):
    """Déplie un lot à part et range ses îles dans un carré : rend les coordonnées de chaque coin de triangle.
    `echelle` : par triangle, la finesse voulue dans l'image (1 : la même pour tous)."""
    tmp = new_object(scene, 'deplie-' + nom, verts, faces)
    activate(scene, tmp)
    tmp.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    if echelle is not None:
        bpy.ops.object.mode_set(mode='OBJECT')
        uv = np.zeros(len(tmp.data.loops) * 2)
        tmp.data.uv_layers[0].data.foreach_get('uv', uv)
        tmp.data.uv_layers[0].data.foreach_set('uv', (uv.reshape(-1, 3, 2) * echelle[:, None, None]).reshape(-1))
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, scale=True, margin_method='FRACTION', margin=0.004, shape_method=os.environ.get('RANGER', ranger))
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros(len(tmp.data.loops) * 2)
    tmp.data.uv_layers[0].data.foreach_get('uv', uv)
    lv = np.zeros(len(tmp.data.loops), dtype=np.int64)
    tmp.data.loops.foreach_get('vertex_index', lv)
    assert np.array_equal(lv.reshape(-1, 3), faces), 'l\'ordre des triangles a changé au dépliage'
    bpy.data.objects.remove(tmp)
    return uv.reshape(-1, 2)


# ─── La peinture ──────────────────────────────────────────────────────────────
def finesse(o, lot, cachee):
    """La finesse de chaque triangle (Objet.nettete) : une forme d'une seule couleur, ou une face que personne ne voit,
    n'a rien à montrer. Elle prend un quart de la finesse, et la place gagnée va aux faces dessinées."""
    e = []
    for pc in lot:
        T = pc['verts'][pc['faces']]
        n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])
        n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
        unie = np.array([p.paint is None for p in pc['parts']])[pc['qui'][pc['faces'][:, 0]]]
        k = np.where(unie, 0.25, 1.0)
        if cachee is not True:
            k[cachee(T.mean(axis=1), n)] = 0.25
        e.append(k)
    return np.concatenate(e)


def reporter(UV, FACES, W, H):
    """Pour chaque point de l'image : le triangle qui le couvre et où il tombe dedans."""
    px = UV.reshape(-1, 3, 2) * [W, H]
    face_at = -np.ones((H, W), dtype=np.int64)
    bary_at = np.zeros((H, W, 3), dtype=np.float32)
    prof_at = np.full((H, W), -9.0)
    vus = np.zeros((H, W), dtype=np.uint8)                   # combien de triangles contiennent franchement ce point
    for t in range(len(FACES)):
        (x0, y0), (x1, y1), (x2, y2) = px[t]
        den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(den) < 1e-12:
            continue
        ax, bx = max(int(math.floor(min(x0, x1, x2) - 1)), 0), min(int(math.ceil(max(x0, x1, x2) + 1)), W - 1)
        ay, by = max(int(math.floor(min(y0, y1, y2) - 1)), 0), min(int(math.ceil(max(y0, y1, y2) + 1)), H - 1)
        xs, ys = np.meshgrid(np.arange(ax, bx + 1) + 0.5, np.arange(ay, by + 1) + 0.5)
        w0 = ((y1 - y2) * (xs - x2) + (x2 - x1) * (ys - y2)) / den
        w1 = ((y2 - y0) * (xs - x2) + (x0 - x2) * (ys - y2)) / den
        w2 = 1 - w0 - w1
        h = abs(den)
        # distance au bord le plus proche, en points de l'image (négative dehors)
        dedans = np.minimum(np.minimum(w0 * h / math.hypot(x2 - x1, y2 - y1), w1 * h / math.hypot(x0 - x2, y0 - y2)), w2 * h / math.hypot(x1 - x0, y1 - y0))
        # un point juste dehors est pris tant qu'aucun triangle ne le contient mieux : les bords des îles sont couverts
        vus[ay:by + 1, ax:bx + 1] += dedans > 0.3
        cur = prof_at[ay:by + 1, ax:bx + 1]
        m = (dedans > -1.2) & (dedans > cur)
        if m.any():
            face_at[ay:by + 1, ax:bx + 1][m] = t
            cur[m] = dedans[m]
            bary_at[ay:by + 1, ax:bx + 1][m] = np.stack([w0[m], w1[m], w2[m]], axis=1)
    doubles = int((vus > 1).sum())
    log(f'peau dépliée : {doubles} points de l\'image partagés par deux endroits' + (' (des taches possibles : baisser `depliage`)' if doubles > 300 else ''))
    return face_at, bary_at, float((prof_at >= 0).mean())


def cache_bouche(o, pc, Pm, cm):
    """Ce que la tête et la mâchoire se cachent au repos prend la couleur de la bouche."""
    if 'machoire' not in o.morceaux:
        return
    if 'bouche' not in o.K:                      # pas de couleur dite : un intérieur sombre, commun à tous
        o.K['bouche'] = np.array([0.36, 0.15, 0.16])
    autres = o.parts('machoire') if pc['nom'] == 'tete' else (o.parts('tete') if pc['nom'] == 'machoire' else [])
    if not autres:
        return
    d = np.min(np.stack([p.sdf(Pm) for p in autres], axis=1), axis=1)
    cm[d < -0.002] = o.K['bouche']
    if pc['nom'] == 'machoire':                  # la langue (forme « langue » de la mâchoire) garde sa couleur
        for p in o.parts('machoire'):
            if p.nom == 'langue':
                k = p.sdf(Pm) < 0.003
                cm[k] = p.color(Pm[k])


def peindre(o, geo, tenue=None, fond=None):
    """Peint l'image de couleurs. `tenue` : nom de forme -> peinture, à la place de celle du corps nu."""
    VERTS, FACES, pieces, W, H = geo['VERTS'], geo['FACES'], geo['pieces'], geo['W'], geo['H']
    face_at, bary_at = geo['face_at'], geo['bary_at']
    ok = face_at >= 0
    tf = face_at[ok]
    bw = np.clip(bary_at[ok].astype(float), 0, None)
    bw /= bw.sum(axis=1)[:, None]
    P = (VERTS[FACES[tf]] * bw[:, :, None]).sum(axis=1)
    colors = np.zeros((len(P), 3))
    tenue = tenue or {}
    for pc in pieces:
        m = (tf >= pc['f0']) & (tf < pc['f1'])
        if not m.any():
            continue
        Pm = P[m]
        if 'paint' in pc:
            colors[m] = tenue.get(pc.get('nom'), pc['paint'])(Pm)      # œil, paupière : une tenue peut aussi les repeindre
            continue
        parts = pc['parts']
        if pc.get('qui') is not None:
            qui = pc['qui'][FACES[tf[m], 0] - pc['v0']]           # formes assemblées : chaque point sait d'où il vient
        else:
            qui = np.argmin(np.stack([p.sdf(Pm) for p in parts], axis=1), axis=1)
        cm = np.zeros((len(Pm), 3))
        for i, p in enumerate(parts):
            k = qui == i
            if k.any():
                cm[k] = tenue[p.nom](Pm[k]) if p.nom in tenue else p.color(Pm[k])
        cache_bouche(o, pc, Pm, cm)
        colors[m] = cm
    img = np.zeros((H, W, 3))
    img[ok] = colors
    plein = ok.copy()
    for _ in range(10):                                      # la couleur déborde un peu autour de chaque île
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            src = np.roll(plein, (dy, dx), axis=(0, 1))
            m = src & ~plein
            if m.any():
                img[m] = np.roll(img, (dy, dx), axis=(0, 1))[m]
                plein = plein | m
    img[~plein] = fond if fond is not None else colors.mean(axis=0)
    return Image.fromarray((np.clip(img[::-1], 0, 1) * 255 + 0.5).astype(np.uint8))


# ─── Les poids de la peau ─────────────────────────────────────────────────────
def poids_des_formes(Pv, parts, noms):
    """La forme la plus proche compte le plus ; le passage d'un os à l'autre se fait sur une
    largeur proportionnelle à l'épaisseur du membre."""
    G = np.zeros((len(Pv), len(noms)))
    for p in parts:
        g = np.exp(-(np.maximum(p.sdf(Pv), 0) / p.sig) ** 2)
        j = noms.index(p.os)
        G[:, j] = np.maximum(G[:, j], g)
    vide = G.sum(axis=1) < 1e-9
    if vide.any():                                           # trop loin de tout : la forme la plus proche l'emporte
        qui = np.argmin(np.stack([p.sdf(Pv[vide]) for p in parts], axis=1), axis=1)
        G[np.where(vide)[0], [noms.index(parts[i].os) for i in qui]] = 1.0
    return G / G.sum(axis=1)[:, None]


def poids(o, pieces, base=None):
    """De quel os dépend chaque point : rend nom d'os -> [(indices, poids)]."""
    W = {}
    for pc in pieces:
        idx = np.arange(pc['v0'], pc['v1'])
        if 'paint' in pc:
            W.setdefault(pc['os'], []).append((idx, np.ones(len(idx))))
            continue
        Pv, parts = pc['verts'], pc['parts']
        corps = [p for p in base.parts('corps', 'tete') if p.os in base.bones] if base is not None and any(p.epouse for p in parts) else []
        noms = sorted({p.os for p in parts} | {p.os for p in corps})
        if pc.get('qui') is not None:
            G = np.zeros((len(Pv), len(noms)))
            for i, p in enumerate(parts):
                G[pc['qui'] == i, noms.index(p.os)] = 1.0
        else:
            G = poids_des_formes(Pv, parts, noms)
            if corps:
                # Les points d'une forme qui « épouse » suivent la peau du personnage qui est dessous.
                qui = np.argmin(np.stack([p.sdf(Pv) for p in parts], axis=1), axis=1)
                ep = np.array([parts[i].epouse for i in qui])
                if ep.any():
                    G[ep] = poids_des_formes(Pv[ep], corps, noms)
            # deux passes de lissage le long de la peau
            f = pc['faces']
            e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
            e = np.concatenate([e, e[:, ::-1]])
            for _ in range(2):
                S = np.zeros_like(G)
                cnt = np.zeros(len(Pv))
                np.add.at(S, e[:, 0], G[e[:, 1]])
                np.add.at(cnt, e[:, 0], 1)
                G = 0.5 * G + 0.5 * S / np.maximum(cnt, 1)[:, None]
        # quatre os au plus par point
        ordre = np.argsort(-G, axis=1)
        garde = np.zeros_like(G, bool)
        np.put_along_axis(garde, ordre[:, :4], True, axis=1)
        G = np.where(garde & (G > 0.01), G, 0)
        G /= G.sum(axis=1)[:, None]
        for j, nom in enumerate(noms):
            m = G[:, j] > 0
            if m.any():
                W.setdefault(nom, []).append((idx[m], G[m, j]))
    return W


# ─── La fabrication ───────────────────────────────────────────────────────────
def fabriquer(o, out, base=None, mouvements=None):
    """Fabrique l'ouvrage `o` dans le dossier `out`. Rend la fiche écrite."""
    os.makedirs(out, exist_ok=True)
    chemin = lambda ext: os.path.join(out, f'{o.id}.{ext}')
    notes = []
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30

    # 1. Les morceaux de peau.
    pieces = []
    for m in o.morceaux.values():
        if not m['parts']:
            continue
        if m['mode'] == 'fondu':
            parts, garder = m['parts'], None
            b = m.get('bouche')
            if b is not None:                                 # les formes de la bouche sont remplacées par leur fonte, bouche ouverte
                parts = [p for p in parts if p not in b.formes] + [b]
                garder = b.fin
            v, f = fondre(scene, parts, m['nom'], m['tris'], m.get('voxel', o.voxel), notes, m['plusieurs'], garder)
            pieces.append(dict(nom=m['nom'], verts=v, faces=f, parts=parts, planche=m['planche'], lisse=m['lisse'], bouche=b))
        else:
            v, f, qui = assembler(m['parts'])
            pieces.append(dict(nom=m['nom'], verts=v, faces=f, parts=m['parts'], planche=m['planche'], lisse=m['lisse'], qui=qui))
    derniere = max(pc['planche'] for pc in pieces)
    for c in o.coques:
        pieces.append(dict(c, planche=derniere if c['planche'] is None else c['planche'], lisse=True))
    pieces.sort(key=lambda pc: pc['planche'])
    n = nf = 0
    for pc in pieces:
        pc['v0'], pc['f0'] = n, nf
        n += len(pc['verts'])
        nf += len(pc['faces'])
        pc['v1'], pc['f1'] = n, nf
    VERTS = np.concatenate([pc['verts'] for pc in pieces])
    FACES = np.concatenate([pc['faces'] + pc['v0'] for pc in pieces])
    ob = new_object(scene, o.id, VERTS, FACES)
    me = ob.data
    lisse = np.zeros(len(FACES), bool)
    for pc in pieces:
        lisse[pc['f0']:pc['f1']] = pc['lisse']
        if pc.get('qui') is not None and not pc['lisse']:      # formes assemblées : une forme `doux` est ronde, ses fonds plats restent plats
            qf = np.asarray(pc['qui'])[pc['faces'][:, 0]]
            for i, p in enumerate(pc['parts']):
                if getattr(p, 'doux', False):
                    k = pc['f0'] + np.flatnonzero(qf == i)
                    lisse[k if p.k != 'y' else k[np.arange(len(k)) % 4 < 2]] = True
    me.polygons.foreach_set('use_smooth', lisse.tolist())
    log(f'peau : {len(VERTS)} points, {len(FACES)} triangles')

    # 2. Déplier : une colonne de l'image par planche.
    planches = sorted({pc['planche'] for pc in pieces})
    NP = len(planches)
    me.uv_layers.new(name='UVMap')
    UV = np.zeros((len(me.loops), 2))
    for col, pl in enumerate(planches):
        lot = [pc for pc in pieces if pc['planche'] == pl]
        n0, vs, fs = 0, [], []
        for pc in lot:
            vs.append(pc['verts'])
            fc = pc['faces']
            b = pc.get('bouche')
            if b is not None and getattr(b, 'net', False):       # l'intérieur de la bouche : des points à lui, donc des îles à lui
                dans = b.dedans(pc['verts'][fc].mean(axis=1))
                vs.append(pc['verts'])
                fc = fc + (len(pc['verts']) * dans)[:, None]
            fs.append(fc + n0)
            n0 += sum(len(x) for x in vs) - n0
        uv = deplier(scene, lot[0]['nom'], np.concatenate(vs), np.concatenate(fs), min(66.0, o.depliage) if any(pc.get('qui') is not None for pc in lot) else o.depliage,
                     'CONCAVE' if o.genre == 'personnage' else 'AABB',   # serré pour un personnage (40 s), rapide pour le reste
                     finesse(o, lot, o.cachee) if getattr(o, 'cachee', None) else None)
        l0, l1 = lot[0]['f0'] * 3, lot[-1]['f1'] * 3
        UV[l0:l1, 0] = ((uv[:, 0] * 0.98 + 0.01) + col) / NP
        UV[l0:l1, 1] = uv[:, 1] * 0.98 + 0.01
    me.uv_layers[0].data.foreach_set('uv', UV.reshape(-1))
    loops = np.zeros(len(me.loops), dtype=np.int64)
    me.loops.foreach_get('vertex_index', loops)
    assert np.array_equal(loops.reshape(-1, 3), FACES), 'l\'ordre des triangles a changé'
    log('peau dépliée')

    # 3. Peindre.
    W, H = o.image * NP, o.image
    face_at, bary_at, couvert = reporter(UV, FACES, W, H)
    geo = dict(VERTS=VERTS, FACES=FACES, pieces=pieces, W=W, H=H, face_at=face_at, bary_at=bary_at)
    peindre(o, geo).save(chemin('png'), optimize=True)
    images = {'': f'{o.id}.png'}
    for nom, tenue in o.tenues.items():
        peindre(o, geo, tenue).save(chemin(f'{nom}.png'), optimize=True)
        images[nom] = f'{o.id}.{nom}.png'
    log(f'image peinte : {W} × {H}, {couvert * 100:.0f} % de la surface utilisée' + (f', tenues : {", ".join(o.tenues)}' if o.tenues else ''))

    # 4. Le squelette et les poids.
    FERME, COTE = VERTS.copy(), np.zeros(len(VERTS))          # la peau bouche fermée ; +1 lèvre du haut, -1 lèvre du bas, 0 ailleurs
    ao = None
    WEIGHTS = {}
    if o.bones:
        arm = bpy.data.armatures.new('Squelette')
        ao = bpy.data.objects.new(o.id + 'Squelette', arm)
        scene.collection.objects.link(ao)
        activate(scene, ao)
        bpy.ops.object.mode_set(mode='EDIT')
        for nom, b in o.bones.items():
            eb = arm.edit_bones.new(nom)
            eb.head, eb.tail = Vector(B3(b['tete'])), Vector(B3(b['bout']))
            eb.roll = 0
            eb.use_deform = b['deform']
        for nom, b in o.bones.items():
            if b['parent']:
                arm.edit_bones[nom].parent = arm.edit_bones[b['parent']]
        bpy.ops.object.mode_set(mode='OBJECT')
        WEIGHTS = poids(o, pieces, base)
        for pc in pieces:
            if pc.get('bouche') is None:
                continue
            # La bouche se referme : les points prennent leur place fermée, et suivent l'os de la mâchoire d'autant.
            C, wj, bas, milieu = pc['bouche'].souder(pc['verts'])
            idx = np.arange(pc['v0'], pc['v1'])
            for nom in list(WEIGHTS):
                WEIGHTS[nom] = [(i, w * (1 - wj[i - pc['v0']])) if len(i) and i[0] >= pc['v0'] and i[-1] < pc['v1'] else (i, w) for i, w in WEIGHTS[nom]]
            k = wj > 0
            WEIGHTS.setdefault('jaw', []).append((idx[k], wj[k]))
            FERME[idx] = C
            COTE[idx] = np.where(bas, -1.0, 1.0) * milieu
        me.vertices.foreach_set('co', B3(FERME).reshape(-1))
        me.update()
        for nom, lots in WEIGHTS.items():
            vg = ob.vertex_groups.new(name=nom)
            for idx, w in lots:
                for i, x in zip(idx.tolist(), w.tolist()):
                    vg.add([i], x, 'REPLACE')
        ob.parent = ao
        md = ob.modifiers.new('Squelette', 'ARMATURE')
        md.object = ao
        log(f'squelette posé : {len(WEIGHTS)} os déforment la peau')

    # La matière : une seule, avec l'image.
    mat = bpy.data.materials.new(o.id)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(nd for nd in nt.nodes if nd.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = 0.82
    bsdf.inputs['Metallic'].default_value = 0.0
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(chemin('png'))
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    me.materials.append(mat)

    # 5a. Les retouches de forme : des clés de forme, que le jeu dose de 0 à 1.
    if o.retouches:
        ob.shape_key_add(name='Basis')
        ferme_ = 1.0                                              # ce qui ne se déforme pas (o.raides : nom de forme -> largeur du fondu autour) : la truffe
        for nom, large in getattr(o, 'raides', {}).items():
            t = np.clip(o.part(nom).sdf(FERME) / large, 0, 1)
            ferme_ = ferme_ * t * t * (3 - 2 * t)
        dure = np.zeros(len(FERME), bool)                    # l'œil et ses paupières ne se déforment pas : une joue qui monte pousserait l'œil à travers la paupière
        for pc in pieces:
            dure[pc['v0']:pc['v1']] = 'paint' in pc
        for nom, touches in o.retouches.items():
            D = np.zeros_like(FERME)
            for c, r, d, cote in touches:
                k = np.clip(1 - (np.linalg.norm(FERME - c, axis=1) / r) ** 2, 0, 1) ** 2 * ferme_
                if cote:
                    k = k * np.clip(COTE if cote == 'haut' else -COTE, 0, 1)
                D += k[:, None] * d
            D[dure] = 0
            sk = ob.shape_key_add(name=nom)
            sk.data.foreach_set('co', B3(FERME + D).reshape(-1))
            sk.value = 0.0

    # 5b. Les mouvements du corps.
    clips = []
    if ao is not None and mouvements:
        clips = cles(scene, o, ao, mouvements)

    # 6. Écrire.
    bpy.ops.wm.save_as_mainfile(filepath=chemin('blend'))
    activate(scene, ao or ob)
    ob.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=chemin('glb'), export_format='GLB', use_selection=True, export_yup=True,
        export_image_format='NONE', export_materials='EXPORT', export_texcoords=True, export_normals=True, export_tangents=False,
        export_skins=ao is not None, export_def_bones=True, export_all_influences=False,
        export_morph=bool(o.retouches), export_morph_normal=False,
        export_animations=bool(clips), export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_frame_range=False,
        export_optimize_animation_size=True, export_anim_single_armature=True,
    )
    np.savez_compressed(chemin('npz'), VERTS=VERTS, FACES=FACES, UV=UV)

    # La fiche : ce que le jeu doit savoir.
    volumes = [p.volume() for p in o.parts() + getattr(o, 'volumes_seuls', []) if p.proxy]
    fiche = dict(id=o.id, nom=o.nom, genre=o.genre, images=images)
    if o.bones:
        fiche['os'] = {nom: dict(tete=L(b['tete']), bout=L(b['bout']), parent=b['parent']) for nom, b in o.bones.items() if b['deform']}
        fiche['charnieres'] = {nom: dict(axe=L(h['axe']), de=round(h['de'], 4), a=round(h['a'], 4)) for nom, h in o.hinges.items()}
    fiche['volumes'] = volumes
    if o.genre == 'personnage' and WEIGHTS:
        rayons_peau(o, VERTS, WEIGHTS)
    fiche.update(renseignements(o))
    if clips:
        fiche['mouvements'] = clips
    fiche['mesures'] = dict(points=int(len(VERTS)), triangles=int(len(FACES)), os=len(WEIGHTS), image=[W, H], formes=len(o.parts()) + len(o.coques),
                            blender=bpy.app.version_string, glb=os.path.getsize(chemin('glb')), png=os.path.getsize(chemin('png')), secondes=round(time.time() - T0, 1))

    # 7. Contrôler ce qui vient d'être fabriqué.
    from .verifier import verifier
    fiche['controle'] = verifier(o, geo, WEIGHTS, couvert, notes)
    with open(chemin('json'), 'w') as fj:
        json.dump(fiche, fj, ensure_ascii=False, separators=(',', ':'))
    for ext in ('glb', 'png', 'json'):
        log(f'{o.id}.{ext} : {os.path.getsize(chemin(ext)) / 1000:.0f} ko')
    return fiche


def rayons_peau(o, VERTS, WEIGHTS):
    """Le vrai rayon de la peau de chaque doigt et du pouce (98 % des points de la peau d'une phalange en
    sont à moins), écrit dans la fiche (rPeau) à côté du rayon des formes (r). La peau fondue est plus
    grosse que les formes (1 à 3 mm au bout des doigts) : un geste qui serre une chose mince entre deux
    doigts doit le savoir, sinon les doigts entrent dans la chose (audit de la poste, 21/12)."""
    noms = list(WEIGHTS)
    G = np.zeros((len(VERTS), len(noms)))
    for j, nom in enumerate(noms):
        for idx, w in WEIGHTS[nom]:
            G[idx, j] = w
    qui = np.argmax(G, axis=1)

    def rayon(os_):
        r = 0.0
        for nom in os_:
            if nom not in noms:
                continue
            P = VERTS[qui == noms.index(nom)]
            if not len(P):
                continue
            a, b = o.bones[nom]['tete'], o.bones[nom]['bout']
            ab = b - a
            t = np.clip((P - a) @ ab / (ab @ ab), 0, 1)
            r = max(r, float(np.percentile(np.linalg.norm(P - (a + t[:, None] * ab), axis=1), 98)))
        return round(r, 5)
    for m in o.info['mains'].values():
        for c in m['chaine']:
            c['rPeau'] = rayon(c['os'])
        m['pouce']['rPeau'] = rayon([m['pouce']['os']])
        if m.get('plumes'):
            # Un bout d'aile : une plume est large et mince, et c'est par son épaisseur qu'elle touche. Le rayon de prise est
            # celui des formes, pas la demi-largeur (sinon le pouce et les plumes s'arrêteraient à 1 cm de ce qu'ils tiennent).
            for c in (*m['chaine'], m['pouce']):
                c['rPeau'] = round(0.97 * m['pouce']['r'], 5)      # le rayon des mains d'avant : les gestes déjà réglés ne changent pas


def renseignements(o):
    """Les renseignements propres à chaque genre d'ouvrage, arrondis pour la fiche."""
    i, r = o.info, {}
    if o.genre == 'personnage':
        r['mains'] = {nom: dict(os=m['os'], poignet=L(m['poignet']), doigts=L(m['doigts']), paume=L(m['paume']), travers=L(m['travers']), centre=L(m['centre']), demiEpaisseur=m['demiEpaisseur'],
                                forme=dict(centre=L(m['forme']['centre']), rayons=[round(x, 4) for x in m['forme']['rayons']]),
                                chaine=[dict(base=L(c['base']), dir=L(c['dir']), axe=L(c['axe']), len=c['len'], r=round(c['r'], 5), rPeau=c.get('rPeau', round(c['r'], 5)), os=c['os']) for c in m['chaine']],
                                pouce=dict(base=L(m['pouce']['base']), dir=L(m['pouce']['dir']), len=m['pouce']['len'], r=m['pouce']['r'], rPeau=m['pouce'].get('rPeau', m['pouce']['r']), os=m['pouce']['os'])) for nom, m in i['mains'].items()}
        r['bras'] = {nom: dict(epaule=L(b['epaule']), coude=L(b['coude']), poignet=L(b['poignet']), charniere=L(b['charniere']), os=b['os']) for nom, b in i['bras'].items()}
        r['pieds'] = {nom: dict(cheville=L(b['cheville']), hanche=L(b['hanche']), genou=L(b['genou']), os=b['os']) for nom, b in i['pieds'].items()}
        r['yeux'] = {nom: dict(centre=L(b['centre']), regard=L(b['regard']), pivot=L(b['pivot']), haut=L(b['haut']), os=b['os'], libre=b['libre']) for nom, b in i['yeux'].items()}
        r['visage'] = i['visage']
        r['expressions'] = o.expressions
        r['retouches'] = list(o.retouches)
        r['ancres'] = {nom: {k: (L(v) if isinstance(v, np.ndarray) else v) for k, v in a.items()} for nom, a in i['ancres'].items()}
        r['amplitudes'] = [dict(os=a['os'], axe=L(a['axe']), de=round(a['de'], 4), a=round(a['a'], 4)) for a in o.amplitudes]
        r['cou'] = o.cou
        r['parole'] = o.parole
        r['brasAuRepos'] = round(o.bras_bas(), 4)
        r['tenue'] = list(getattr(o, 'pieces', []))   # ce qu'il porte d'habitude : le contrôle du personnage seul l'essaie ainsi
        r['taille'] = round(float(max(p.c[1] + p.r[1] for p in o.parts('tete') if p.k == 'e')), 4)
    if o.genre == 'piece':
        r['pour'], r['emplacement'] = o.pour.id, o.emplacement
        if 'couleurs' in i:
            r['couleurs'] = i['couleurs']
        if 'tasse' in i:
            r['tasse'] = [dict(prend=[q.volume() for q in t['prend']], dans=[q.volume() for q in t['dans']], marge=t['marge']) for t in i['tasse']]
        if 'plie' in i:
            r['plie'] = [dict(os=x['os'], axe=L(x['axe']), angle=round(float(x['angle']), 4)) for x in i['plie']]
        r['osEnPlus'] = {nom: dict(tete=L(b['tete']), bout=L(b['bout']), parent=b['parent']) for nom, b in o.bones.items() if nom not in o.pour.bones}
    if o.genre == 'objet':
        r['prises'], r['appuis'], r['pose'] = i['prises'], i['appuis'], i['pose']
        if i.get('luisant') is not None:
            r['luisant'] = i['luisant']            # une matière mouillée (la boue) : sa rugosité à l'écran (src/rendu.ts)
        if i.get('etiquettes'):
            r['etiquettes'] = i['etiquettes']
        if i.get('decor'):
            r['decor'] = True
        if i.get('teintes'):
            r['teintes'] = i['teintes']            # ce que le jeu peut repeindre (l'image « masque ») : la couleur de chaque rôle
        if i.get('places'):
            r['places'] = i['places']
        for k in ('zones', 'accroches', 'tourne', 'cadran', 'dents'):   # tourne : src/tourner.ts ; cadran : src/montres.ts
            if i.get(k):
                r[k] = i[k]
    if 'souples' in i:
        r['souples'] = [dict(nom=s['nom'], os=s['os'], dir=L(s['dir']), chutes=s['chutes'], rayons=s['rayons'], evite=s['evite'], parent=s['parent'], bout=s['bout']) for s in i['souples']]
    return r


# ─── Les mouvements ───────────────────────────────────────────────────────────
def cles(scene, o, ao, mouvements):
    """Écrit les mouvements (fabrique/mouvements.py) en actions Blender, une piste par mouvement."""
    arm = ao.data
    activate(scene, ao)
    bpy.ops.object.mode_set(mode='POSE')
    for pb in ao.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    REST = {b.name: b.matrix_local.to_quaternion() for b in arm.bones}
    for nom in 'LR':
        c = ao.pose.bones['shin' + nom].constraints.new('IK')     # les pieds restent posés : la jambe suit
        c.target, c.subtarget, c.chain_count = ao, 'ikFoot' + nom, 2
        c = ao.pose.bones['foot' + nom].constraints.new('COPY_ROTATION')
        c.target, c.subtarget = ao, 'ikFoot' + nom

    def q_of(rots):
        q = Quaternion()
        for axis, angle in rots:
            q = Quaternion(Vector(B3(unit(axis))), angle) @ q
        return q

    def key(frame, pose, libres=False):
        """Une pose : pour chaque os, des rotations (axe du jeu, angle) et un déplacement, par rapport au repos.
        libres : les pieds ne restent pas posés (nage) ; la contrainte qui les garde au sol est coupée."""
        for nom in 'LR':
            for c in (ao.pose.bones['shin' + nom].constraints[-1], ao.pose.bones['foot' + nom].constraints[-1]):
                c.influence = 0.0 if libres else 1.0
                c.keyframe_insert('influence', frame=frame)
        for pb in ao.pose.bones:
            if not arm.bones[pb.name].use_deform:
                continue
            sp = pose.get(pb.name, {})
            r = REST[pb.name]
            pb.rotation_quaternion = r.inverted() @ q_of(sp.get('rot', [])) @ r
            pb.location = r.inverted() @ Vector(B3(sp.get('loc', (0, 0, 0))))
            pb.keyframe_insert('rotation_quaternion', frame=frame)
            if pb.name == 'hips':
                pb.keyframe_insert('location', frame=frame)

    ao.animation_data_create()
    ad = ao.animation_data
    faits, fiche = [], []
    for mv in mouvements:
        act = bpy.data.actions.new(mv['nom'])
        ad.action = act
        for f, p in mv['images']:
            key(f, {k: v for k, v in p.items() if k in o.bones}, mv.get('pieds') == 'libres')
        faits.append((act, mv['images'][-1][0]))
        fiche.append(dict(nom=mv['nom'], genre=mv['genre'], duree=round(mv['images'][-1][0] / 30, 4), quoi=mv['quoi'],
                          **{c: mv[c] for c in ('pieds', 'fond') if c in mv}))
    bpy.ops.object.mode_set(mode='OBJECT')
    ad.action = None
    for a, fin in faits:
        tr = ad.nla_tracks.new()
        tr.name = a.name
        st = tr.strips.new(a.name, 0, a)
        st.action_frame_start, st.action_frame_end = 0, fin
        tr.mute = True
    scene.frame_start, scene.frame_end = 0, max(f for _, f in faits)
    return fiche
