# Preuve C, piste 3D : résume les contrôles des variantes (un dossier par combinaison).
# Usage : node outils/variantes-c.cjs <scenes> ; pour chaque scène : outils/releve.cjs puis outils/controle.cjs
#         dans <releves>/<nom> ; puis python3 outils/preuve-c3d.py <scenes> <releves>
import json, os, sys, collections
scenes, releves = sys.argv[1], sys.argv[2]
total = passe = propre = 0
refus = collections.Counter(); ou = collections.Counter(); lignes = []
for f in sorted(os.listdir(scenes)):
    n = f[:-5]; total += 1
    if n.startswith('troisieme'):
        refus["Ce personnage n'existe pas encore sur cette piste."] += 1; continue
    rj = os.path.join(releves, n, 'rapport.json')
    if not os.path.exists(rj):
        log = open(os.path.join(releves, n + '.log')).read() if os.path.exists(os.path.join(releves, n + '.log')) else ''
        m = [l for l in log.splitlines() if l.startswith('REFUS')]
        refus[(m[0][6:] if m else 'pas de relevé').split('refusée. ')[-1]] += 1
        lignes.append(f"REFUS   {n}"); continue
    r = json.load(open(rj))
    ok = r['reussi']; passe += ok; propre += r['propre']
    for x in r['traversees']['liste']:
        ou[' × '.join(p.split('.', 1)[-1] if p[:2] in ('a.', 'b.') else p for p in (x['a'], x['b']))] += 1
    lignes.append(f"{'propre' if r['propre'] else 'passe ' if ok else 'ÉCHEC '}  {n:36} figés {r['traversees']['longues']} en {r['traversees']['endroits']} endroits (pire {r['traversees']['pire']*100:.1f} cm), stricts {r['strict']['traversees']} en {r['strict']['endroits']}, prise {r['prises']['pire']*100:.1f} cm, pied {r['pieds']['glissement']*100:.1f} cm")
if '--detail' in sys.argv: print('\n'.join(lignes))
print(f"\nPreuve C, piste 3D : {total} combinaisons.")
print(f"Passent aux seuils figés : {passe} ({round(100*passe/total)} %). Sans aucun défaut en lecture stricte : {propre} ({round(100*propre/total)} %).")
print(f"Refusées par le planificateur : {sum(refus.values())}.")
for m, c in refus.most_common(): print(f"  {c:3} × {m}")
print("Traversées aux seuils figés, par endroit (nombre de fois sur toutes les combinaisons) :")
for m, c in ou.most_common(15): print(f"  {c:3} × {m}")
