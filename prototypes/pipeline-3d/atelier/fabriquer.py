# La commande de l'atelier.
#
#   python atelier/fabriquer.py personnage barnabe            -> modele/barnabe/barnabe.{glb,png,json}
#   python atelier/fabriquer.py piece bonnet_nuit barnabe     -> modele/barnabe/bonnet_nuit.{glb,png,json}
#   python atelier/fabriquer.py objet pomme                   -> modele/objets/pomme.{glb,png,json}
#   python atelier/fabriquer.py vestiaire beanie,boots plume -> modele/plume/vestiaire/beanie.{glb,json,rouge.png,…} (les objets du jeu ; « tout »)
#   python atelier/fabriquer.py tout                          -> tout ce qui est décrit
#
# Sort avec le code 1 si le contrôle de fabrication trouve une erreur.
import importlib
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
RACINE = os.path.dirname(ICI)

from fabrique.atelier import fabriquer, log          # noqa: E402
from fabrique.mouvements import bibliotheque         # noqa: E402

PERSONNAGES = ['barnabe', 'plume', 'margot', 'ondine', 'rosalie', 'suzette', 'hector', 'capitaine', 'mila', 'milo', 'lucie', 'lucien', 'augustin', 'leo', 'lola', 'lili', 'lino', 'lulu', 'firmin', 'brindille', 'copeau', 'noisette', 'moka', 'berenice', 'perle', 'gisele', 'chevrette', 'anatole', 'pepin', 'ane', 'cheval', 'chien', 'pistache', 'boulon', 'gribouille', 'roussette', 'rubis', 'caramel', 'paillette', 'plume_jeu', 'pistache_jeu', 'boulon_jeu', 'gribouille_jeu', 'roussette_jeu', 'rubis_jeu', 'caramel_jeu', 'paillette_jeu']


def personnage(nom):
    if nom.endswith('vrai') and not existe('personnages', nom):          # <nom>vrai : le même, avec une vraie bouche (essai, hors PERSONNAGES)
        return importlib.import_module(f'personnages.{nom[:-4]}').decrire(vrai=True)
    if nom.endswith('_jeu') and nom != 'plume_jeu':          # une mascotte du jeu des exercices
        return importlib.import_module('personnages.jeu').decrire(nom[:-4])
    return importlib.import_module(f'personnages.{nom}').decrire()


def faire(genre, nom, pour=None):
    if genre == 'personnage':
        p = personnage(nom)
        return fabriquer(p, os.path.join(RACINE, 'modele', nom), mouvements=bibliotheque(p))
    if genre == 'piece':
        p = personnage(pour)
        a = importlib.import_module(f'pieces.{nom}').decrire(p)
        return fabriquer(a, os.path.join(RACINE, 'modele', pour), base=p)
    if genre == 'objet':
        return fabriquer(importlib.import_module(f'objets.{nom}').decrire(), os.path.join(RACINE, 'modele', 'objets'))
    if genre == 'vestiaire':
        # Un objet du vestiaire du jeu : une forme, une image par couleur (atelier/pieces/vestiaire/_jeu.py).
        from pieces.vestiaire._jeu import TEINTES
        p = personnage(pour)
        m = importlib.import_module(f'pieces.vestiaire.{nom}')
        a = m.decrire(p, TEINTES[m.COULEURS[0]])
        a.info['couleurs'] = m.COULEURS
        for c in m.COULEURS[1:]:
            a.tenues[c] = {q.nom: q.color for q in m.decrire(p, TEINTES[c]).parts()}
        return fabriquer(a, os.path.join(RACINE, 'modele', pour, 'vestiaire'), base=p)
    raise SystemExit(f'genre inconnu : {genre}')


def existe(dossier, nom):
    return os.path.exists(os.path.join(ICI, dossier, nom + '.py'))


if __name__ == '__main__':
    args = sys.argv[1:]
    if not args:
        raise SystemExit(__doc__ or 'usage : fabriquer.py personnage|piece|objet|tout …')
    travaux = []
    if args[0] == 'tout':
        for n in PERSONNAGES:
            if existe('personnages', n) or n.endswith('_jeu'):
                travaux.append(('personnage', n, None))
                for pc in getattr(personnage(n), 'pieces', []):
                    travaux.append(('piece', pc, n))
        for f in sorted(os.listdir(os.path.join(ICI, 'objets'))):
            if f.endswith('.py') and not f.startswith('_'):
                travaux.append(('objet', f[:-3], None))
    elif args[0] == 'vestiaire':
        noms = sorted(f[:-3] for f in os.listdir(os.path.join(ICI, 'pieces', 'vestiaire')) if f.endswith('.py') and not f.startswith('_')) if args[1] == 'tout' else args[1].split(',')
        travaux += [('vestiaire', n, args[2]) for n in noms]
    else:
        travaux.append((args[0], args[1], args[2] if len(args) > 2 else None))
    rate = False
    for g, n, pour in travaux:
        log(f'── {g} {n}' + (f' pour {pour}' if pour else '') + ' ──')
        fiche = faire(g, n, pour)
        rate = rate or bool(fiche['controle']['erreurs'])
    sys.exit(1 if rate else 0)
