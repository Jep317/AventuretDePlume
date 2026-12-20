# Le contrôle de fabrication : ce que l'on vérifie sur un modèle dès qu'il sort de l'atelier,
# avant de le montrer. Il ne juge pas la beauté : il attrape ce qui casse plus tard en scène.
import numpy as np

from .atelier import log


def verifier(o, geo, WEIGHTS, couvert, notes):
    erreurs = [n['quoi'] for n in notes if n['grave']]
    avis = [n['quoi'] for n in notes if not n['grave']]
    VERTS, pieces = geo['VERTS'], geo['pieces']

    # 1. Chaque forme décrite se voit-elle encore sur la peau ?
    for pc in pieces:
        if 'paint' in pc or pc.get('qui') is not None:
            continue
        qui = np.argmin(np.stack([p.sdf(pc['verts']) for p in pc['parts']], axis=1), axis=1)
        for i, p in enumerate(pc['parts']):
            if not (qui == i).any() and not getattr(p, 'cachee', False):
                avis.append(f'la forme « {p.nom} » est entièrement recouverte par d\'autres : elle ne se voit pas')

    if o.bones:
        NV = len(VERTS)
        noms = list(WEIGHTS)
        G = np.zeros((NV, len(noms)))
        for j, nom in enumerate(noms):
            for idx, w in WEIGHTS[nom]:
                G[idx, j] = w
        # 2. Chaque point dépend d'au moins un os, et la somme fait 1.
        somme = G.sum(axis=1)
        if (np.abs(somme - 1) > 1e-3).any():
            erreurs.append(f'{int((np.abs(somme - 1) > 1e-3).sum())} points de peau n\'ont pas de poids complets')
        # 3. Un os qui ne déforme rien est un os oublié (ou une forme oubliée).
        propres = o.bones if o.genre != 'piece' else {k: b for k, b in o.bones.items() if k not in o.pour.bones}
        for nom, b in propres.items():
            if b['deform'] and nom not in WEIGHTS:
                avis.append(f'l\'os « {nom} » ne déforme aucun point de la peau')
        # 4. La peau soudée entre deux os qui ne se suivent pas : deux doigts collés, un bras pris
        #    dans le ventre. Cela ne se voit pas au repos et s'étire dès que l'un des deux bouge.
        parent = {k: b['parent'] for k, b in o.bones.items()}

        def lies(a, b):
            return parent.get(a) == b or parent.get(b) == a or parent.get(parent.get(a)) == b or parent.get(parent.get(b)) == a
        paires = {}
        ordre = np.argsort(-G, axis=1)[:, :2]
        w2 = np.take_along_axis(G, ordre, axis=1)
        # (une pièce posée sur un seul os n'a qu'une colonne de poids : rien à comparer)
        m = w2[:, 1] > 0.25 if G.shape[1] > 1 else np.zeros(len(G), bool)
        for a, b in ordre[m]:
            na, nb = sorted((noms[a], noms[b]))
            if not lies(na, nb) and (na, nb) not in getattr(o, 'soudures_admises', ()):
                paires[(na, nb)] = paires.get((na, nb), 0) + 1
        for (na, nb), c in sorted(paires.items(), key=lambda kv: -kv[1]):
            if c >= 8:
                avis.append(f'peau soudée entre « {na} » et « {nb} » ({c} points) : elle s\'étirera si l\'un bouge sans l\'autre')

    # 5. Le pouce, fermé à fond, ne doit entrer dans aucun doigt de sa main, ouvert, à moitié ou fermé à
    #    fond (le geste de la pomme ferme tout à 100 %). Le contrôle des tableaux ne compare pas les
    #    doigts d'une même main entre eux (ils sont voisins par construction) : c'est ici qu'on le voit.
    for nom, m in o.info.get('mains', {}).items():
        jeu = pouce_doigts(o, m)
        for doigt, g, d in jeu:
            if d < -0.002:
                erreurs.append(f'main {nom} : le pouce fermé à fond entre de {-d * 1000:.0f} mm dans le doigt {doigt} (doigts fermés à {g * 100:.0f} %)')
        if jeu:
            log(f'main {nom} : jeu pouce-doigts à pleine fermeture, au plus serré {min(d for _, _, d in jeu) * 1000:+.1f} mm')

    # 6. L'image : assez remplie pour que le détail soit net.
    if couvert < 0.3:
        avis.append(f'l\'image de couleurs n\'est remplie qu\'à {couvert * 100:.0f} %')
    for e in erreurs:
        log('ERREUR  ', e)
    for a in avis:
        log('à voir  ', a)
    if not erreurs and not avis:
        log('contrôle de fabrication : rien à signaler')
    return dict(erreurs=erreurs, avis=avis, imageRemplie=round(couvert, 3))


def pouce_doigts(o, m):
    """Le jeu (peau contre peau, rayons rPeau) entre la moitié du bout du pouce fermé à fond et chaque phalange de chaque doigt,
    pour des doigts ouverts, à moitié, fermés : [(doigt, fermeture, jeu en mètres)]."""
    from .base import axis_angle, segments
    H, B = o.hinges, o.bones
    p = m['pouce']
    if p['os'] not in H:
        return []
    h = H[p['os']]
    tb = B[p['os']]['tete']
    tp = tb + axis_angle(h['axe'], h['a'] - h['de']) @ (B[p['os']]['bout'] - tb)
    tb = (tb + tp) / 2   # la moitié du bout : la racine du pouce est fondue dans la paume
    rp = p.get('rPeau', p['r'])
    out = []
    for i, c in enumerate(m['chaine']):
        na, nb = c['os']
        for g in (0.0, 0.5, 1.0):
            a1 = (H[na]['a'] - H[na]['de']) * g
            a2 = a1 + (H[nb]['a'] - H[nb]['de']) * g
            p0 = B[na]['tete']
            p1 = p0 + axis_angle(H[na]['axe'], a1) @ (B[na]['bout'] - p0)
            p2 = p1 + axis_angle(H[nb]['axe'], a2) @ (B[nb]['bout'] - B[nb]['tete'])
            d = min(segments(tb, tp, p0, p1), segments(tb, tp, p1, p2)) - rp - c.get('rPeau', c['r'])
            out.append((i + 1, g, d))
    return out
