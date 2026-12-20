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

    # 5. L'image : assez remplie pour que le détail soit net.
    if couvert < 0.3:
        avis.append(f'l\'image de couleurs n\'est remplie qu\'à {couvert * 100:.0f} %')
    for e in erreurs:
        log('ERREUR  ', e)
    for a in avis:
        log('à voir  ', a)
    if not erreurs and not avis:
        log('contrôle de fabrication : rien à signaler')
    return dict(erreurs=erreurs, avis=avis, imageRemplie=round(couvert, 3))
