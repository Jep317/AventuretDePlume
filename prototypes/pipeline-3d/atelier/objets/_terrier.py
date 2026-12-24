# Les objets du souterrain de Mamie Bérénice (lot ED2, chapitre du mystère, 24/12) : le tunnel sous la poste et son
# terrier tout rond. Le « _ » : ce n'est pas un objet ; chaque terrier_*.py appelle une fonction d'ici.
#
# À la taille de Bérénice (80 cm, assise 11 cm). La terre du tunnel et de la pièce, les racines, la corde sont faites par
# la page (src/souterrain-relief.ts, src/souterrain-monde.ts). Aucun écrit n'est peint : le brouillon et le nom sous chaque
# portrait sont des étiquettes. Le VIOLET est permis ici (encre, mûres, châle) : c'est la réponse du mystère.
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Ry, Rz, T, V
from fabrique.matieres import bois, nappe, planche, ton
from fabrique.ouvrage import Objet
from objets._poste import grossir

VIOLET, VIOLET_CLAIR, MURE = '#6A3C9C', '#8A4FC0', '#3E2453'
FER, LAITON = '#3D4148', '#B98A3C'
TABLE_H, TABLE_R = 0.32, 0.4
ASSISE = 0.108


def _objet(ident, nom, image=256, lisse=False):
    return Objet(ident, nom, image=image, mode='assemble', lisse=lisse)


def plume_oie():
    """La plume d'oie. Origine : la pointe ; elle se dresse vers +y, le plat vers +z. Prise : entre pouce et index."""
    o = _objet('terrier_plume_oie', "La plume d'oie", 128, True)
    K = o.couleurs(tuyau='#E9DDBE', barbe='#F4F0E6', ombre='#D5CDBC', encre=VIOLET)
    o.forme(C('pointe', None, V(0, 0, 0), V(0, 0.018, 0), 0.0012, 0.0032, couleur=K['encre'], maille=0.5))
    o.forme(C('tuyau', None, V(0, 0.018, 0), V(0.004, 0.2, 0), 0.0034, 0.0018, couleur=K['tuyau'], maille=0.5, proxy='objet'))

    def barbes(P):
        col = np.tile(K['barbe'], (len(P), 1))
        col[np.sin((P[:, 1] - np.abs(P[:, 0]) * 0.7) * 420) > 0.72] = K['ombre']
        return col
    o.forme(C('barbe', None, V(0.002, 0.095, 0), V(0.012, 0.225, 0), 0.02, 0.012, plat=0.14, face=V(0, 0, 1), paint=barbes, maille=0.7))
    o.forme(C('barbe2', None, V(-0.004, 0.11, 0), V(0.0, 0.19, 0), 0.021, 0.018, plat=0.1, face=V(0, 0, 1), paint=barbes, maille=0.7))
    o.forme(E('bout', None, V(0.016, 0.238, 0), V(0.008, 0.016, 0.002), R=Rz(-0.3), couleur=K['barbe'], maille=0.5))
    o.prise('tuyau', 'pince', centre=[0.001, 0.045, 0], axe=[0, 0, 1], epaisseur=0.007, profondeur=0.012, approche=[0, 1, 0])
    return o


def encrier():
    o = _objet('terrier_encrier', "Le pot d'encre de mûre", 128, True)
    K = o.couleurs(gres='#C9B79A', bande='#8F7552', encre=VIOLET, sombre=MURE)

    def pot(P):
        col = np.tile(K['gres'], (len(P), 1))
        col[np.abs(P[:, 1] - 0.028) < 0.006] = K['bande']
        # une coulure d'encre, d'un côté
        col[(P[:, 2] > 0) & (np.abs(P[:, 0] - 0.012) < 0.006 + (P[:, 1] - 0.03) * 0.12) & (P[:, 1] > 0.022)] = K['encre']
        return col
    o.forme(Cy('pot', None, V(0, 0, 0), V(0, 0.048, 0), 0.036, 0.034, paint=pot, cotes=18, proxy='objet'))
    o.forme(T('levre', None, V(0, 0.049, 0), 0.03, 0.005, couleur=K['bande'], maille=0.5))
    o.forme(Cy('encre', None, V(0, 0.046, 0), V(0, 0.0495, 0), 0.028, couleur=K['encre'], cotes=16))
    # la plume y trempe, penchée
    o.accroche('plume', (-0.012, 0.03, 0), normale=(0.42, 0.9, 0.1), haut=(0, 0.1, -1))
    o.zone('encrier', (0, 0.03, 0), (0.05, 0.05, 0.05))
    return o


def table():
    """Une tranche de gros tronc sur trois racines."""
    o = _objet('terrier_table', 'La table ronde', 512)
    K = o.couleurs(encre=VIOLET)

    def dessus(P):
        d, a = np.hypot(P[:, 0], P[:, 2]), np.arctan2(P[:, 2], P[:, 0])
        r = d * (1 + 0.05 * np.sin(a * 3 + 1))
        k = 1.9 + 0.35 * np.sin(r * 95)
        k = np.where(d > TABLE_R - 0.025, 0.7, k)
        col = ton('planche', k)
        # deux taches d'encre anciennes : elle écrit ici depuis longtemps
        for x, z, t in ((0.21, 0.1, 0.022), (0.25, 0.13, 0.011)):
            col[(np.hypot(P[:, 0] - x, P[:, 2] - z) < t) & (P[:, 1] > TABLE_H - 0.004)] = K['encre']
        return col
    o.forme(Cy('plateau', None, V(0, TABLE_H - 0.045, 0), V(0, TABLE_H, 0), TABLE_R - 0.02, TABLE_R, paint=dessus, cotes=28, proxy='meuble', partie='meuble'))
    o.forme(Cy('fut', None, V(0, 0.1, 0), V(0, TABLE_H - 0.04, 0), 0.075, 0.12, paint=bois(), cotes=10))
    for k in range(4):
        a = 0.6 + k * np.pi / 2
        c, s = np.cos(a), np.sin(a)
        o.forme(C(f'racine{k}', None, V(0.03 * c, 0.15, 0.03 * s), V(0.25 * c, 0.022, 0.25 * s), 0.05, 0.022, paint=bois((c, -0.5, s)), maille=0.5))
    o.appui('dessus', TABLE_H, 0.56, 0.56)
    o.zone('table', (0, TABLE_H / 2, 0), (TABLE_R, TABLE_H / 2 + 0.06, TABLE_R))
    return o


def feuilles():
    """Les grandes feuilles de papier (elle écrit gros) ; dessus, le brouillon : une étiquette vierge."""
    o = _objet('terrier_feuilles', 'Les grandes feuilles', 256)
    K = o.couleurs(papier='#F6EFDC', papier2='#EADFC4', papier3='#DDD0B2')
    for k, (x, z, a, c) in enumerate(((0.03, -0.015, 0.22, 'papier3'), (-0.02, 0.01, -0.13, 'papier2'), (0, 0, 0, 'papier'))):
        o.forme(Bo(f'feuille{k}', None, V(x, 0.0015 + k * 0.003, z), V(0.18, 0.0013, 0.125), R=Ry(a), couleur=K[c], proxy='objet' if k == 2 else None))
    o.etiquette('brouillon', (0, 0.0093, 0), 0.33, 0.22, normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('brouillon', (0, 0.01, 0), (0.2, 0.03, 0.15))
    return o


def fauteuil():
    """Le fauteuil de Mamie : même construction que poste_fauteuil, à sa taille, en velours moutarde rapiécé."""
    o = _objet('terrier_fauteuil', 'Le fauteuil de Mamie Bérénice', 256, True)
    K = o.couleurs(velours='#B8863A', clair='#D3A656', piece='#7F8F58', fil='#F0E3C4')
    lx = 0.305
    for i, (x, z) in enumerate(((-0.27, -0.2), (0.27, -0.2), (-0.27, 0.04), (0.27, 0.04))):
        o.forme(C(f'pied{i}', None, V(x, 0.01, z), V(x, 0.04, z), 0.014, 0.018, paint=bois()))
    o.forme(E('assise', None, V(0, 0.062, -0.065), V(0.31, 0.036, 0.12), couleur=K['velours'], proxy='meuble', partie='meuble'))
    o.forme(E('coussin', None, V(0, 0.093, -0.058), V(0.24, 0.016, 0.1), couleur=K['clair']))

    def dos(P):
        col = np.tile(K['velours'], (len(P), 1))
        q = np.maximum(np.abs(P[:, 0] + 0.15), np.abs(P[:, 1] - 0.27))
        devant = P[:, 2] > -0.24
        col[devant & (q < 0.05)] = K['piece']
        col[devant & (np.abs(q - 0.05) < 0.004) & (np.sin((P[:, 0] + P[:, 1]) * 260) > 0)] = K['fil']
        return col
    o.forme(E('dossier', None, V(0, 0.33, -0.235), V(0.33, 0.29, 0.07), paint=dos, proxy='meuble', partie='meuble'))
    for i, s in enumerate((-1, 1)):
        o.forme(E(f'oreille{i}', None, V(s * 0.3, 0.4, -0.17), V(0.045, 0.15, 0.085), couleur=K['velours']))
        o.forme(C(f'accoudoir{i}', None, V(s * lx, 0.155, -0.19), V(s * lx, 0.155, 0.04), 0.036, couleur=K['velours'], proxy='meuble', partie='meuble'))
        o.forme(E(f'flanc{i}', None, V(s * lx, 0.09, -0.075), V(0.033, 0.06, 0.12), couleur=K['velours']))
    for i, x in enumerate((-0.12, 0.0, 0.12)):
        o.forme(E(f'capiton{i}', None, V(x, 0.43, -0.17), V(0.01, 0.01, 0.006), couleur=K['clair']))
    o.appui('assise', hauteur=ASSISE, largeur=0.47, profondeur=0.19, centre=(0, -0.062))
    o.place('assis', (0.0, 0.0), 0.0, assise=ASSISE)
    o.accroche('chale', (0, 0, 0), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('fauteuil', (0, 0.3, -0.1), (0.36, 0.32, 0.22))
    grossir(o)
    return o


def chale():
    """Le châle violet, jeté sur le dossier du fauteuil (même origine que lui)."""
    o = _objet('terrier_chale', 'Le châle violet', 256, True)
    K = o.couleurs(laine=VIOLET, clair=VIOLET_CLAIR, frange='#B48AD8')

    def mailles(P):
        col = np.tile(K['laine'], (len(P), 1))
        col[np.abs(np.sin(P[:, 0] * 48) - np.sin(P[:, 1] * 48)) < 0.22] = K['clair']
        return col
    o.forme(E('chale', None, V(0, 0.335, -0.235), V(0.342, 0.297, 0.084), coupe=0.42, paint=mailles, maille=0.8))
    for s, z in ((1, -0.168), (-1, -0.305)):
        for k in range(15):
            x = -0.27 + k * 0.54 / 14
            dz = 0.022 * (x / 0.27) ** 2 * s
            o.forme(C(f'frange{s}{k}', None, V(x, 0.424, z - dz), V(x + 0.004 * np.sin(k * 2.1), 0.38, z - dz + 0.002 * s), 0.0055, 0.0035, couleur=K['frange'], maille=0.3))
    return o


ETAGES = (0.06, 0.44, 0.8)


def etagere():
    """Trois planches entre deux grosses racines, contre la terre."""
    o = _objet('terrier_etagere', 'Les étagères', 512)
    for s in (-1, 1):
        o.forme(C(f'racine{s}', None, V(s * 0.56, 0, -0.03), V(s * 0.53, 0.6, -0.05), 0.05, 0.038, paint=bois(), maille=0.5, proxy='meuble', partie='meuble'))
        o.forme(C(f'racine_h{s}', None, V(s * 0.53, 0.6, -0.05), V(s * 0.6, 1.2, -0.09), 0.038, 0.02, paint=bois(), maille=0.5))
        o.forme(C(f'radicelle{s}', None, V(s * 0.54, 0.75, -0.05), V(s * 0.68, 0.98, -0.02), 0.018, 0.006, paint=bois(), maille=0.4))
    for k, y in enumerate(ETAGES):
        o.forme(Bo(f'planche{k}', None, V(0, y - 0.013, 0), V(0.56 - 0.015 * k, 0.013, 0.12), R=Rz((0.012, -0.01, 0.006)[k]), paint=planche((1, 0, 0)), proxy='meuble', partie='meuble'))
        o.appui(f'etage{k}', y, 1.0, 0.22)
    # où poser : la vieille lanterne et la clochette des gardiens en haut, les bocaux dessous
    pose = dict(normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('lanterne', (-0.22, ETAGES[2] + 0.002, 0.0), **pose)
    o.accroche('clochette', (0.2, ETAGES[2] + 0.003, 0.02), **pose)
    for i, (k, x) in enumerate(((1, -0.38), (1, -0.2), (1, -0.02), (1, 0.17), (1, 0.37), (0, -0.34), (0, -0.13), (0, 0.1))):
        o.accroche(f'bocal.{i + 1}', (x, ETAGES[k] + 0.006, 0.01 * (-1) ** i), **pose)
    o.zone('lanterne', (-0.22, ETAGES[2] + 0.16, 0), (0.12, 0.17, 0.12))
    o.zone('clochette', (0.2, ETAGES[2] + 0.07, 0), (0.09, 0.09, 0.09))
    return o


def bocal():
    o = _objet('terrier_bocal', 'Un bocal de mûres', 128, True)
    K = o.couleurs(mure=MURE, clair='#6B4489', verre='#B9CDCB', tissu='#C8573F', tissu2='#F0E3C4', ficelle='#D9C48E')

    def dedans(P):
        # des mûres serrées contre le verre
        q = np.sin(P[:, 1] * 150) * np.sin(np.arctan2(P[:, 2], P[:, 0]) * 9 + np.floor(P[:, 1] * 48) * 1.6)
        col = np.where(q[:, None] > 0.25, K['clair'], K['mure'])
        col[P[:, 1] > 0.108] = K['verre']
        return col
    o.forme(Cy('verre', None, V(0, 0, 0), V(0, 0.125, 0), 0.052, 0.05, paint=dedans, cotes=18, proxy='objet'))

    def vichy(P):
        a = (np.sin(P[:, 0] * 260) > 0) ^ (np.sin(P[:, 2] * 260) > 0)
        return np.where(a[:, None], K['tissu'], K['tissu2'])
    o.forme(Cy('jupe', None, V(0, 0.112, 0), V(0, 0.135, 0), 0.06, 0.047, paint=vichy, cotes=14))
    o.forme(E('couvercle', None, V(0, 0.133, 0), V(0.047, 0.014, 0.047), paint=vichy, maille=0.5))
    o.forme(T('ficelle', None, V(0, 0.128, 0), 0.05, 0.003, couleur=K['ficelle'], maille=0.4))
    return o


def vieille_lanterne():
    """La lanterne des gardiens : laiton terni, six vitres, un toit en bulbe, un grand anneau. Éteinte."""
    o = _objet('terrier_vieille_lanterne', 'La vieille lanterne des gardiens', 256)
    K = o.couleurs(laiton=LAITON, terni='#8A6A34', vitre='#DDE6DC', meche='#4A3B2C', bougie='#EFE3C6')
    o.forme(Cy('socle', None, V(0, 0, 0), V(0, 0.025, 0), 0.085, 0.078, couleur=K['terni'], cotes=6, proxy='meuble'))
    o.forme(Cy('socle2', None, V(0, 0.025, 0), V(0, 0.04, 0), 0.07, 0.064, couleur=K['laiton'], cotes=6))
    o.forme(Cy('vitres', None, V(0, 0.04, 0), V(0, 0.18, 0), 0.056, couleur=K['vitre'], cotes=6))
    for k in range(6):
        a = k * np.pi / 3
        x, z = 0.06 * np.cos(a), 0.06 * np.sin(a)
        o.forme(C(f'montant{k}', None, V(x, 0.038, z), V(x, 0.182, z), 0.005, couleur=K['laiton'], maille=0.4))
    # une étoile de laiton sur la vitre de devant : l'emblème des gardiens
    for k in range(5):
        a = np.pi / 2 + k * 2 * np.pi / 5
        o.forme(C(f'etoile{k}', None, V(0, 0.11, 0.051), V(0.028 * np.cos(a), 0.11 + 0.028 * np.sin(a), 0.051), 0.0085, 0.002, couleur=K['laiton'], maille=0.4))
    o.forme(Cy('toit', None, V(0, 0.18, 0), V(0, 0.225, 0), 0.078, 0.034, couleur=K['laiton'], cotes=6))
    o.forme(E('bulbe', None, V(0, 0.235, 0), V(0.034, 0.028, 0.034), couleur=K['terni'], maille=0.5))
    o.forme(T('anneau', None, V(0, 0.29, 0), 0.034, 0.005, R=Rx(np.pi / 2), couleur=K['laiton'], maille=0.6))
    return o


def _cadre(ident, nom):
    """Un cadre ovale de bois, son fond, sa plaque (étiquette « nom ») ; il pend au mur, la face vers +z, l'origine au milieu."""
    o = _objet(ident, nom, 256, True)
    K = o.couleurs(cadre='#8A5E34', dore='#C79A4A', fond='#C9BE9C', plaque='#D9C48E')
    o.forme(E('fond', None, V(0, 0, 0), V(0.15, 0.19, 0.014), couleur=K['fond'], maille=0.6))
    for k in range(28):
        a, b = 2 * np.pi * k / 28, 2 * np.pi * (k + 1) / 28
        o.forme(C(f'cadre{k}', None, V(0.155 * np.cos(a), 0.195 * np.sin(a), 0.006), V(0.155 * np.cos(b), 0.195 * np.sin(b), 0.006), 0.017, couleur=K['cadre' if k % 7 else 'dore'], maille=0.3))
    o.forme(Bo('plaque', None, V(0, -0.245, 0.008), V(0.105, 0.03, 0.006), couleur=K['plaque']))
    o.etiquette('nom', (0, -0.245, 0.0148), 0.2, 0.055)
    o.zone('portrait', (0, -0.03, 0.01), (0.18, 0.25, 0.04))
    return o


def _oeil(o, x, y, z, r=0.0105):
    o.forme(E(f'oeil{x}', None, V(x, y, z), V(r, r * 1.15, r * 0.6), couleur='#231A14', maille=0.4))
    o.forme(E(f'eclat{x}', None, V(x + r * 0.3, y + r * 0.45, z + r * 0.5), V(r * 0.3, r * 0.3, r * 0.2), couleur='#FFFFFF', maille=0.3))


def portrait_blaireau():
    """Le premier gardien (son nom : gardiens.ts) : un vieux blaireau à lunettes rondes, écharpe verte."""
    o = _cadre('terrier_portrait_blaireau', 'Portrait du premier gardien, le blaireau')
    K = o.couleurs(gris='#8C877E', blanc='#EFEAE0', noir='#3A3632', echarpe='#5C7A4A', or_='#C79A4A', nez='#2B2320', manteau='#6A4F37')
    o.forme(E('buste', None, V(0, -0.12, 0.012), V(0.1, 0.06, 0.02), couleur=K['manteau'], maille=0.6))
    o.forme(E('echarpe', None, V(0, -0.075, 0.022), V(0.066, 0.022, 0.02), couleur=K['echarpe'], maille=0.6))
    o.forme(E('tete', None, V(0, 0.0, 0.02), V(0.074, 0.076, 0.026), couleur=K['blanc'], maille=0.7))
    for s in (-1, 1):
        o.forme(E(f'oreille{s}', None, V(s * 0.055, 0.066, 0.014), V(0.02, 0.02, 0.012), couleur=K['noir'], maille=0.5))
        o.forme(E(f'bande{s}', None, V(s * 0.034, 0.018, 0.03), V(0.017, 0.055, 0.019), R=Rz(-s * 0.16), couleur=K['noir'], maille=0.6))
        o.forme(E(f'joue{s}', None, V(s * 0.04, -0.036, 0.03), V(0.027, 0.024, 0.017), couleur=K['blanc'], maille=0.5))
        o.forme(E(f'blanc_oeil{s}', None, V(s * 0.034, 0.014, 0.046), V(0.0135, 0.0145, 0.006), couleur=K['blanc'], maille=0.4))
        _oeil(o, s * 0.033, 0.013, 0.051, 0.008)
        o.forme(T(f'verre{s}', None, V(s * 0.034, 0.012, 0.054), 0.021, 0.0022, R=Rx(np.pi / 2), couleur=K['or_'], maille=0.5))
    o.forme(C('pont', None, V(-0.013, 0.014, 0.056), V(0.013, 0.014, 0.056), 0.002, couleur=K['or_'], maille=0.3))
    o.forme(E('museau', None, V(0, -0.026, 0.046), V(0.026, 0.021, 0.018), couleur=K['blanc'], maille=0.5))
    o.forme(E('nez', None, V(0, -0.014, 0.064), V(0.012, 0.009, 0.007), couleur=K['nez'], maille=0.4))
    for s in (-1, 1):
        o.forme(C(f'sourire{s}', None, V(0, -0.036, 0.062), V(s * 0.016, -0.034, 0.057), 0.0017, couleur=K['nez'], maille=0.3))
    return o


def portrait_olga():
    """Olga, la deuxième gardienne : une oie blanche au chapeau de paille, collier de laine rouge."""
    o = _cadre('terrier_portrait_olga', "Portrait d'Olga")
    K = o.couleurs(blanc='#F7F3EA', ombre='#DDD5C6', bec='#E39A3C', bec2='#C97C2A', paille='#D9B45E', ruban='#B8432F', laine='#C8573F')
    o.forme(E('buste', None, V(0, -0.125, 0.012), V(0.088, 0.058, 0.022), couleur=K['ombre'], maille=0.6))
    o.forme(C('cou', None, V(0, -0.11, 0.02), V(0, 0.0, 0.024), 0.034, 0.027, couleur=K['blanc'], maille=0.6))
    o.forme(T('collier', None, V(0, -0.07, 0.024), 0.03, 0.008, couleur=K['laine'], maille=0.6))
    o.forme(E('tete', None, V(0, 0.028, 0.03), V(0.047, 0.044, 0.026), couleur=K['blanc'], maille=0.7))
    o.forme(E('bord', None, V(0, 0.062, 0.028), V(0.085, 0.01, 0.03), R=Rx(0.25), couleur=K['paille'], maille=0.6))
    o.forme(E('calotte', None, V(0, 0.076, 0.022), V(0.042, 0.032, 0.022), couleur=K['paille'], maille=0.6))
    o.forme(E('ruban', None, V(0, 0.068, 0.026), V(0.044, 0.008, 0.024), couleur=K['ruban'], maille=0.5))
    for s in (-1, 1):
        _oeil(o, s * 0.021, 0.034, 0.055, 0.0085)
    o.forme(E('bec', None, V(0, 0.012, 0.062), V(0.02, 0.012, 0.022), couleur=K['bec'], maille=0.5))
    o.forme(E('bec_bas', None, V(0, 0.003, 0.058), V(0.015, 0.006, 0.017), couleur=K['bec2'], maille=0.4))
    return o


def poele():
    """Un petit poêle rond en fonte, sa bouilloire, son tuyau qui part dans la terre. Le feu est éclairé par la page."""
    o = _objet('terrier_poele', 'Le petit poêle', 256)
    K = o.couleurs(fonte='#454A50', clair='#5E646B', feu='#FFB347', cuivre='#B8683C', cuivre2='#D08A56', bois='#6A4F37')
    for k in range(3):
        a = 0.5 + k * 2 * np.pi / 3
        o.forme(C(f'pied{k}', None, V(0.15 * np.cos(a), 0.0, 0.15 * np.sin(a)), V(0.1 * np.cos(a), 0.09, 0.1 * np.sin(a)), 0.014, 0.018, couleur=K['fonte'], maille=0.4))
    o.forme(Cy('ventre', None, V(0, 0.07, 0), V(0, 0.36, 0), 0.155, 0.135, couleur=K['fonte'], cotes=16, doux=True, proxy='meuble', partie='meuble'))
    for y, r in ((0.075, 0.16), (0.36, 0.145)):
        o.forme(T(f'cercle{y}', None, V(0, y, 0), r, 0.011, couleur=K['clair'], maille=0.5))
    o.forme(Cy('plaque', None, V(0, 0.36, 0), V(0, 0.375, 0), 0.155, couleur=K['clair'], cotes=16))
    # la petite porte : quatre barreaux devant le feu
    o.forme(Bo('cadre', None, V(0, 0.21, 0.146), V(0.076, 0.062, 0.01), couleur=K['clair']))
    o.forme(Bo('feu', None, V(0, 0.21, 0.154), V(0.06, 0.046, 0.004), couleur=K['feu']))
    for k in range(4):
        x = -0.036 + k * 0.024
        o.forme(Bo(f'barreau{k}', None, V(x, 0.21, 0.16), V(0.004, 0.048, 0.003), couleur=K['fonte']))
    o.forme(C('tuyau', None, V(-0.05, 0.36, -0.06), V(-0.05, 1.1, -0.06), 0.035, couleur=K['fonte'], maille=0.6))
    o.forme(C('coude', None, V(-0.05, 1.1, -0.06), V(-0.05, 1.3, -0.4), 0.035, couleur=K['fonte'], maille=0.6))
    # la bouilloire
    o.forme(E('bouilloire', None, V(0.05, 0.425, 0.03), V(0.062, 0.05, 0.062), couleur=K['cuivre'], maille=0.6))
    o.forme(C('bec', None, V(0.1, 0.42, 0.045), V(0.14, 0.465, 0.055), 0.013, 0.007, couleur=K['cuivre2'], maille=0.4))
    o.forme(E('bouton', None, V(0.05, 0.48, 0.03), V(0.01, 0.01, 0.01), couleur=K['bois'], maille=0.4))
    o.forme(T('anse', None, V(0.05, 0.465, 0.03), 0.045, 0.005, R=Rx(np.pi / 2), couleur=K['cuivre2'], maille=0.5))
    o.zone('poele', (0, 0.25, 0), (0.18, 0.28, 0.18))
    return o


def tapis():
    """Un tapis rond de laine tressée, posé au milieu de la pièce."""
    o = _objet('terrier_tapis', 'Le tapis rond', 512)
    K = o.couleurs(rouge='#A4513C', creme='#E2D2AC', vert='#6F7F50', ocre='#C0924A')
    bandes = np.array([K[c] for c in ('ocre', 'rouge', 'creme', 'vert', 'creme', 'rouge', 'ocre', 'rouge')])

    def tresse(P):
        d, a = np.hypot(P[:, 0], P[:, 2]), np.arctan2(P[:, 2], P[:, 0])
        col = bandes[np.minimum((d / 0.115).astype(int), 7)]
        brin = np.sin(d * 220) * 0.04 + np.sin(a * np.maximum(6, np.round(d * 60)) + d * 80) * 0.03
        return np.clip(col * (1 + brin)[:, None], 0, 1)
    o.forme(Cy('tapis', None, V(0, 0, 0), V(0, 0.012, 0), 0.9, 0.89, paint=tresse, cotes=40))
    return o


def panier():
    """Un panier de mûres fraîches."""
    o = _objet('terrier_panier', 'Le panier de mûres', 256, True)
    K = o.couleurs(osier='#B28E64', osier2='#8A6A46', mure=MURE, clair='#5C3A78', feuille='#5C864C')

    def tresse(P):
        q = np.sin(P[:, 1] * 190) * np.sin(np.arctan2(P[:, 2], P[:, 0]) * 14)
        return np.where(q[:, None] > 0, K['osier'], K['osier2'])
    o.forme(Cy('panier', None, V(0, 0, 0), V(0, 0.12, 0), 0.1, 0.135, paint=tresse, cotes=20, proxy='meuble'))
    o.forme(T('bord', None, V(0, 0.12, 0), 0.134, 0.01, couleur=K['osier2'], maille=0.6))
    o.forme(T('anse', None, V(0, 0.12, 0), 0.13, 0.008, R=Rx(np.pi / 2), couleur=K['osier'], maille=0.6))
    g = np.random.default_rng(7)
    for k in range(26):
        a, d = k * 2.4, 0.115 * np.sqrt((k + 0.5) / 26)
        c = V(d * np.cos(a), 0.128 + 0.03 * (1 - d / 0.115) + g.uniform(-0.004, 0.004), d * np.sin(a))
        o.forme(E(f'mure{k}', None, c, V(0.02, 0.022, 0.02), couleur=K['mure' if k % 3 else 'clair'], maille=0.35))
    for k, a in enumerate((0.4, 2.5, 4.4)):
        o.forme(E(f'feuille{k}', None, V(0.12 * np.cos(a), 0.137, 0.12 * np.sin(a)), V(0.036, 0.004, 0.02), R=Ry(-a), couleur=K['feuille'], maille=0.4))
    return o


def etai():
    """Un étai du tunnel : deux poteaux, une poutre, deux jambes de force. Il se pose en travers (x), origine au sol, au milieu."""
    o = _objet('terrier_etai', 'Un étai du tunnel', 256)
    for s in (-1, 1):
        o.forme(Cy(f'poteau{s}', None, V(s * 0.72, -0.05, 0), V(s * 0.64, 1.36, 0), 0.062, 0.052, paint=bois(), cotes=8, proxy='meuble', partie='meuble'))
        o.forme(C(f'force{s}', None, V(s * 0.66, 1.02, 0), V(s * 0.36, 1.36, 0), 0.03, paint=bois((-s, 1.2, 0)), maille=0.4))
        o.forme(E(f'cale{s}', None, V(s * 0.72, 0.02, 0.03), V(0.12, 0.06, 0.1), couleur=ton('pierre', 1.3), maille=0.3))
    o.forme(Cy('poutre', None, V(-0.82, 1.41, 0), V(0.82, 1.4, 0), 0.066, 0.058, paint=bois((1, 0, 0)), cotes=8))
    for s in (-1, 1):
        o.forme(T(f'corde{s}', None, V(s * 0.64, 1.4, 0), 0.07, 0.008, R=Rz(np.pi / 2), couleur='#C9B386', maille=0.4))
    return o


TX, TZ = 0.275, 0.21           # demi-côtés du trou : celui de la poste (qg_trou, lot ED1)
TERRE = np.array([[0x4A, 0x31, 0x22], [0x7A, 0x54, 0x38], [0x94, 0x69, 0x4A]]) / 255          # la terre du trou de la poste


def _terre(P):
    b = nappe('terre', 0, 3, 0.18)(P)[:, :1]                   # une nappe douce, dans les teintes du trou de la poste
    k = np.clip((b - 0.43) / 0.34, 0, 1)
    return TERRE[0] * 0.25 + TERRE[1] * 0.75 + (TERRE[2] - TERRE[1]) * k


def trappe():
    """Le dessous du plancher de la poste, vu du tunnel : solives, planches, le trou et ses quatre joues. Origine au milieu
    du trou, sous les planches. La planche qui bouge est à part (terrier_trappe_planche, accroche « gonds », du côté du
    tunnel, comme à la poste : contre le mur)."""
    o = _objet('terrier_trappe', 'Le dessous du plancher de la poste', 512)
    D = 0.62
    pl = planche((1, 0, 0))
    for s in (-1, 1):
        o.forme(Bo(f'plancher_x{s}', None, V(s * (D + TX) / 2, 0.02, 0), V((D - TX) / 2, 0.018, D), paint=pl))
        o.forme(Bo(f'plancher_z{s}', None, V(0, 0.02, s * (D + TZ) / 2), V(TX, 0.018, (D - TZ) / 2), paint=pl))
        o.forme(Bo(f'solive{s}', None, V(s * (TX + 0.05), -0.035, 0), V(0.045, 0.055, D + 0.02), paint=bois((0, 0, 1))))
        o.forme(Bo(f'solive_loin{s}', None, V(s * (D - 0.05), -0.035, 0), V(0.045, 0.055, D + 0.02), paint=bois((0, 0, 1))))
        o.forme(Bo(f'traverse{s}', None, V(0, -0.03, s * (TZ + 0.045)), V(TX, 0.045, 0.04), paint=bois((1, 0, 0))))
        # les joues du trou : au-dessus, le jour de la poste (la page)
        o.forme(Bo(f'joue_x{s}', None, V(s * (TX + 0.012), 0.26, 0), V(0.012, 0.23, TZ), paint=pl))
        o.forme(Bo(f'joue_z{s}', None, V(0, 0.26, s * (TZ + 0.012)), V(TX, 0.23, 0.012), paint=pl))
    o.accroche('gonds', (0, 0.012, -TZ + 0.01), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('trappe', (0, 0, 0), (TX + 0.08, 0.1, TZ + 0.08))
    return o


def trappe_planche():
    """La planche de la poste vue de dessous, avec sa boucle de corde tachée de violet. Fermée, elle est à plat ; elle
    tourne autour de x (origine sur les gonds, elle va vers +z)."""
    o = _objet('terrier_trappe_planche', 'La planche, vue de dessous', 128)
    L, l = 2 * TZ - 0.02, TX - 0.01
    for k in range(3):
        w = 2 * l / 3
        o.forme(Bo(f'planche{k}', None, V((k - 1) * w, 0.012, L / 2), V(w / 2 - 0.003, 0.012, L / 2), paint=planche((0, 0, 1)), proxy='meuble' if k == 1 else None))
    for z in (0.07, L - 0.07):
        o.forme(Bo(f'barre{z:.2f}', None, V(0, -0.012, z), V(l - 0.03, 0.012, 0.025), paint=bois((1, 0, 0))))
    for k in range(10):
        a, b = np.pi * k / 10, np.pi * (k + 1) / 10
        o.forme(C(f'boucle{k}', None, V(0.06 * np.cos(a), -0.02 - 0.1 * np.sin(a), L - 0.07), V(0.06 * np.cos(b), -0.02 - 0.1 * np.sin(b), L - 0.07), 0.009,
                  couleur=VIOLET if 3 <= k <= 6 else '#C9B386', maille=0.3))
    return o


def marches():
    """Trois marches de terre tenues par des rondins : elles montent vers +z, jusqu'au trou de la poste. Origine au sol, devant la première."""
    o = _objet('terrier_marches', 'Les trois marches de terre', 256)
    for k in range(3):
        h = 0.17 * (k + 1)
        o.forme(Bo(f'marche{k}', None, V(0, h / 2 - 0.02, 0.13 + k * 0.22 + 0.2), V(0.44 - 0.03 * k, h / 2 + 0.02, 0.33 - 0.05 * k), paint=_terre, proxy='meuble', partie='meuble'))
        z = k * 0.22 - 0.0 + 0.05 * k
        o.forme(Cy(f'rondin{k}', None, V(-0.47 + 0.03 * k, h - 0.025, z), V(0.47 - 0.03 * k, h - 0.02, z), 0.036, 0.032, paint=bois((1, 0, 0)), cotes=8))
        for s in (-1, 1):
            o.forme(C(f'piquet{k}{s}', None, V(s * (0.36 - 0.03 * k), h - 0.17, z - 0.045), V(s * (0.36 - 0.03 * k), h + 0.03, z - 0.04), 0.017, paint=bois(), maille=0.3))
    o.place('pied', (0.0, -0.35), 0.0)
    o.zone('marches', (0, 0.3, 0.3), (0.48, 0.32, 0.4))
    return o
