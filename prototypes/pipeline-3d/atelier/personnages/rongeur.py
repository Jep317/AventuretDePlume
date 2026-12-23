# La base commune « petit rongeur » : souris et loirs de la rue de Mirabou.
# Partie d'ondine.py (mammifère debout), réduite (échelle `k`) et rendue plus ronde : grosse tête,
# petit corps. Ce fichier n'est pas un personnage : mila.py, milo.py, lucie.py, lucien.py l'appellent
# avec leurs variantes (espèce, pelage, tenue peinte, accessoire), pour être différents au premier
# coup d'œil tout en partageant le squelette, les mains, le visage et les réglages.
#
#   espece  'souris' : grandes oreilles rondes, museau pointu, truffe rose, longue queue fine
#           'mulot'  : la forme de la souris (oreilles un peu plus petites, yeux plus grands), pelage
#                      roux au dos et ventre blanc, queue brune dessus et claire dessous
#           'loir'   : oreilles moyennes, museau court, cernes sombres, grosse queue touffue,
#                      paupières mi-closes (l'air ensommeillé), parole lente
#           'ecureuil' : oreilles dressées en pointe avec leurs pinceaux, museau court, yeux grands
#                      ouverts, très grand panache qui remonte derrière le dos jusqu'à la tête
#           'taupe'  : poil ras de velours, tout petits yeux, oreilles cachées dans le poil, long
#                      museau rose, grandes mains de fouisseuse aux griffes claires, queue courte
#           'marmotte' : petites oreilles rondes plaquées, museau court, deux grandes incisives,
#                      queue courte et touffue
#           'chevre' : pas un rongeur, mais la même base de petit mammifère debout (21/12, nuit de tempête) :
#                      long museau, oreilles à l'horizontale, petite queue relevée, sabots ; avec
#                      cornes=<taille> et barbiche=True
#           'herisson' : pas un rongeur non plus (22/12, Pépin) : petites oreilles rondes, museau pointu,
#                      truffe sombre, piquants sur le crâne et le dos (morceaux à part, couleur `piquant`,
#                      pointe `piquantBout`), queue minuscule
#           'ane', 'cheval' : la chèvre sans cornes (23/12, courrier du jour) : naseaux, crinière (morceau à part,
#                      couleur `criniere`), sabots ronds ; l'âne : longues oreilles dressées, tour des yeux clair,
#                      queue à toupet ; le cheval : petites oreilles, liste blanche, toupet et queue de crins
#           'chien'  : oreilles tombantes (couleur `oreille`), une tache autour de l'œil gauche, truffe
#                      noire, petite queue en l'air
#   en plus  lunettes=True (rondes, cerclées, devant les yeux), clochette=True (collier et clochette)
#   tenue   'robe' | 'salopette' | 'pull' | 'chemise' (peintes), avec col, écharpe ou rayures
#           genre 'grenouillere' : un pyjama de bébé en tricot, des poignets aux chevilles
#           marques : taches=True (taches de rousseur), pansement=True (au genou gauche),
#           confiture=True (une trace sur le museau), bavoir=True
#           options : tablier=True (tablier à bavette noué, poche), farine=True (poussière de farine
#           sur le tablier, les manches, les mains), manches=<longueur> (manches retroussées)
#           options aussi : longue=True (robe jusqu'aux genoux), chale=True (châle tricoté sur les épaules,
#           pointe dans le dos, frange)
#   chapeau 'noeud' | 'casquette' | 'casquette_envers' | 'beret' | 'epi' | 'bonnet_nuit' | 'fleur' | 'bonnet_meunier'
#           | 'lunettes_aviateur' | 'bandeau' | 'chignon' | None (morceau à part, non surveillé)
#   outil   'marteau' | None : un petit outil glissé dans la poche du tablier (morceau à part)
#           'flute' : une petite flûte de bois tenue dans la main gauche (morceau à part ; la droite reste libre pour
#           prendre, comme chez tous) ; la main qui la
#           tient reste fermée dans tous les mouvements (p.tient, mouvements.py)
import numpy as np

from fabrique.base import SIDES, C, Cy, E, Ry, Rz, V, Xl, Yu, Zf, ellipse, euler, piqure, poil_sur, trame_sur, tricot_sur
from fabrique.ouvrage import Personnage


def rongeur(ident, nom, *, espece, couleurs, tenue, chapeau=None, outil=None, k=0.8, ecran=None,
            tete=1.0, jambes=1.0, ventre=1.0, oreilles=1.0, main=None, sourire=0.6, paupiere=1.0, aisance=None,
            museau=1.0, grands_yeux=1.0, sourcils=0.2, sourcil_haut=(0.0, 0.0), gestes=(),
            cornes=0.0, barbiche=False, lunettes=False, clochette=False, vrai=True, bouche=None):
    souris = espece in ('souris', 'mulot')
    mulot = espece == 'mulot'
    loir = espece == 'loir'
    ecureuil = espece == 'ecureuil'
    taupe = espece == 'taupe'
    marmotte = espece == 'marmotte'
    chevre = espece == 'chevre'
    herisson = espece == 'herisson'
    ane, cheval, chien = espece == 'ane', espece == 'cheval', espece == 'chien'
    equide = ane or cheval

    def v(x, y, z):
        return V(x, y, z) * k

    def r(x):
        return x * k

    # Le visage, pour que des frères et sœurs ne se ressemblent pas trait pour trait : `museau` (plus court
    # chez un bébé), `grands_yeux` (plus grands), `sourcils` (combien le bout intérieur monte : 0 sérieux, 0,35
    # rêveur ou inquiet), `sourcil_haut` (gauche, droite : un sourcil plus haut que l'autre, l'air malin).
    # Les proportions (un enfant n'est pas un adulte réduit) : `tete` grossit la tête et tout ce qu'elle
    # porte, `jambes` allonge ou raccourcit les jambes, `ventre` (au plus 1 : un ventre plus gros que la
    # base traverse les cuisses accroupi) amincit le tronc, `oreilles` les agrandit.
    kh = k * tete

    def vh(x, y, z):
        return V(x, y, z) * kh

    def rh(x):
        return x * kh

    # La main garde presque la taille de celle d'Ondine : plus petite, le pouce fermé entre de 2 mm dans
    # le doigt voisin (la fusion en voxels de 4 mm ne suit plus) ; de grandes mains vont bien aux petits.
    # Plus petite, il faut aussi des voxels plus fins pour la fusion : la taille de voxel suit la main.
    km = max(k, 0.92) if main is None else main
    MAIN = dict(xs=[km * -0.031, 0, km * 0.031], y=km * 0.072, len=[km * 0.034, km * 0.03], r=km * 0.0135, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2,
                thumb=dict(x=km * 0.042, y=km * 0.022, z=km * 0.005, len=km * 0.032))

    p = Personnage(ident, nom, voxel=0.004 * min(1.0, km / 0.92))
    base = dict(fur='#A8A29C', furDark='#7E7770', cream='#F3E6D6', nose='#E58A98', pink='#F2AFB5', earIn='#F2AFB5',
                ink='#2D2330', eye='#FFFDF6', iris='#3A2A20', irisLight='#6A4A36', pupil='#100A08', bouche='#7A3333',
                habit='#E7849A', habitDeep='#C9637B', motif='#FFFFFF', col='#FFFFFF', echarpe='#F2C542', echarpeDeep='#D9A21E',
                chapeau='#D6404E', chapeauDeep='#A82E3B', cerne='#5E5852', pantalon='#6B5A4A',
                pad='#D98A95', couture='#FFF6E8', bouton='#E3B544', piece='#B89A6A',
                tablier='#EDE4D3', tablierDeep='#C9B99C', farine='#FBF8F1', queue=None, queueDessous=None,
                bois='#9A6B3F', fer='#6E7378', griffe=None, sabot='#4A3E36', corne='#D9CBAE', corneDeep='#A8977A',
                cloche='#E2B64C', collier='#C0392B', monture='#5A3A26', cheveux='#D8D4D0', verre='#9CC7D9', cuir='#7A4E2E',
                piquant='#6B4A32', piquantBout='#EADBC0', criniere='#3E342E', oreille=None)
    base.update(couleurs)
    if base['oreille'] is None:
        base['oreille'] = base['fur']
    if base['griffe'] is None:
        base['griffe'] = base['pad']
    if base['queue'] is None:
        base['queue'] = base['nose']
    if base['queueDessous'] is None:
        base['queueDessous'] = base['queue']
    K = p.couleurs(**base)
    M = p.bipede(cheville=r(0.04), hanche=(r(0.08) * min(1.0, ventre), r(0.04)), cuisse=r(0.14) * jambes, jambe=r(0.14) * jambes, taille=r(0.14), cou=r(0.2), epaule=(r(0.15), r(0.15)),
                 bras=r(0.165), avantbras=r(0.165), main=r(0.08), ecart_bras=49.0, pied=(0, r(-0.01), r(0.09)))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    # Une grosse tête ronde : c'est elle qui rend ces petits habitants mignons et lisibles de loin.
    HEADC, HEADR = NECK + vh(0, 0.14, 0), vh(0.168, 0.162, 0.162)

    # Le tronc : la tenue peinte ------------------------------------------------------------------
    BELLYC, BELLYR = HIPS + v(0, 0.075, 0.01), v(0.175, 0.18, 0.165) * np.array([ventre, 1.0, ventre])
    CHESTC, CHESTR = WAIST + v(0, 0.09, 0), v(0.148, 0.15, 0.138) * np.array([ventre, 1.0, ventre])
    TAILLE_Y = HIPS[1] + r(0.06)
    COL_Y = NECK[1] - r(0.04)

    # Le grain des matières (base.py) : poil fin et mèches, tissu, tricot, coutures en pointillés.
    PAS_POIL = r(0.0032)

    def fourrure(P, col, masque=None, axe=None, force=0.22):
        if taupe:                                     # le velours de la taupe : un poil ras, un reflet doux
            return poil_sur(col, P, masque, pas=PAS_POIL * 0.7, long=1.6, force=force * 0.6, axe=axe)
        return poil_sur(col, P, masque, pas=PAS_POIL, long=4.0, force=force, axe=axe)

    def peau(P, col, masque=None):
        """La peau rose des mains, des pieds, de la queue de souris : un grain très fin, des petits plis."""
        col = poil_sur(col, P, masque, pas=r(0.0016), long=1.0, force=0.07)
        return col

    def fleurettes(P, col, masque):
        q = P / r(0.034)
        q[:, 0] += 0.5 * (np.round(q[:, 1]) % 2)
        x, y = q[:, 0] - np.round(q[:, 0]), q[:, 1] - np.round(q[:, 1])
        rr, a = np.hypot(x, y), np.arctan2(y, x)
        col[masque & (rr < 0.2 * (0.6 + 0.4 * np.cos(5 * a)))] = K['motif']
        col[masque & (rr < 0.06)] = K['chapeau']
        return col

    def motif(P, col, masque):
        """Le motif de la tenue sur les points `masque` : pois, rayures, fleurettes, carreaux ou rien."""
        m = tenue.get('motif')
        if m == 'pois':
            q = P / r(0.045)
            q[:, 0] += 0.5 * (np.round(q[:, 1]) % 2)             # en quinconce
            d = np.hypot(q[:, 0] - np.round(q[:, 0]), q[:, 1] - np.round(q[:, 1]))
            col[masque & (d < 0.22)] = K['motif']
        elif m == 'rayures':
            u = (P[:, 1] / r(0.03)) % 1.0
            col[masque & (np.abs(u - 0.5) < 0.2)] = K['motif']
        elif m == 'fleurettes':
            col = fleurettes(P, col, masque)
        elif m == 'carreaux':                                      # un vichy de montagne, à grands carreaux
            ca = ((P[:, 0] + P[:, 2]) / r(0.03)) % 1.0 < 0.45
            cb = (P[:, 1] / r(0.03)) % 1.0 < 0.45
            mo = np.asarray(K['motif'])
            col[masque & (ca ^ cb)] = col[masque & (ca ^ cb)] * 0.5 + mo * 0.5
            col[masque & ca & cb] = mo
        return col

    def vichy(P, col, masque):
        """Des carreaux fins (la chemise de Milo) : deux réseaux de bandes qui se croisent."""
        a = ((P[:, 0] + P[:, 2]) / r(0.012)) % 1.0 < 0.4
        b = (P[:, 1] / r(0.012)) % 1.0 < 0.4
        f = np.where(a & b, 0.86, np.where(a | b, 0.93, 1.0))
        col[masque] *= f[masque][:, None]
        return col

    def coudre(col, m):
        col[m] = K['couture']
        return col

    def farine(P, col, masque, force=1.0):
        """De la farine : un voile clair irrégulier et des petites taches, plus dense vers le bas et les bords."""
        if not tenue.get('farine'):
            return col
        q = P / r(0.02)
        n1 = np.sin(q[:, 0] * 1.7 + np.sin(q[:, 1] * 1.3)) * np.sin(q[:, 1] * 1.9 + np.sin(q[:, 2] * 1.1)) * np.sin(q[:, 2] * 1.5 + q[:, 0] * 0.7)
        q2 = P / r(0.0045)
        n2 = np.sin(q2[:, 0] * 2.3 + q2[:, 1]) * np.sin(q2[:, 1] * 1.7 - q2[:, 2]) * np.sin(q2[:, 2] * 2.1 + q2[:, 0] * 0.5)
        voile = np.clip((n1 + 0.15) * 1.6, 0, 1) * 0.45 * force
        m = masque & (voile > 0.02)
        col[m] = col[m] * (1 - voile[m][:, None]) + np.asarray(K['farine']) * voile[m][:, None]
        col[masque & (n2 > 0.8 - 0.25 * force) & (n1 > 0.1)] = K['farine']
        return col

    def tablier(P, col, jambe=None):
        """Le tablier à bavette : il couvre le devant du buste et du ventre et descend sur le haut des cuisses."""
        if not tenue.get('tablier'):
            return col, np.zeros(len(P), bool)
        q = P - HIPS
        devant = P[:, 2] > r(0.03)
        if jambe is None:
            large = np.where(P[:, 1] > WAIST[1] + r(0.06), r(0.07), r(0.16))
            zone = devant & (np.abs(q[:, 0]) < large) & (P[:, 1] < COL_Y - r(0.015))
        else:
            hp, dl = jambe
            t = (P - hp) @ dl
            zone = devant & (t < r(0.12))
        col[zone] = K['tablier']
        col = trame_sur(col, P, zone, pas=r(0.0018), force=0.07)
        # l'ourlet du bas et la couture du bord ; la ceinture du tablier, nouée derrière
        if jambe is None:
            bord = zone & (np.abs(np.abs(q[:, 0]) - large) < r(0.006))
            col[bord] = K['tablierDeep']
            col = coudre(col, zone & piqure(np.abs(q[:, 0]) - large + r(0.01), P[:, 1], r(0.0009), r(0.004)))
            ceint = np.abs(P[:, 1] - TAILLE_Y - r(0.06)) < r(0.007)
            col[ceint] = K['tablierDeep']
            # les cordons du cou, de la bavette à la nuque
            cordon = (P[:, 1] > WAIST[1] + r(0.06)) & (np.abs(np.abs(P[:, 0]) - r(0.07)) < r(0.006))
            col[cordon] = K['tablierDeep']
            # la grande poche du ventre, cousue
            pq = P - (HIPS + v(0, 0.08, 0))
            poche = devant & (np.abs(pq[:, 0]) < r(0.065)) & (pq[:, 1] < r(0.03)) & (pq[:, 1] > -r(0.04))
            col[poche] *= 0.94
            col = coudre(col, poche & (piqure(np.abs(pq[:, 0]) - r(0.06), pq[:, 1], r(0.001), r(0.004)) | piqure(pq[:, 1] - r(0.025), pq[:, 0], r(0.001), r(0.004))))
            col = coudre(col, poche & piqure(pq[:, 0], pq[:, 1], r(0.001), r(0.004)))
        else:
            hp, dl = jambe
            t = (P - hp) @ dl
            ourlet = zone & (t > r(0.105))
            col[ourlet] = K['tablierDeep']
        col = farine(P, col, zone, force=1.0)
        return col, zone

    def habit(P, corps=True):
        genre = tenue['genre']
        n = len(P)
        col = np.tile(K['habit'], (n, 1))
        col = motif(P, col, np.ones(n, bool))
        tout = np.ones(n, bool)
        devant = P[:, 2] > 0
        long_ = P[:, 0] + P[:, 2]
        if genre == 'salopette':               # chemise au-dessus de la bavette, salopette dessous, deux bretelles
            haut = P[:, 1] > WAIST[1] + r(0.07)
            bavette = (P[:, 1] > WAIST[1] - r(0.02)) & (P[:, 1] < WAIST[1] + r(0.07)) & (np.abs(P[:, 0]) < r(0.075)) & devant
            chemise = haut | ((P[:, 1] > WAIST[1] - r(0.02)) & ~bavette & (P[:, 1] <= WAIST[1] + r(0.07)))
            col[chemise] = K['habitDeep']
            bret = np.zeros(n, bool)
            for s in (1, -1):
                bret |= haut & (np.abs(P[:, 0] - s * r(0.055)) < r(0.016))
            col[bret] = K['habit']
            jean = ~chemise | bret
            col = trame_sur(col, P, jean, pas=r(0.0022), force=0.09, serge=True)
            col = vichy(P, col, chemise & ~bret)
            col = trame_sur(col, P, chemise & ~bret, pas=r(0.0016), force=0.05)
            # la poche de la bavette, cousue de fil orange ; la double couture du bord de la bavette
            px, py = np.abs(P[:, 0]), P[:, 1] - WAIST[1]
            poche = devant & (px < r(0.038)) & (py > r(0.0)) & (py < r(0.042))
            col[poche] *= 0.9
            col = coudre(col, devant & (piqure(px - r(0.034), py, r(0.0011)) | piqure(py - r(0.038), px, r(0.0011))) & (py > -r(0.002)) & (py < r(0.042)) & (px < r(0.036)))
            col = coudre(col, bavette & (piqure(px - r(0.068), py, r(0.0011)) | piqure(py - r(0.062), px, r(0.0011))))
            for s in (1, -1):                      # coutures des bretelles et boutons dorés, avec un reflet
                col = coudre(col, haut & piqure(np.abs(P[:, 0] - s * r(0.055)) - r(0.011), P[:, 1], r(0.0009)))
                db = np.hypot(P[:, 0] - s * r(0.055), P[:, 1] - WAIST[1] - r(0.06))
                col[devant & (db < r(0.011))] = K['bouton']
                col[devant & (db < r(0.004))] = np.asarray(K['bouton']) * 0.75
                col[devant & (np.abs(db - r(0.0105)) < r(0.0013))] = np.asarray(K['bouton']) * 0.7
            col = coudre(col, piqure(P[:, 1] - WAIST[1] + r(0.02), long_, r(0.0011)))   # la ceinture
        if genre == 'robe':                        # ceinture plus foncée à la taille, petits boutons, couture
            col = trame_sur(col, P, tout, pas=r(0.0017), force=0.06)
            ceint = np.abs(P[:, 1] - TAILLE_Y - r(0.06)) < r(0.008)
            col[ceint] = K['habitDeep']
            col = coudre(col, piqure(np.abs(P[:, 1] - TAILLE_Y - r(0.06)) - r(0.0065), long_, r(0.0008), r(0.004)))
            if corps:
                for j in range(3):
                    db = np.hypot(P[:, 0], P[:, 1] - TAILLE_Y - r(0.085 + 0.035 * j))
                    col[devant & (db < r(0.008))] = K['col']
                    col[devant & (db < r(0.0025))] = np.asarray(K['habitDeep'])
                # la poche de côté, cousue
                q = P - (HIPS + v(0.075, 0.05, 0.13))
                poche = (np.abs(q[:, 0]) < r(0.03)) & (q[:, 1] > -r(0.03)) & (q[:, 1] < r(0.02)) & devant
                col[poche] *= 0.93
                col = coudre(col, devant & (np.abs(q[:, 0]) < r(0.03)) & (q[:, 1] > -r(0.03)) & (q[:, 1] < r(0.022)) & (piqure(np.abs(q[:, 0]) - r(0.026), q[:, 1], r(0.001), r(0.004)) | piqure(q[:, 1] + r(0.026), q[:, 0], r(0.001), r(0.004))))
        if genre in ('pull', 'grenouillere'):      # le tricot, les côtes du bas, du col et des poignets
            col = tricot_sur(col, P, tout, pas=r(0.0065), force=0.18)
            cote_ = (np.abs(P[:, 1] - TAILLE_Y) < r(0.014)) & (genre == 'pull')
            if corps:
                cote_ |= P[:, 1] > COL_Y - r(0.004)
            col[cote_] = K['habitDeep']
            col[cote_] *= (1 + 0.12 * np.sin(long_ / r(0.004) * np.pi))[cote_][:, None]
        if corps and tenue.get('bavoir'):                    # le bavoir blanc, bordé, avec un petit cœur
            q = P - (WAIST + v(0, 0.13, 0))
            zone = (P[:, 2] > r(0.03)) & (np.hypot(q[:, 0] / r(0.085), q[:, 1] / r(0.07)) < 1) & (P[:, 1] < COL_Y + r(0.01))
            col[zone] = K['col']
            col = trame_sur(col, P, zone, pas=r(0.0014), force=0.06)
            bord = zone & (np.hypot(q[:, 0] / r(0.085), q[:, 1] / r(0.07)) > 0.86)
            col[bord] = K['habitDeep']
            hx, hy = np.abs(q[:, 0]) / r(0.014), (q[:, 1] + r(0.02)) / r(0.014)
            coeur = zone & (((hx - 0.5) ** 2 + (hy - 0.4) ** 2 < 0.3) | ((hy < 0.4) & (hy > -0.9) & (hx < (hy + 0.9) * 0.75)))
            col[coeur] = K['chapeau']
        if corps and tenue.get('col'):                       # un col blanc arrondi, bordé d'une couture
            q = P - (NECK - v(0, 0.03, 0))
            zone = (P[:, 1] > COL_Y - r(0.02)) & (q[:, 2] > -r(0.02))
            col[zone] = K['col']
            col = trame_sur(col, P, zone, pas=r(0.0014), force=0.05)
            col[zone & (np.abs(P[:, 1] - (COL_Y - r(0.02))) < r(0.003))] = np.asarray(K['col']) * 0.85
            col = coudre(col, zone & piqure(P[:, 1] - (COL_Y - r(0.013)), long_, r(0.0008), r(0.004)))
        if corps and tenue.get('echarpe'):                   # l'écharpe tricotée, rayée, et sa frange
            bande = P[:, 1] > COL_Y
            q = P - (WAIST + v(0.04, 0.17, 0))
            pan = (q[:, 2] > 0) & (q[:, 1] < 0) & (q[:, 1] > -r(0.12)) & (np.abs(q[:, 0]) < r(0.026))
            frange = (q[:, 2] > 0) & (q[:, 1] <= -r(0.12)) & (q[:, 1] > -r(0.142)) & (np.abs(q[:, 0]) < r(0.026)) & ((q[:, 0] / r(0.006)) % 1.0 < 0.5)
            ech = bande | pan | frange
            col[ech] = K['echarpe']
            col[(bande | pan) & ((P[:, 1] / r(0.022)) % 1.0 < 0.3)] = K['echarpeDeep']
            col = tricot_sur(col, P, bande | pan, pas=r(0.005), force=0.2)
        if corps and tenue.get('chale'):                     # le châle tricoté : sur les épaules, pointe dans le dos
            q = P - WAIST
            dos = (q[:, 2] < r(0.02)) & (q[:, 1] > r(0.2) - r(0.2) * np.clip(1 - np.abs(q[:, 0]) / r(0.15), 0, 1))
            epaules = q[:, 1] > r(0.16)
            pans = (q[:, 2] >= r(0.02)) & (np.abs(q[:, 0]) > r(0.045)) & (q[:, 1] > r(0.06) + r(0.5) * np.clip(np.abs(q[:, 0]) - r(0.06), 0, None))
            zone = dos | epaules | pans
            col[zone] = K['echarpe']
            col = tricot_sur(col, P, zone, pas=r(0.005), force=0.2)
            # une bordure plus foncée, et la frange de la pointe du dos
            bord = zone & (np.abs(q[:, 1] - (r(0.2) - r(0.2) * np.clip(1 - np.abs(q[:, 0]) / r(0.15), 0, 1))) < r(0.008)) & (q[:, 2] < r(0.02))
            col[bord] = K['echarpeDeep']
            frange = (q[:, 2] < 0) & ~zone & (q[:, 1] > r(0.17) - r(0.2) * np.clip(1 - np.abs(q[:, 0]) / r(0.15), 0, 1)) & ((P[:, 0] / r(0.007)) % 1.0 < 0.5)
            col[frange] = K['echarpeDeep']
        if corps and herisson:                                  # le dos du pull disparaît sous les piquants
            col[P[:, 2] < CHESTC[2] - 0.4 * CHESTR[2]] = K['piquant']
        if corps:
            col, _ = tablier(P, col)
        return col

    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=habit, proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=habit, proxy='corps'))

    # La queue ---------------------------------------------------------------------------------
    TAIL0 = HIPS + v(0, -0.02, -0.12)
    if chevre:
        # Courte, relevée en pinceau, du poil du dos : la petite queue de chèvre qui frétille.
        TD = np.array([0.0, 0.75, -0.66])
        p.os('tail', TAIL0, TAIL0 + TD * r(0.1), 'hips')
        p.forme(C('queue', 'tail', TAIL0, TAIL0 + TD * r(0.08), r(0.03), r(0.018), paint=lambda P: fourrure(P, np.tile(K['queue'], (len(P), 1)), axe=TD), proxy='corps', partie='hips'))
    elif equide:
        # L'âne : fine, un toupet sombre au bout ; le cheval : tout en crins, elle retombe derrière lui.
        TD = np.array([0.0, -0.78, -0.62])
        a1 = TAIL0 + TD * r(0.13)
        p.os('tail', TAIL0, TAIL0 + TD * r(0.2), 'hips')

        def crins(P):
            return poil_sur(np.tile(K['criniere'], (len(P), 1)), P, None, pas=r(0.004), long=7.0, force=0.3, axe=TD)
        if ane:
            p.forme(C('queue', 'tail', TAIL0, a1, r(0.022), r(0.015), paint=lambda P: fourrure(P, np.tile(K['queue'], (len(P), 1)), axe=TD), proxy='corps', partie='hips'))
            p.forme(C('queue2', 'tail', a1, a1 + v(0, -0.07, -0.015), r(0.03), r(0.014), paint=crins))
        else:
            p.forme(C('queue', 'tail', TAIL0, a1, r(0.034), r(0.05), paint=crins, proxy='corps', partie='hips'))
            p.forme(C('queue2', 'tail', a1, a1 + v(0, -0.13, -0.02), r(0.05), r(0.018), paint=crins))
    elif chien:
        # En l'air, un peu recourbée, le bout clair.
        TD = np.array([0.0, 0.62, -0.78])
        a1 = TAIL0 + TD * r(0.12)
        p.os('tail', TAIL0, TAIL0 + TD * r(0.2), 'hips')

        def fouet(P):
            col = np.tile(K['queue'], (len(P), 1))
            col[P[:, 1] > a1[1] + r(0.045)] = K['cream']
            return fourrure(P, col, axe=TD)
        p.forme(C('queue', 'tail', TAIL0, a1, r(0.034), r(0.028), paint=fouet, proxy='corps', partie='hips'))
        p.forme(C('queue2', 'tail', a1, a1 + v(0, 0.1, -0.005), r(0.028), r(0.014), paint=fouet))
    elif herisson:
        # Minuscule, cachée sous les piquants du dos : un petit bout de poil.
        TD = np.array([0.0, -0.5, -0.86])
        p.os('tail', TAIL0, TAIL0 + TD * r(0.08), 'hips')
        p.forme(C('queue', 'tail', TAIL0, TAIL0 + TD * r(0.05), r(0.026), r(0.016), paint=lambda P: fourrure(P, np.tile(K['fur'], (len(P), 1)), axe=TD), proxy='corps', partie='hips'))
    elif taupe:
        # Courte et fine, rose : un petit bout qui dépasse derrière.
        TD = np.array([0.0, -0.6, -0.8])
        p.os('tail', TAIL0, TAIL0 + TD * r(0.12), 'hips')
        p.forme(C('queue', 'tail', TAIL0, TAIL0 + TD * r(0.1), r(0.026), r(0.014), paint=lambda P: peau(P, np.tile(K['queue'], (len(P), 1))), proxy='corps', partie='hips'))
    elif souris:
        # Longue et fine, rose et annelée : elle part vers l'arrière et vers le bas, puis se relève en crochet.
        TD = np.array([0.0, -0.55, -0.83])
        TD = TD / np.linalg.norm(TD)
        p.os('tail', TAIL0, TAIL0 + TD * r(0.3), 'hips')
        a1 = TAIL0 + TD * r(0.22)
        a2 = a1 + v(0, -0.02, -0.14)
        a3 = a2 + v(0.02, 0.12, -0.06)

        def anneaux(P):
            col = np.tile(K['queue'], (len(P), 1))
            col[P[:, 1] < TAIL0[1] - r(0.16) + 0.4 * (P[:, 2] - TAIL0[2])] = K['queueDessous']
            t = np.linalg.norm(P - TAIL0, axis=1) / r(0.007)
            col *= (1 - 0.12 * (np.abs((t % 1.0) - 0.5) < 0.12))[:, None]
            return peau(P, col)
        p.forme(C('queue', 'tail', TAIL0, a1, r(0.03), r(0.018), paint=anneaux, proxy='corps', partie='hips'))
        p.forme(C('queue2', 'tail', a1, a2, r(0.018), r(0.014), paint=anneaux))
        p.forme(C('queue3', 'tail', a2, a3, r(0.014), r(0.009), paint=anneaux))
    else:
        # Grosse et touffue, du gris du pelage, elle remonte derrière le dos comme un panache.
        TD = np.array([0.0, -0.2, -1.0])
        TD = TD / np.linalg.norm(TD)
        p.os('tail', TAIL0, TAIL0 + TD * r(0.2), 'hips')
        a1 = TAIL0 + v(0, -0.02, -0.1)
        AXE_Q = euler(-0.18, 0, 0) @ Yu

        def touffe(P):
            col = np.tile(K['fur'], (len(P), 1))
            h = (P - a1)[:, 1]
            haut_ = r(0.62) if ecureuil else r(0.34)
            col[h > haut_] = K['cream']                         # le bout plus clair, fondu
            m = (h > haut_ - r(0.04)) & (h <= haut_)
            col[m] = (np.asarray(K['fur']) + np.asarray(K['cream'])) / 2
            col[np.abs((P - a1)[:, 0]) < r(0.012)] *= 0.9       # la raie sombre du dessus
            return poil_sur(col, P, None, pas=r(0.0045), long=6.0, force=0.32, axe=AXE_Q)
        p.forme(C('queue', 'tail', TAIL0, a1, r(0.06), r(0.08), paint=touffe, proxy='corps', partie='hips'))
        if ecureuil:
            # Le grand panache de l'écureuil : il monte derrière le dos et sa pointe se recourbe vers l'arrière.
            p.forme(E('panache', 'tail', a1 + v(0, 0.23, -0.1), v(0.11, 0.27, 0.1), R=euler(-0.32, 0, 0), paint=touffe, proxy='corps', partie='hips'))
            p.forme(E('panache2', 'tail', a1 + v(0, 0.44, -0.27), v(0.09, 0.1, 0.12), R=euler(0.5, 0, 0), paint=touffe, proxy='corps', partie='hips'))
        elif marmotte:          # la marmotte : une queue courte et touffue, plus foncée, qui ne remonte pas haut
            p.forme(E('panache', 'tail', a1 + v(0, 0.08, -0.04), v(0.07, 0.12, 0.065), R=euler(-0.5, 0, 0), paint=touffe, proxy='corps', partie='hips'))
        else:
            p.forme(E('panache', 'tail', a1 + v(0, 0.19, -0.035), v(0.09, 0.21, 0.085), R=euler(-0.18, 0, 0), paint=touffe, proxy='corps', partie='hips'))

    # Les bras et les jambes ----------------------------------------------------------------------
    for cote, s in SIDES:
        m = M[cote]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']

        def manche(P, sh=sh, d=d):
            col = habit(P, corps=False)
            t = (P - sh) @ d
            g = tenue['genre']
            if g == 'robe':
                fin = r(tenue.get('manches', 0.07))               # manches courtes (ou longues), bord cousu
            elif g == 'salopette':
                col[:] = K['habitDeep']
                col = vichy(P, col, np.ones(len(P), bool))
                fin = r(0.12)
            else:
                fin = r(tenue.get('manches', 0.29))               # manches longues jusqu'au poignet, ou retroussées
                if g == 'pull':                                   # le poignet en côtes
                    poignet = (t > fin - r(0.025)) & (t <= fin)
                    col[poignet] = K['habitDeep']
            if g != 'pull':
                col = coudre(col, piqure(t - (fin - r(0.006)), P[:, 0] + P[:, 1], r(0.0009), r(0.004)))
            if 'manches' in tenue:                                # le revers de la manche roulée
                rev = (t > fin - r(0.022)) & (t <= fin)
                col[rev] = np.asarray(K['habit']) * 0.9
                col[rev & (np.abs(t - fin + r(0.011)) < r(0.0015))] *= 0.8
            col[t > fin] = K['fur']
            col = fourrure(P, col, t > fin, axe=d)
            return farine(P, col, t > fin - r(0.06), force=0.35)
        p.forme(C('bras' + cote, 'upperArm' + cote, sh, el, r(0.052), r(0.046), paint=manche, proxy='membre'))
        p.forme(C('avantbras' + cote, 'foreArm' + cote, el, wr - r(0.025) * d, r(0.046), r(0.04), paint=manche, proxy='membre'))

        def paume(wr_, HF):
            """La main rose : un grain de peau, des coussinets plus foncés côté paume, un pli au poignet."""
            def f(P):
                col = np.tile(K['pink'], (len(P), 1))
                q = (P - wr_) @ HF                                # travers, long des doigts, paume
                cote_paume = q[:, 2] > km * 0.004
                c = np.hypot(q[:, 0] / (km * 0.022), (q[:, 1] - km * 0.042) / (km * 0.018))
                col[cote_paume & (c < 1)] = K['pad']
                for x in (-0.024, 0.0, 0.024):                    # les petits coussinets à la base des doigts
                    c2 = np.hypot((q[:, 0] - km * x) / (km * 0.009), (q[:, 1] - km * 0.07) / (km * 0.007))
                    col[cote_paume & (c2 < 1)] = K['pad']
                col[np.abs(q[:, 1] - km * 0.012) < km * 0.0015] *= 0.85      # le pli du poignet
                for x in (-0.016, 0.016):                         # les tendons sur le dos de la main
                    col[(q[:, 2] < -km * 0.004) & (np.abs(q[:, 0] - km * x) < km * 0.002) & (q[:, 1] > km * 0.03) & (q[:, 1] < km * 0.065)] *= 0.93
                return farine(P, peau(P, col), np.ones(len(P), bool), force=0.5)
            return f

        def doigt(P):
            return farine(P, peau(P, np.tile(K['pink'], (len(P), 1))), np.ones(len(P), bool), force=0.5)
        p.main(cote, MAIN, paume=dict(r=(km * 0.043, km * 0.042, km * 0.022), y=km * 0.04, paint=paume),
               doigts=dict(couleur=K['pink'], bout=K['griffe']) if taupe else dict(couleur=K['pink'], bout=K['pad'], paint=doigt), centre=km * 0.048, demi=km * 0.022)

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']

        def jambe(P, hp=hp, dl=dl, kn=kn):
            col = np.tile(K['fur'], (len(P), 1))
            t = (P - hp) @ dl
            g = tenue['genre']
            if g == 'robe':
                fin = r(0.15) * jambes if tenue.get('longue') else r(0.07)
                col[t < fin] = habit(P, corps=False)[t < fin]
                # le bas de la robe : un volant de dentelle blanche en festons
                u = (P[:, 0] + P[:, 2]) / r(0.014)
                feston = (t > fin - r(0.008)) & (t < fin + r(0.006) - r(0.006) * np.abs(np.sin(u * np.pi)))
                col[feston] = K['col']
                col[feston & (np.hypot((u % 1.0) - 0.5, (t - fin) / r(0.014)) < 0.14)] = np.asarray(K['col']) * 0.85
                habille = (t < fin) | feston
            elif g in ('salopette', 'pull', 'chemise', 'grenouillere'):
                fin = r(0.2) * jambes if g != 'grenouillere' else r(0.3) * jambes
                if tenue.get('court'):                             # un short : le genou reste à l'air
                    fin = r(0.1) * jambes
                habille = t < fin
                if g == 'grenouillere':
                    col[habille] = K['habit']
                    col = motif(P, col, habille)
                    col = tricot_sur(col, P, habille, pas=r(0.0065), force=0.18)
                    cheville = habille & (t > fin - r(0.02))
                    col[cheville] = K['habitDeep']
                elif g == 'salopette':
                    col[habille] = K['habit']
                    col = trame_sur(col, P, habille, pas=r(0.0022), force=0.09, serge=True)
                    rev = habille & (t > fin - r(0.022))           # le bas roulé, plus clair
                    col[rev] = np.asarray(K['habit']) * 1.18
                    col = coudre(col, habille & piqure(t - (fin - r(0.022)), P[:, 0] + P[:, 2], r(0.0009), r(0.004)))
                    col = coudre(col, habille & (t < fin - r(0.022)) & piqure(P[:, 0] - hp[0] - np.sign(hp[0]) * r(0.058), P[:, 1], r(0.0012)))
                else:                                              # un pantalon de velours côtelé, une pièce au genou
                    col[habille] = K['pantalon']
                    col[habille] *= (1 + 0.1 * np.sin((P[:, 0] + P[:, 2]) / r(0.0035) * np.pi))[habille][:, None]
                    qk = P - kn
                    piece = habille & (qk[:, 2] > 0) & (np.abs(qk[:, 0]) < r(0.026)) & (np.abs(qk[:, 1]) < r(0.026))
                    col[piece] = K['piece']
                    col = trame_sur(col, P, piece, pas=r(0.0016), force=0.08)
                    bord = habille & (qk[:, 2] > 0) & (np.abs(np.maximum(np.abs(qk[:, 0]), np.abs(qk[:, 1])) - r(0.023)) < r(0.0012))
                    col[bord & ((((qk[:, 0] + qk[:, 1]) / r(0.004)) % 1.0) < 0.6)] = K['couture']
            else:
                habille = np.zeros(len(P), bool)
            col = fourrure(P, col, ~habille, axe=dl)
            if tenue.get('pansement') and hp[0] > 0:              # un pansement en croix sur le genou gauche
                qk = P - kn
                for a in (0.6, -0.6):
                    x = qk[:, 0] * np.cos(a) - qk[:, 1] * np.sin(a)
                    y = qk[:, 0] * np.sin(a) + qk[:, 1] * np.cos(a)
                    bande = (qk[:, 2] > 0) & (np.abs(x) < r(0.028)) & (np.abs(y) < r(0.009))
                    col[bande] = (0.96, 0.84, 0.66)
                    col[bande & (np.abs(x) < r(0.008))] = (0.92, 0.74, 0.55)
            col, _ = tablier(P, col, jambe=(hp, dl))
            return col
        p.forme(C('cuisse' + cote, 'thigh' + cote, hp, kn, r(0.068), r(0.06), paint=jambe, proxy='membre'))
        p.forme(C('jambe' + cote, 'shin' + cote, kn, an - r(0.025) * (an - kn) / np.linalg.norm(an - kn), r(0.06), r(0.052), paint=jambe, proxy='membre'))

        def pied(P, an=an):
            """Le pied rose : trois orteils marqués par des sillons, un coussinet dessous."""
            col = np.tile(K['pink'], (len(P), 1))
            q = P - an
            avant = q[:, 2] > r(0.085)
            for x in (-0.017, 0.017):
                col[avant & (np.abs(q[:, 0] - r(x)) < r(0.0018)) & (q[:, 1] > -r(0.02))] *= 0.82
            col[(q[:, 1] < -r(0.03)) & (q[:, 2] > r(0.0))] = K['pad']
            if chevre or equide:                         # des sabots : corne sombre (fendue au milieu, la chèvre), le poil au-dessus
                col[:] = K['sabot']
                col[q[:, 1] > r(0.018)] = K['fur']
                col[(not equide) & avant & (np.abs(q[:, 0]) < r(0.003))] = np.asarray(K['sabot']) * 0.6
                col[(q[:, 1] < r(0.018)) & (q[:, 1] > r(0.008))] *= 1.15
                return poil_sur(col, P, None, pas=r(0.0016), long=1.0, force=0.06)
            return peau(P, col)
        p.forme(E('pied' + cote, 'foot' + cote, an + v(0, -0.006, 0.045), v(0.05, 0.034, 0.095), paint=pied, proxy='corps'))
        p.forme(E('talon' + cote, 'foot' + cote, an + v(0, 0, -0.008), v(0.038, 0.034, 0.04), paint=pied))

    # La tête ----------------------------------------------------------------------------------
    OEIL = {s: NECK + vh(s * 0.07, 0.175, 0.125) for s in (1, -1)}

    AXE_TETE = V(0, 0.35, -1.0)                                        # le poil de la tête part du nez vers la nuque
    # Le hérisson : où le crâne porte des piquants (direction depuis le centre de la tête, en part des rayons) ;
    # pas sur le visage, pas autour des oreilles (petites, devant la lisière).
    OREILLES_D = [np.array([s * 0.83, 0.83, 0.12]) / np.linalg.norm([0.83, 0.83, 0.12]) for s in (1, -1)]

    def CRANE_PIQUE(d):
        return (d[1] - 0.75 * d[2]) > 0.2 and d[1] > -0.35 and all(np.linalg.norm(d - e) > 0.42 for e in OREILLES_D)

    def paint_head(P):
        col = np.tile(K['fur'], (len(P), 1))
        q = P - NECK
        clair = (q[:, 2] > rh(0.07)) & (q[:, 1] < rh(0.13)) & (not equide)
        col[clair] = K['cream']                                          # le clair du museau et des joues
        bord = (q[:, 2] > rh(0.06)) & (q[:, 2] <= rh(0.07)) & (q[:, 1] < rh(0.13)) & (not equide)
        col[bord] = (np.asarray(K['fur']) + np.asarray(K['cream'])) / 2   # une lisière fondue, pas un trait net
        col[(q[:, 1] > rh(0.26)) & (np.abs(q[:, 0]) < rh(0.05))] *= 0.93  # le dessus du crâne un peu plus foncé
        if mulot:                                                        # le roux plus sombre de la nuque et du dos
            f = np.clip(-q[:, 2] / rh(0.1), 0, 1) * np.clip((q[:, 1] - rh(0.04)) / rh(0.1), 0, 1)
            col = col * (1 - f[:, None]) + np.asarray(K['furDark']) * f[:, None]
        if herisson:                                                     # sous les piquants, la peau a leur couleur (pas de trous clairs)
            dd = (P - HEADC) / HEADR
            dd = dd / np.linalg.norm(dd, axis=1)[:, None]
            sous = ((dd[:, 1] - 0.75 * dd[:, 2]) > 0.14) & (dd[:, 1] > -0.4)
            col[sous] = K['piquant']
        if cheval:                                                       # la liste blanche, du front au museau
            col[(q[:, 2] > 0) & (np.abs(q[:, 0]) < rh(0.013) + 0.12 * np.clip(q[:, 1] - rh(0.14), 0, rh(0.1)))] = K['eye']
        col = fourrure(P, col, axe=AXE_TETE)
        for s in (1, -1):
            if ane or (chien and s > 0):                                 # l'âne : le tour des yeux clair ; le chien : une tache, à gauche
                m = (q[:, 2] > rh(0.03)) & ellipse(P, OEIL[s] + vh(s * 0.004, 0.004, 0.03), Ry(s * 0.35), rh(0.058 if ane else 0.066), rh(0.056 if ane else 0.068), rh(0.07))
                col[m] = K['cream'] if ane else K['oreille']
                col = fourrure(P, col, m, axe=AXE_TETE, force=0.15)
            if loir:                                                     # les cernes du loir, en masque autour des yeux
                c = OEIL[s] + vh(s * 0.004, -0.002, 0.03)
                m = (q[:, 2] > rh(0.04)) & ellipse(P, c, Ry(s * 0.35), rh(0.062), rh(0.05), rh(0.06))
                col[m] = K['cerne']
                col = fourrure(P, col, m, axe=AXE_TETE, force=0.15)
            joue = (q[:, 2] > rh(0.05)) & ellipse(P, NECK + vh(s * 0.118, 0.1, 0.105), Ry(s * 0.9), rh(0.026), rh(0.018), rh(0.03))
            col[joue] = col[joue] * 0.5 + np.asarray(K['pink']) * 0.5
            if tenue.get('taches'):                                      # des taches de rousseur sur les joues
                for (x, y) in [(0.09, 0.12), (0.105, 0.105), (0.12, 0.12), (0.1, 0.13), (0.115, 0.095), (0.13, 0.108)]:
                    c = NECK + vh(s * x, y, 0)
                    col[(q[:, 2] > rh(0.05)) & (np.hypot(P[:, 0] - c[0], P[:, 1] - c[1]) < rh(0.0045))] = K['furDark']
        return col

    # Le museau : pointu et long pour la souris, court et rond pour le loir.
    if chevre:    # long et large, en pente douce, une truffe sombre au bout (le chanfrein de la chèvre)
        MUSC, MUSR, TRUFFE, TRUFFER = vh(0, 0.085, 0.15 * museau), vh(0.088, 0.072, 0.12 * museau), vh(0, 0.1, 0.15 * museau + 0.112), vh(0.032, 0.02, 0.02)
    elif equide:  # long et large, le bout du nez rond, deux naseaux
        MUSC, MUSR, TRUFFE, TRUFFER = vh(0, 0.082, 0.15 * museau), vh(0.094, 0.076, 0.125 * museau), vh(0, 0.104, 0.15 * museau + 0.103), vh(0.056, 0.026, 0.022)
    elif chien:
        MUSC, MUSR, TRUFFE, TRUFFER = vh(0, 0.085, 0.14 * museau), vh(0.092, 0.068, 0.105 * museau), vh(0, 0.112, 0.14 * museau + 0.094), vh(0.034, 0.025, 0.022)
    elif taupe:     # long et fin, la truffe rose au bout
        MUSC, MUSR, TRUFFE, TRUFFER = vh(0, 0.08, 0.16 * museau), vh(0.07, 0.058, 0.12 * museau), vh(0, 0.088, 0.16 * museau + 0.122), vh(0.03, 0.024, 0.02)
    elif souris or herisson:
        MUSC, MUSR, TRUFFE, TRUFFER = vh(0, 0.085, 0.15 * museau), vh(0.085, 0.065, 0.11 * museau), vh(0, 0.095, 0.15 * museau + 0.112), vh(0.026, 0.022, 0.02)
    else:
        MUSC, MUSR, TRUFFE, TRUFFER = vh(0, 0.085, 0.13), vh(0.1, 0.07, 0.09), vh(0, 0.1, 0.218), vh(0.026, 0.02, 0.018)
    BOUT = MUSC[2] + MUSR[2]
    # La vraie bouche (fabrique/bouche.py), décrite à la taille d'une tête d'un mètre d'échelle (kh = 1) ; `bouche`
    # change un réglage pour un personnage : largeur (part du museau), y (hauteur de la ligne), ouverture, parle,
    # courbe, profondeur, dents, large_dents, sourire, moue, oh, joie (combien la bouche s'ouvre de joie), voile (la
    # paupière du haut baissée sous le regard triste ou fâché : de petits yeux y laisseraient un filet blanc), levre (sa couleur).
    BO = dict(largeur=0.55, y=0.062, ouverture=0.42, parle=0.25, courbe=0.12, profondeur=0.055, dents=0.008, large_dents=0.3, fente=0.0007,
              sourire=1.0, moue=1.0, oh=1.0, joie=0.6, voile=0.0, levre=None, retrait=0.0025, pointu=1.0)   # pointu < 1 : une ride verticale sous chaque coin
    BO.update(bouche or {})
    LEVRE_Y = rh(BO['y'])

    def paint_muzzle(P):
        col = np.tile(K['cream'], (len(P), 1))
        q = P - NECK
        if equide:                                  # du pelage au bout du nez clair, fondu ; la liste du cheval descend dessus
            f = np.clip((q[:, 2] - MUSC[2] + rh(0.01)) / rh(0.05), 0, 1)[:, None]
            col = np.asarray(K['fur']) * (1 - f) + col * f
            if cheval:
                col[(np.abs(q[:, 0]) < rh(0.013)) & (q[:, 1] > MUSC[1] + rh(0.012)) & (q[:, 2] < BOUT - rh(0.02))] = K['eye']
        devant = q[:, 2] > BOUT - rh(0.07)
        trait = np.zeros(len(P), bool)
        for s in (1, -1) if not vrai else ():   # le sourire : deux arcs larges sous la truffe
            dx, dy = q[:, 0] - s * rh(0.022), q[:, 1] - rh(0.074)
            trait |= (dy < rh(0.006)) & (np.abs(np.hypot(dx, dy) - rh(0.022)) < rh(0.0034))
        trait |= (np.abs(q[:, 0]) < rh(0.003)) & (q[:, 1] > (LEVRE_Y + rh(0.001) if vrai else rh(0.07))) & (q[:, 1] < rh(0.09)) & (not equide)
        col = fourrure(P, col, axe=V(0, 0.2, -1.0), force=0.14)
        for s in ((1, -1) if not (chevre or equide) else ()):   # les petits points d'où sortent les moustaches
            for (x, y) in [(0.03, 0.1), (0.042, 0.09), (0.036, 0.08), (0.05, 0.1), (0.054, 0.085)]:
                col[devant & (np.hypot(q[:, 0] - s * rh(x), q[:, 1] - rh(y)) < rh(0.0028))] = K['furDark']
        col[devant & trait] = K['ink']
        if marmotte and not vrai:               # les deux grandes incisives, sous le sourire
            for s in (1, -1):
                dent = devant & (np.abs(q[:, 0] - s * rh(0.0075)) < rh(0.0062)) & (q[:, 1] > rh(0.03)) & (q[:, 1] < rh(0.052))
                col[dent] = K['eye']
                col[dent & (q[:, 1] < rh(0.034))] = np.asarray(K['eye']) * 0.88
        if tenue.get('confiture'):                  # une trace de confiture au coin de la bouche
            m = devant & ellipse(P, NECK + vh(-0.04, 0.065, BOUT / kh - 0.04), Rz(0.4), rh(0.016), rh(0.009), rh(0.03))
            col[m] = (0.72, 0.16, 0.22) if not vrai else (0.95, 0.6, 0.2)   # près d'une bouche ouverte, le rouge fait une blessure : abricot
            col[m & (np.hypot(q[:, 0] + rh(0.046), q[:, 1] - rh(0.068)) < rh(0.003))] = (0.95, 0.6, 0.6) if not vrai else (1.0, 0.82, 0.5)
        return col

    def truffe(P):
        col = np.tile(K['nose'], (len(P), 1))
        q = P - (NECK + TRUFFE)
        if equide:                                                       # pas de truffe : deux naseaux bien écartés
            for s in (1, -1):
                col[(np.hypot((q[:, 0] - s * TRUFFER[0] * 0.6) / 1.0, (q[:, 1] - TRUFFER[1] * 0.1) / 1.35) < rh(0.0085)) & (q[:, 2] > 0)] = K['ink']
            return fourrure(P, col, axe=V(0, 0.2, -1.0), force=0.12)
        col[q[:, 1] > TRUFFER[1] * 0.35] *= 1.12                       # le dessus plus clair
        for s in (1, -1):                                                # les narines
            col[(np.hypot(q[:, 0] - s * TRUFFER[0] * 0.38, q[:, 1] + TRUFFER[1] * 0.15) < TRUFFER[0] * 0.18) & (q[:, 2] > 0)] *= 0.55
        col[np.hypot(q[:, 0] + TRUFFER[0] * 0.25, q[:, 1] - TRUFFER[1] * 0.45) < TRUFFER[0] * 0.15] = 1.0   # un reflet
        return col
    T_ = 'tete'
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_head, proxy='corps'), T_)
    p.forme(E('museau', 'head', NECK + MUSC, MUSR, paint=paint_muzzle, proxy='corps'), T_)
    p.forme(E('truffe', 'head', NECK + TRUFFE, TRUFFER, paint=truffe), T_)
    if vrai:
        p.forme(E('machoire', 'head', NECK + vh(0, 0.038, MUSC[2] / kh - 0.01), vh(0.052, 0.024, 0.06), paint=paint_muzzle), T_)
        ech = 0.8 * kh                                    # la tête de Barnabé, pour qui bouche.py est réglé, vaut 1
        yl = (LEVRE_Y - MUSC[1]) / MUSR[1]
        B = p.bouche(['tete', 'museau', 'machoire'], NECK + vh(0, 0.045, 0.08), NECK + V(0, LEVRE_Y, MUSC[2] + MUSR[2] * np.sqrt(1 - yl * yl)),
                     largeur=MUSR[0] * BO['largeur'], ouverture=BO['ouverture'], parle=BO['parle'], courbe=BO['courbe'], profondeur=rh(BO['profondeur']),
                     pointu=BO['pointu'], retrait=BO['retrait'] * ech, arrondi=0.003 * ech, tris=11000, voxel=0.003 * ech, pas=0.0025 * ech, echelle=ech, net=True,
                     dents=dict(hauteur=rh(BO['dents']), large=BO['large_dents'], recul=0.012 * ech, epais=0.004 * ech, fente=rh(BO['fente'])),
                     langue=dict(large=0.45, recul=0.03 * ech, hauteur=0.012 * ech),
                     couleurs=dict(bouche=np.asarray(K['bouche']) * 0.75, levre=np.asarray(K['ink']) * 0.6 + np.asarray(K['bouche']) * 0.4 if BO['levre'] is None else K[BO['levre']]))
    else:
        p.machoire(NECK + vh(0, 0.045, 0.08), NECK + vh(0, 0.035, 0.2), 0.34,
               [E('machoire', 'jaw', NECK + vh(0, 0.038, 0.14), vh(0.052, 0.022, 0.06), paint=paint_muzzle, proxy='corps', partie='head')])
    yeux = {}

    def TOUR(s):                                 # les paupières ont la couleur du tour de l'œil
        return K['cerne'] if loir else K['cream'] if ane else K['oreille'] if chien and s > 0 else K['fur']
    for cote, s in SIDES:
        bc = NECK + vh(s * 0.07, 0.25 + sourcil_haut[0 if s > 0 else 1] + 0.012 * (grands_yeux - 1), 0.118)
        if vrai:                                 # un sourcil plus haut est aussi plus en arrière (le front est rond), sinon il se détache
            bc = bc - vh(0, 0, 1.2 * max(0.0, sourcil_haut[0 if s > 0 else 1]))
        BR = Ry(s * 0.34) @ Rz(-s * sourcils)    # le bout intérieur plus haut : un air gentil
        p.os('brow' + cote, bc - BR @ vh(0, 0, 0.022), bc + BR @ vh(0, 0, 0.016), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.022, 0.01, 0.012, -s * 0.014, 0, 0.002), (0.019, 0.009, 0.011, s * 0.014, 0.001, -0.002)]):
            p.forme(E(f'sourcil{j}{cote}', 'brow' + cote, bc + BR @ vh(x, y, z), vh(rx, ry, rz), R=BR, couleur=K['furDark'], sig=0.003), T_)
        # Les oreilles : grandes et rondes, plantées haut (souris) ; moyennes, sur les côtés (loir).
        if ecureuil:            # dressées, en pointe
            ec, er, ER = NECK + vh(s * 0.12, 0.31, -0.03), vh(0.048, 0.08, 0.02), euler(0.05, s * 0.3, -s * 0.28)
        elif chevre:            # longues, à l'horizontale, un peu tombantes : les oreilles de chèvre
            ec, er, ER = NECK + vh(s * 0.21, 0.215, -0.005), vh(0.04, 0.1, 0.018), euler(0.2, s * 0.25, -s * 1.95)
        elif ane:               # très longues, dressées, un peu écartées
            ec, er, ER = NECK + vh(s * 0.112, 0.385, -0.03), vh(0.046, 0.135, 0.022), euler(0.0, s * 0.3, -s * 0.3)
        elif cheval:            # petites, dressées, en pointe
            ec, er, ER = NECK + vh(s * 0.098, 0.325, -0.02), vh(0.036, 0.07, 0.02), euler(0.05, s * 0.3, -s * 0.18)
        elif chien:             # tombantes, de chaque côté des joues
            ec, er, ER = NECK + vh(s * 0.178, 0.185, 0.0), vh(0.052, 0.1, 0.02), euler(0.0, s * 0.35, -s * 2.8)
        elif marmotte:          # petites et rondes, plaquées sur les côtés du crâne
            ec, er, ER = NECK + vh(s * 0.145, 0.27, -0.04), vh(0.038, 0.034, 0.018), euler(0, s * 0.3, -s * 0.75)
        elif herisson:          # petites et rondes, devant la lisière des piquants
            ec, er, ER = NECK + vh(s * 0.135, 0.275, 0.0), vh(0.036, 0.034, 0.016), euler(0, s * 0.35, -s * 0.6)
        elif taupe:             # presque cachées dans le poil
            ec, er, ER = NECK + vh(s * 0.15, 0.2, -0.04), vh(0.026, 0.022, 0.012), euler(0, s * 0.3, -s * 0.9)
        elif mulot:
            ec, er, ER = NECK + vh(s * 0.145, 0.28, -0.03), vh(0.07, 0.072, 0.02), euler(0.1, s * 0.3, -s * 0.5)
        elif souris:
            ec, er, ER = NECK + vh(s * 0.15, 0.29, -0.03), vh(0.085, 0.08, 0.02), euler(0.1, s * 0.3, -s * 0.5)
        else:
            ec, er, ER = NECK + vh(s * 0.15, 0.25, -0.03), vh(0.05, 0.048, 0.02), euler(0, s * 0.3, -s * 0.8)
        er = er * np.array([oreilles, oreilles, 1.0])
        pied_o = 0.03 if not (ane or chien) else 0.11 if ane else 0.07        # l'oreille tourne autour de sa racine, pas de son milieu
        p.os('ear' + cote, ec - ER @ vh(0, pied_o, 0), ec + ER @ vh(0, 0.04, 0), 'head')
        def oreille(P, ec=ec, ER=ER):
            return fourrure(P, np.tile(K['oreille'], (len(P), 1)), axe=ER @ Yu, force=0.18)

        def creux(P, ec=ec, ER=ER, er=er):
            """L'intérieur rose de l'oreille : fin, plus clair au centre, quelques veinules."""
            q = (P - ec) @ ER
            col = np.tile(K['earIn'], (len(P), 1))
            rr = np.hypot(q[:, 0] / er[0], q[:, 1] / er[1])
            col *= (0.9 + 0.14 * np.clip(1 - rr / 0.68, 0, 1))[:, None]
            for a in (-0.5, 0.0, 0.5):
                x = q[:, 0] * np.cos(a) - q[:, 1] * np.sin(a)
                col[(np.abs(x) < rh(0.0012)) & (rr < 0.55) & (rr > 0.15)] *= 0.88
            return peau(P, col)
        p.forme(E('oreille' + cote, 'ear' + cote, ec, er, R=ER, paint=oreille, proxy='corps', partie='head'), T_)
        p.forme(E('oreilleRose' + cote, 'ear' + cote, ec + ER @ vh(0, -0.004, 0.012), er * np.array([0.68, 0.68, 0.6]), R=ER, paint=creux), T_)
        if ecureuil:            # le pinceau de poils sombres au bout de l'oreille
            p.forme(E('pinceau' + cote, 'ear' + cote, ec + ER @ vh(0, 0.085, -0.004), vh(0.018, 0.034, 0.012), R=ER, couleur=K['furDark']), T_)
        # Les yeux : grands et brillants ; le loir garde les paupières à demi baissées.
        EYE_R = euler(-0.04, s * 0.32, 0)
        o = p.oeil(cote, s, OEIL[s], EYE_R, (HEADC, HEADR), rayon=rh(0.05) * grands_yeux, visible=rh(0.041) * grands_yeux, iris=(rh(0.02) * grands_yeux, rh(-0.002)),
                   couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']),
                   paupiere=dict(couleur=TOUR(s), repos=(rh(0.024) if loir else rh(0.043)) * paupiere, ferme=rh(0.048),
                                 **(dict(bas=rh(0.041) * grands_yeux, creux=0.6, couleurBas=TOUR(s), bordBas=(np.asarray(K['furDark']), rh(0.003)),
                                         fronce=(-0.1, 0.75), peine=(0.95, 0.0), enrobe=1.9, recule=0.2) if vrai else {})))
        yeux.update({'sommet' + cote: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + cote: EYE_R[:, 2], 'haut' + cote: EYE_R[:, 1], 'rayon' + cote: rh(0.041) * grands_yeux})
    p.sourcils(haut=rh(0.012), penche=0.35)

    # Les moustaches : de fins traits sombres, assemblés (trop fins pour la fusion).
    sans = chevre or equide or chien
    if not sans:                                         # la chèvre, l'âne, le cheval, le chien : pas de moustaches
        p.morceau('moustaches', tris=600, mode='assemble', planche=1, lisse=False, plusieurs=True)
    for cote, s in ([] if sans else SIDES):
        for i, (x, y, dy) in enumerate([(0.035, 0.1, 0.025), (0.045, 0.09, 0.0), (0.04, 0.08, -0.025)]):
            a = NECK + vh(s * x, y, BOUT / kh - 0.045)
            b = NECK + vh(s * (x + 0.12), y + dy, BOUT / kh - 0.07)
            p.forme(C(f'moustache{i}{cote}', 'head', a, b, rh(0.0022), rh(0.0011), couleur=K['furDark']), 'moustaches')

    # Ce qu'il porte sur la tête : un morceau à part -----------------------------------------------
    if chapeau == 'noeud':
        p.morceau('chapeau', tris=900, planche=1)
        NC = HEADC + vh(0.02, 0.16, 0.03)
        NR = euler(0.3, 0, 0.25)
        p.forme(E('noeudC', 'head', NC, vh(0.022, 0.02, 0.018), R=NR, couleur=K['chapeauDeep']), 'chapeau')
        for s in (1, -1):
            p.forme(E('noeud' + str(s), 'head', NC + NR @ vh(s * 0.045, 0.004, 0), vh(0.045, 0.03, 0.016), R=NR @ Rz(s * 0.25), couleur=K['chapeau']), 'chapeau')
    elif chapeau in ('casquette', 'casquette_envers'):
        p.morceau('chapeau', tris=1100, planche=1)
        CC = HEADC + vh(0, 0.12, 0.0)
        CR = euler(-0.12, 0, 0) if chapeau == 'casquette' else euler(0.12, np.pi, 0)   # à l'envers : la visière dans le cou
        p.forme(E('calotte', 'head', CC, vh(0.135, 0.07, 0.14), R=CR, couleur=K['chapeau']), 'chapeau')
        p.forme(E('visiere', 'head', CC + CR @ vh(0, -0.02, 0.15), vh(0.1, 0.012, 0.07), R=CR, couleur=K['chapeauDeep']), 'chapeau')
        p.forme(E('bouton', 'head', CC + CR @ vh(0, 0.07, 0), vh(0.016, 0.01, 0.016), couleur=K['chapeauDeep']), 'chapeau')
    elif chapeau == 'beret':
        # Un béret plat de laine, posé de travers, avec sa petite queue au milieu.
        p.morceau('chapeau', tris=1000, planche=1)
        BC = HEADC + vh(0.01, 0.135, -0.01)
        BRt = euler(-0.1, 0, -0.22)

        def laine(P):
            col = np.tile(K['chapeau'], (len(P), 1))
            col = tricot_sur(col, P, np.ones(len(P), bool), pas=rh(0.004), force=0.12)
            col[np.abs((P - BC) @ (BRt @ Yu)) < rh(0.004)] = K['chapeauDeep']
            return col
        p.forme(E('beret', 'head', BC, vh(0.15, 0.04, 0.15), R=BRt, paint=laine), 'chapeau')
        p.forme(C('queue_beret', 'head', BC + BRt @ vh(0, 0.035, 0), BC + BRt @ vh(0, 0.06, 0), rh(0.008), rh(0.005), couleur=K['chapeauDeep']), 'chapeau')
    elif chapeau == 'epi':
        # Un épi : trois mèches de poil dressées sur le haut du crâne (rien n'y tient, ni peigne ni chapeau).
        p.morceau('chapeau', tris=900, planche=1, plusieurs=True)
        base_ = HEADC + vh(0, 0.15, 0.03)
        for i, (x, z, ax, az) in enumerate([(0.0, 0.0, -0.3, 0.0), (-0.018, -0.012, -0.1, 0.45), (0.02, -0.01, -0.15, -0.5)]):
            R_ = euler(ax, 0, az)
            a_ = base_ + vh(x, 0, z)
            p.forme(C(f'meche{i}', 'head', a_, a_ + R_ @ vh(0, 0.06, 0.0), rh(0.014), rh(0.004), couleur=K['furDark']), 'chapeau')
    elif chapeau == 'bonnet_nuit':
        p.morceau('chapeau', tris=1400, planche=1)
        BC = HEADC + vh(0, 0.115, -0.02)
        BRt = euler(-0.25, 0, 0)

        def rayé(P):
            col = np.tile(K['chapeau'], (len(P), 1))
            col[((P[:, 1] + P[:, 2]) / rh(0.035)) % 1.0 < 0.45] = K['chapeauDeep']
            return col
        p.forme(E('bonnet', 'head', BC, vh(0.14, 0.075, 0.14), R=BRt, paint=rayé), 'chapeau')
        a = BC + vh(0, 0.05, -0.02)
        b = a + vh(0.0, 0.07, -0.1)
        c = b + vh(0.06, -0.06, -0.06)
        p.forme(C('pointe1', 'head', a, b, rh(0.075), rh(0.04), paint=rayé), 'chapeau')
        p.forme(C('pointe2', 'head', b, c, rh(0.04), rh(0.018), paint=rayé), 'chapeau')
        p.forme(E('pompon', 'head', c, vh(0.028, 0.028, 0.028), couleur=K['col']), 'chapeau')
    elif chapeau == 'bonnet_meunier':
        # Le bonnet de meunier : une toque de toile souple, blanchie de farine, qui retombe un peu de côté.
        p.morceau('chapeau', tris=1300, planche=1)
        BC = HEADC + vh(0, 0.12, -0.01)
        BRt = euler(-0.15, 0, 0.12)

        def toile(P):
            col = np.tile(K['chapeau'], (len(P), 1))
            col = trame_sur(col, P, np.ones(len(P), bool), pas=rh(0.0018), force=0.07)
            col[np.abs(P[:, 1] - BC[1] + rh(0.03)) < rh(0.008)] = K['chapeauDeep']     # le bord roulé
            return farine(P, col, np.ones(len(P), bool), force=0.7)
        p.forme(E('bonnet', 'head', BC, vh(0.142, 0.07, 0.142), R=BRt, paint=toile), 'chapeau')
        p.forme(E('bouffant', 'head', BC + BRt @ vh(0.03, 0.06, -0.01), vh(0.13, 0.06, 0.12), R=BRt @ Rz(0.2), paint=toile), 'chapeau')
    elif chapeau in ('lunettes_aviateur', 'bandeau'):
        # Une bande autour du front : un œuf aplati un peu plus large que la tête à cette hauteur, dont
        # seul le bord dépasse. Avec deux grosses lunettes d'aviateur relevées sur le front, ou nouée
        # derrière la tête en bandeau, ses deux pans dans la nuque.
        p.morceau('chapeau', tris=1400, planche=1, plusieurs=True)
        dy = 0.135
        f_ = np.sqrt(1 - (dy / 0.162) ** 2)
        BC = HEADC + vh(0, dy, 0)
        coul = K['cuir'] if chapeau == 'lunettes_aviateur' else K['chapeau']
        p.forme(E('bande', 'head', BC, vh(0.168 * f_ + 0.007, 0.013 if chapeau == 'lunettes_aviateur' else 0.024, 0.162 * f_ + 0.007), couleur=coul), 'chapeau')
        if chapeau == 'lunettes_aviateur':
            for s in (1, -1):
                n = V(s * 0.35, 0.35, 1.0)
                n = n / np.linalg.norm(n)
                c = HEADC + vh(s * 0.045, dy + 0.012, 0) + n * rh(0.162 * f_)
                p.forme(Cy('monture' + str(s), 'head', c - n * rh(0.012), c + n * rh(0.012), rh(0.032), couleur=K['chapeauDeep']), 'chapeau')
                p.forme(E('verre' + str(s), 'head', c + n * rh(0.012), vh(0.025, 0.025, 0.025) * np.array([1, 1, 0.3]), R=np.array([np.cross(V(0, 1, 0), n) / np.linalg.norm(np.cross(V(0, 1, 0), n)), np.cross(n, np.cross(V(0, 1, 0), n)) / np.linalg.norm(np.cross(V(0, 1, 0), n)), n]).T, couleur=K['verre']), 'chapeau')
        else:
            NC = HEADC + vh(0.02, dy - 0.01, -0.162 * f_ - 0.004)
            p.forme(E('noeud', 'head', NC, vh(0.024, 0.02, 0.018), couleur=K['chapeauDeep']), 'chapeau')
            for s in (1, -1):
                p.forme(C('pan' + str(s), 'head', NC, NC + vh(s * 0.035, -0.07, -0.02), rh(0.014), rh(0.009), couleur=K['chapeau']), 'chapeau')
    elif chapeau == 'chignon':
        # Un petit chignon gris de grand-mère, piqué de deux aiguilles de bois.
        p.morceau('chapeau', tris=1100, planche=1, plusieurs=True)
        CC = HEADC + vh(0, 0.125, -0.085)

        def cheveux(P):
            col = np.tile(K['cheveux'], (len(P), 1))
            a = np.arctan2((P - CC)[:, 0], (P - CC)[:, 2])
            col *= (1 - 0.08 * (np.sin(a * 7 + (P - CC)[:, 1] / rh(0.01)) > 0.4))[:, None]   # les mèches enroulées
            return col
        p.forme(E('chignon', 'head', CC, vh(0.062, 0.05, 0.058), R=euler(-0.5, 0, 0), paint=cheveux), 'chapeau')
        p.forme(E('chignon2', 'head', CC + vh(0, 0.035, -0.02), vh(0.04, 0.032, 0.038), R=euler(-0.5, 0, 0), paint=cheveux), 'chapeau')
        for s in (1, -1):
            a_ = CC + vh(s * 0.07, 0.02, 0.0)
            p.forme(C('aiguille' + str(s), 'head', a_, a_ + vh(-s * 0.14, 0.03, -0.01), rh(0.005), rh(0.004), couleur=K['bois']), 'chapeau')
    elif chapeau == 'fleur':
        p.morceau('chapeau', tris=900, planche=1)
        FC = NECK + vh(-0.11, 0.3, 0.04)
        FR = euler(0.5, -0.4, 0.3)
        for i in range(5):
            a = i * 2 * np.pi / 5
            p.forme(E(f'petale{i}', 'head', FC + FR @ vh(0.025 * np.cos(a), 0.025 * np.sin(a), 0), vh(0.02, 0.02, 0.009), R=FR, couleur=K['chapeau']), 'chapeau')
        p.forme(E('coeur', 'head', FC + FR @ vh(0, 0, 0.006), vh(0.014, 0.014, 0.01), R=FR, couleur=K['chapeauDeep']), 'chapeau')

    # Les cornes et la barbiche de la chèvre (morceaux à part) ------------------------------------------
    if cornes:
        # Deux cornes annelées qui partent du haut du front et se courbent vers l'arrière ; `cornes` règle
        # leur taille (petits boutons chez un chevreau, belles cornes chez l'adulte).
        p.morceau('cornes', tris=1200, planche=1, plusieurs=True)

        def anneaux_corne(P):
            col = np.tile(K['corne'], (len(P), 1))
            col *= (1 - 0.1 * ((np.linalg.norm(P - HEADC, axis=1) / rh(0.012)) % 1.0 < 0.3))[:, None]
            return col
        for s in (1, -1):
            a_ = HEADC + vh(s * 0.055, 0.125, 0.04)
            b_ = a_ + vh(s * 0.02, 0.08, -0.04) * cornes
            c_ = b_ + vh(s * 0.02, 0.03, -0.075) * cornes
            p.forme(C('corne' + str(s), 'head', a_, b_, rh(0.03) * min(1.0, 0.5 + 0.5 * cornes), rh(0.02) * min(1.0, 0.5 + 0.5 * cornes), paint=anneaux_corne), 'cornes')
            if cornes > 0.6:
                p.forme(C('cornebout' + str(s), 'head', b_, c_, rh(0.02), rh(0.008), paint=anneaux_corne), 'cornes')
    if equide:
        # La crinière : une rangée de grosses mèches au milieu du crâne, du front à la nuque ; courte et droite chez
        # l'âne, longue et couchée chez le cheval, avec un toupet qui tombe sur le front.
        p.morceau('criniere', tris=2200, planche=1, plusieurs=True)

        def crin(ax):
            return lambda P: poil_sur(np.tile(K['criniere'], (len(P), 1)), P, None, pas=rh(0.004), long=7.0, force=0.32, axe=ax)
        for i, a in enumerate(np.linspace(1.05, 3.5, 17 if ane else 9)):
            D_ = np.array([0.0, np.sin(a), np.cos(a)])
            pied_ = HEADC + HEADR * D_ * 0.95
            if ane:
                p.forme(C(f'crin{i}', 'head', pied_, pied_ + D_ * rh(0.036 + 0.008 * (i % 2)), rh(0.026), rh(0.019), paint=crin(D_)), 'criniere')
            else:
                T_c = np.array([0.0, np.cos(a), -np.sin(a)]) * -1.0     # le long du crâne, vers la nuque
                x_ = 0.022 * (1 if i % 2 else -1)
                bout_ = pied_ + D_ * rh(0.02) + T_c * rh(0.03) + vh(x_ * 2.2, 0, 0)
                p.forme(C(f'crin{i}', 'head', pied_ + D_ * rh(0.012) + vh(x_ * 0.4, 0, 0), bout_, rh(0.04), rh(0.022), paint=crin(T_c)), 'criniere')
        if cheval:
            for i, (x, dx) in enumerate([(-0.016, -0.03), (0.0, 0.006), (0.016, 0.036)]):
                a_ = HEADC + vh(x, 0.158, 0.06)
                b_ = HEADC + vh(x + dx, 0.118 - 0.012 * (i == 1), 0.13)
                p.forme(C(f'toupet{i}', 'head', a_, b_, rh(0.026), rh(0.01), paint=crin(b_ - a_)), 'criniere')
    if barbiche:
        # Une petite barbiche sous le menton, du poil clair, qui suit la mâchoire.
        p.morceau('barbiche', tris=700, planche=1)
        BB = NECK + vh(0, 0.004, 0.155)
        p.forme(E('barbiche', 'jaw', BB, vh(0.02, 0.032, 0.018), R=euler(0.35, 0, 0),
                  paint=lambda P: fourrure(P, np.tile(K['cream'], (len(P), 1)), axe=V(0, -1.0, 0.2), force=0.3)), 'barbiche')
    if clochette:
        # Un collier de cuir rouge et sa clochette dorée : on l'entend, et on la voit de loin.
        p.morceau('clochette', tris=1100, planche=1, plusieurs=True)
        dy = 0.08
        f_ = np.sqrt(1 - (dy / 0.15) ** 2)
        CO = WAIST + v(0, 0.09 + dy, 0)
        p.forme(E('collier', 'chest', CO, v(0.148 * f_ * ventre + 0.008, 0.012, 0.138 * f_ * ventre + 0.008), couleur=K['collier']), 'clochette')
        CL = CO + v(0, -0.065, 0.138 * ventre + 0.02)     # elle pend sur la poitrine, sous le menton
        p.forme(C('lien', 'chest', CO + v(0, -0.005, 0.138 * f_ * ventre + 0.006), CL + v(0, 0.02, -0.006), r(0.005), r(0.005), couleur=K['collier']), 'clochette')
        p.forme(E('cloche', 'chest', CL, v(0.03, 0.034, 0.026), couleur=K['cloche']), 'clochette')
        p.forme(E('battant', 'chest', CL + v(0, -0.032, 0.004), v(0.01, 0.01, 0.01), couleur=np.asarray(K['cloche']) * 0.6), 'clochette')
    if lunettes:
        # Des lunettes rondes cerclées, posées devant les yeux : deux anneaux faits de petits bouts,
        # un pont sur le museau, deux branches vers les oreilles (assemblées : trop fines pour la fusion).
        p.morceau('lunettes', tris=1400, mode='assemble', planche=1, lisse=False, plusieurs=True)
        N_ = 14
        dedans = {}
        for cote, s in SIDES:
            ER_ = euler(-0.04, s * 0.32, 0)
            c_ = OEIL[s] + ER_[:, 2] * rh(0.05) * grands_yeux * 0.95
            R_ = rh(0.047) * grands_yeux
            pts = [c_ + R_ * (np.cos(2 * np.pi * i / N_) * ER_[:, 0] + np.sin(2 * np.pi * i / N_) * ER_[:, 1]) for i in range(N_ + 1)]
            for i in range(N_):
                p.forme(C(f'cercle{i}{cote}', 'head', pts[i], pts[i + 1], rh(0.0045), rh(0.0045), couleur=K['monture']), 'lunettes')
            ext = c_ + R_ * s * ER_[:, 0]
            dedans[s] = c_ - R_ * s * ER_[:, 0]
            p.forme(C('branche' + cote, 'head', ext, NECK + vh(s * 0.155, 0.2, -0.02), rh(0.004), rh(0.004), couleur=K['monture']), 'lunettes')
        mil = (dedans[1] + dedans[-1]) / 2 + vh(0, 0.008, 0.012)
        for s in (1, -1):
            p.forme(C('pont' + str(s), 'head', dedans[s], mil, rh(0.004), rh(0.004), couleur=K['monture']), 'lunettes')

    # L'outil dans la poche du tablier : un morceau à part, comme le chapeau --------------------------
    if outil == 'marteau':
        p.morceau('outil', tris=700, planche=1, plusieurs=True)
        PO = HIPS + v(0.04, 0.1, 0.17)                    # sort de la poche du tablier, manche vers le haut
        AX = euler(-0.35, 0, -0.3) @ Yu
        bas, haut_ = PO - AX * r(0.02), PO + AX * r(0.1)
        p.forme(C('manche_marteau', 'hips', bas, haut_, r(0.011), r(0.01), couleur=K['bois']), 'outil')
        tr = np.cross(AX, Zf)
        tr = tr / np.linalg.norm(tr)
        p.forme(Cy('tete_marteau', 'hips', haut_ - tr * r(0.03), haut_ + tr * r(0.03), r(0.014), couleur=K['fer']), 'outil')

    # Les piquants du hérisson : des cônes serrés, fondus ensemble (un manteau hérissé), en deux morceaux à
    # part (le crâne, le dos) pour que la tête bouge sans tirer le dos. Ils sont brun foncé à la racine, rayés,
    # clairs au bout ; plantés dans la peau et couchés vers l'arrière (le crâne) ou vers le bas (le dos).
    if herisson:
        def piquants(nom, os_, centre, rayons, garde, couche, long_, base, n, morceau, leve=0.45, allonge=0.0):
            i = np.arange(n) + 0.5
            phi = np.arccos(1 - 2 * i / n)
            th = np.pi * (1 + 5 ** 0.5) * i
            D = np.stack([np.sin(phi) * np.cos(th), np.cos(phi), np.sin(phi) * np.sin(th)], axis=1)
            rng_ = np.random.default_rng(n)                  # un peu de désordre, toujours le même : pas une brosse
            j = 0
            for d_ in D:
                bruit = rng_.normal(0, 0.1, 3)
                lg = 0.85 + 0.3 * rng_.random()
                if not garde(d_):
                    continue
                nrm = d_ / rayons
                nrm = nrm / np.linalg.norm(nrm)
                pied = centre + rayons * d_
                t_ = couche - (couche @ nrm) * nrm             # couchés le long de la peau, dans le sens du poil
                t_ = t_ / max(np.linalg.norm(t_), 1e-6)
                dr = leve * nrm + t_ + bruit
                dr = dr / np.linalg.norm(dr)
                L_ = long_ * lg * (1 + allonge * max(0.0, -d_[2]))   # plus longs vers l'arrière
                a_, b_ = pied - dr * L_ * 0.3, pied + dr * L_

                def raye(P, a_=a_, b_=b_):
                    t = np.clip(((P - a_) @ (b_ - a_)) / np.dot(b_ - a_, b_ - a_), 0, 1)
                    col = np.tile(K['piquant'], (len(P), 1))
                    col[t < 0.35] *= 0.8                       # la racine plus sombre
                    m = t >= 0.78                              # la pointe claire, fondue
                    f = np.clip((t[m] - 0.78) / 0.12, 0, 1)[:, None]
                    col[m] = col[m] * (1 - f) + np.asarray(K['piquantBout']) * f
                    return col
                p.forme(C(f'{nom}{j}', os_, a_, b_, base, base * 0.3, paint=raye), morceau)
                j += 1
        p.morceau('piquants_tete', tris=8000, planche=1, plusieurs=True)
        # Le crâne : du haut du front (au-dessus des sourcils) à la nuque, en laissant le visage et les oreilles.
        piquants('pt', 'head', HEADC, HEADR, CRANE_PIQUE, V(0, -0.35, -1.0), rh(0.08), rh(0.017), 1100, 'piquants_tete', leve=0.55, allonge=0.6)
        p.morceau('piquants_dos', tris=10000, planche=0, plusieurs=True)
        # Le dos et les flancs, de sous la nuque jusqu'au bas des reins, couchés vers le bas.
        piquants('pd', 'chest', CHESTC, CHESTR * 1.02, lambda d: d[2] < -0.3 and d[1] < 0.6 and d[1] > -0.5, V(0, -1.0, -0.15), r(0.095), r(0.017), 700, 'piquants_dos', leve=0.6)
        piquants('pb', 'hips', BELLYC, BELLYR * 1.02, lambda d: d[2] < -0.45 and d[1] < 0.35 and d[1] > -0.5, V(0, -1.0, -0.15), r(0.085), r(0.016), 650, 'piquants_dos', leve=0.5)

    # La flûte de bois dans la main gauche (p.tient = 'L' : la main reste fermée dessus ; la droite prend les objets) -------------------
    if outil == 'flute':
        p.morceau('outil', tris=900, planche=1, plusieurs=True)
        mR = p.info['mains']['L']
        st = MAIN
        prise = mR['poignet'] + mR['doigts'] * (st['y'] + st['len'][0] * 0.55) + mR['paume'] * st['r'] * 1.6
        ax = mR['travers']
        haut_f, bas_f = prise + ax * r(0.1), prise - ax * r(0.05)
        def flute_bois(P):
            col = np.tile(K['bois'], (len(P), 1))
            t = (P - bas_f) @ ax
            for u in (0.025, 0.04, 0.055, 0.07):              # les trous, sur le dessus
                col[(np.abs(t - r(u)) < r(0.004)) & (((P - prise) @ mR['doigts']) < -r(0.004))] = np.asarray(K['bois']) * 0.35
            col[t > r(0.12)] = np.asarray(K['bois']) * 0.7     # le bec plus foncé
            return col
        p.forme(Cy('flute', 'handL', bas_f, haut_f, r(0.009), r(0.009), paint=flute_bois), 'outil')
        p.forme(Cy('bec', 'handL', haut_f, haut_f + ax * r(0.025), r(0.0095), r(0.0065), paint=flute_bois), 'outil')
        p.tient = 'L'

    # Les retouches de forme et les expressions ---------------------------------------------------
    if vrai:
        visage_vrai(p, B, lambda s: NECK + vh(s * 0.115, 0.1, 0.11), 0.8 * kh, BO, sourire, loir)
    else:
        coin = lambda s: NECK + vh(s * 0.04, 0.072, BOUT / kh - 0.035)
        p.retouche('sourire', [(coin(s), rh(0.032), vh(s * 0.004, 0.013, 0)) for s in (1, -1)])
        p.retouche('moue', [(coin(s), rh(0.03), vh(-s * 0.002, -0.009, 0)) for s in (1, -1)])
        p.expression('neutre', retouches=dict(sourire=sourire))   # un air gentil au repos
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.0 if loir else 0.1)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-1.0 if loir else -0.5, machoire=0.55)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.25)
        p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.15)
        p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations -------------------------------------
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, evite=['tete', 'oreilleL', 'oreilleR'])
    p.ancre('cou', 'chest', centre=WAIST + v(0, 0.19, 0.004), rayon=r(0.08))
    p.ancre('corps', 'chest', centre=CHESTC, rayons=CHESTR)
    p.ancre('yeux', 'head', **yeux)
    p.ancre('dos', 'chest', centre=CHESTC - Zf * CHESTR[2], normale=-Zf, rayons=CHESTR)
    pieds = {}
    for cote, s in SIDES:
        m = M[cote]
        pied, jambe_ = p.part('pied' + cote), p.part('jambe' + cote)
        pieds.update({'centre' + cote: pied.c, 'rayons' + cote: pied.r, 'cheville' + cote: m['an'], 'genou' + cote: m['kn'], 'jambe' + cote: [jambe_.ra, jambe_.rb]})
    p.ancre('pieds', 'foot', **pieds)
    p.amplitude('head', Xl, -0.3, 0.5)
    p.amplitude('head', Yu, -0.7, 0.7)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for cote, s in SIDES:
        p.amplitude('foreArm' + cote, p.info['bras'][cote]['charniere'], 0.0, 1.9)
        p.amplitude('upperArm' + cote, Zf, -s * 0.5, s * 1.6)
        p.amplitude('upperArm' + cote, Xl, -1.5, 0.6)
        p.amplitude('hand' + cote, p.info['bras'][cote]['charniere'], -0.7, 0.7)
    p.cou = dict(lacet=0.7, haut=0.3, bas=0.5)
    p.aisance.update(penche_bassin=0.7, pencher_bras=0.55)   # grandes mains, jambes courtes : penché, la main passe devant la cuisse
    if tete > 1.0:                                       # une grosse tête (un enfant) : les bras levés ne montent pas aussi haut
        f = min(1.0, (tete - 1.0) / 0.2)
        p.aisance.update(etirer_haut=0.95 - 0.45 * f, joie_haut=0.75 - 0.45 * f, salut_haut=0.25 - 0.25 * f, salut_pli=1.15 - 0.15 * f)
    if chevre or ane:                                    # les longues oreilles, à l'horizontale ou dressées : les bras levés restent plus bas
        p.aisance.update(etirer_haut=min(p.aisance.get('etirer_haut', 0.95), 0.5), joie_haut=min(p.aisance.get('joie_haut', 0.75), 0.35))
    p.aisance.update(aisance or {})
    p.parole['rythme'] = 0.8 if loir else 1.15          # la souris parle vite, le loir lentement
    p.gestes = list(gestes)                              # gestes de caractère (mouvements.py, caractere())
    p.pieces = []                                        # tenue peinte, chapeau fait partie de lui
    return p


def visage_vrai(p, B, joue, e, BO, sourire, loir):
    """Les expressions de la vraie bouche (celles de Barnabé, à l'échelle `e` de la tête) : la joie est dans les yeux
    et les joues, la bouche reste petite et ronde. Les sourcils de cette base penchent à l'envers de ceux de Barnabé :
    penché > 0 baisse le bout du nez (colère), < 0 le monte (tristesse, peur)."""
    coin, milieu = lambda s: B.coin(s), B.coin(0, 0)
    so, mo, oh = BO['sourire'], BO['moue'], BO['oh']

    def d(x, y, z, f=1.0):
        return V(x, y, z) * e * f
    p.depliage = 66.0                                    # plus serré : sinon des bouts de peau se partagent la même image (taches sur l'oreille)
    p.raides = dict(truffe=0.014 * e)
    p.retouche('sourire', [(coin(s), 0.06 * e, d(s * 0.004, 0.017, -0.006, so)) for s in (1, -1)]
               + [(joue(s), 0.08 * e, d(s * 0.006, 0.018, 0.008)) for s in (1, -1)]
               + [(B.coin(s, 0.65) + d(0, -0.006, 0), 0.03 * e, d(0, -0.006, 0.002), 'bas') for s in (1, -1)])
    p.retouche('moue', [(coin(s), 0.07 * e, d(-s * 0.006, -0.026, 0, mo)) for s in (1, -1)]
               + [(milieu + d(0, -0.006, 0), 0.05 * e, d(0, 0.007, 0.008), 'bas')])
    p.retouche('dents', [(milieu, 0.09 * e, d(0, -0.017, 0), 'bas'), (milieu, 0.09 * e, d(0, 0.012, 0), 'haut')]
               + [(coin(s), 0.05 * e, d(s * 0.01, -0.008, -0.006)) for s in (1, -1)])
    p.retouche('oh', [(coin(s), 0.09 * e, d(-s * 0.02, -0.016, 0.01, oh)) for s in (1, -1)]
               + [(B.coin(s, 0.65) + d(0, -0.006, 0), 0.03 * e, d(0, -0.01, 0, oh), 'bas') for s in (1, -1)])   # une bouche ronde, pas en V
    p.expression('neutre', retouches=dict(sourire=0.5 * sourire))
    p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.7, -0.15), paupieres=-0.3, rieurs=0.65)
    p.expression('ravi', retouches=dict(sourire=0.6, oh=0.15), sourcils=(1.0, -0.15), paupieres=-0.4, rieurs=0.8, machoire=BO['joie'])
    p.expression('surpris', retouches=dict(oh=0.9), sourcils=(1.0, 0.0), paupieres=-1.0 if loir else -0.5, machoire=0.65)
    p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.4, -1.3), peine=1.0, paupieres=BO['voile'])
    p.expression('fache', retouches=dict(moue=1.0, dents=0.6), sourcils=(-0.8, 1.0), fronce=1.0, paupieres=BO['voile'], machoire=0.1)
    p.expression('peur', retouches=dict(dents=1.0, moue=0.6), sourcils=(0.9, -0.7), paupieres=-1.0 if loir else -0.5, machoire=0.3)
    p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85, **(dict(peine=1.0) if loir else {}))   # la paupière lourde du loir laisse un filet blanc en haut
