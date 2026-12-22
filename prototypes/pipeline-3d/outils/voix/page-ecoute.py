# Page d'écoute de la distribution : python3 outils/voix/page-ecoute.py apercus/prologue/voix /tmp/lignes-caracteres.json sortie/index.html
import json, sys, html, collections, re
W = lambda t: re.findall(r'\w+', t.lower())
def douteuse(v): return v['sim'] < 0.85 or len(W(v['entendu'])) > len(W(v['texte'])) + 1
VOIX, CAR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
man = json.load(open(f'{VOIX}/index.json'))
car = {c['id']: c for c in json.load(open(CAR))['caracteres']}
SOURCE = {'siwis': 'Piper « siwis » (femme)', 'upmc': 'Piper « upmc »', 'mls': 'Piper « MLS »', 'gilles': 'Piper « gilles » (homme)', 'tom': 'Piper « tom » (homme)'}
import importlib.util, os
spec = importlib.util.spec_from_file_location('r', os.path.join(os.path.dirname(__file__), 'references.py'))
src = open(spec.origin).read(); C = eval(src[src.index('C={') + 2: src.index('}\nonly') + 1])
NOMS = {'plume': 'Plume', 'barnabe': 'Barnabé', 'margot': 'Margot', 'ondine': 'Ondine', 'perle': 'Perle', 'rosalie': 'Rosalie', 'capitaine': 'Capitaine Écaille', 'augustin': 'Augustin', 'firmin': 'Firmin', 'brindille': 'Brindille', 'lola': 'Lola', 'lino': 'Lino', 'noisette': 'Noisette', 'moka': 'Moka', 'mamie-berenice': 'Mamie Bérénice', 'mila': 'Mila', 'milo': 'Milo', 'lucie': 'Lucie', 'lucien': 'Lucien', 'hector': 'Hector'}
par = collections.defaultdict(list)
for k, v in man.items(): par[v['qui']].append(v)
ordre = sorted(par, key=lambda q: -len(par[q]))
e = html.escape
douteux = sum(1 for v in man.values() if douteuse(v))
cartes = []
for q in ordre:
    c = car.get(q, {}); vx = c.get('voix', {}); m, s, l, p = C[q]
    lignes = ''.join(
        f"<li><audio controls preload=none src='voix/{e(v['fichier'])}'></audio><div><p>« {e(v['texte'])} »</p>"
        f"<small>{e((v.get('emotion') or {}).get('nom', 'calme'))}{' ' + str(v['emotion']['force']) if v.get('emotion') else ''}"
        f"{' · ' + e(v['emotion'].get('nuance', '')) if v.get('emotion') and v['emotion'].get('nuance') else ''}"
        f" · exagération {v['exag']}{' · <b>à réécouter</b> (entendu : « ' + e(v['entendu']) + ' »)' if douteuse(v) else ''}</small></div></li>"
        for v in par[q])
    cartes.append(f"<section id='{e(q)}'><h2>{e(NOMS.get(q, q))} <span>{len(par[q])} répliques</span></h2>"
                  f"<p class=fiche>Voulu : {e(vx.get('timbre', '?'))}, débit {e(vx.get('debit', '?'))}, expressivité {vx.get('expressivite', '?')}/3.<br>"
                  f"Timbre de départ : {e(SOURCE[m])}{' n°' + str(s) if m in ('mls', 'upmc') else ''}, hauteur ×{p}.</p><ol>{lignes}</ol></section>")
nav = ''.join(f"<a href='#{e(q)}'>{e(NOMS.get(q, q))}</a>" for q in ordre)
open(OUT, 'w').write(f"""<!DOCTYPE html><html lang=fr><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Plume : la distribution des voix</title>
<meta name="claude:search" content="Page d'écoute des voix des personnages d'un jeu pour enfant : chaque personnage a sa voix de synthèse et ses répliques, avec l'émotion de chacune. On écoute réplique par réplique.">
<style>:root{{color-scheme:light dark;--bg:light-dark(#fff8ec,#14202a);--ink:light-dark(#1d2a36,#f1ece2);--card:light-dark(#fff,#1d2c39);--ac:light-dark(#b4502a,#f0a37c)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}}main{{max-width:980px;margin:auto;padding:20px 16px 60px}}
h1{{font-size:38px;line-height:1.05;margin:8px 0}}h2{{margin:0;font-size:24px}}h2 span{{font-size:14px;font-weight:400;opacity:.65}}
nav{{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0}}nav a{{padding:6px 10px;border-radius:99px;background:var(--card);color:var(--ink);text-decoration:none;font-size:14px}}
section{{background:var(--card);border-radius:14px;padding:16px;margin:14px 0}}.fiche{{margin:6px 0 10px;font-size:14px;opacity:.85}}
ol{{list-style:none;padding:0;margin:0}}li{{display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr);gap:4px 14px;align-items:center;padding:8px 0;border-top:1px solid color-mix(in srgb,var(--ink) 12%,transparent)}}
li p{{margin:0}}small{{opacity:.7}}b{{color:var(--ac)}}audio{{width:100%}}@media(max-width:600px){{li{{grid-template-columns:1fr}}}}</style></head><body><main>
<h1>La distribution des voix</h1><p>{len(man)} répliques, {len(ordre)} personnages, fabriquées cette nuit avec Chatterbox sur un ordinateur sans carte graphique. Chaque réplique a été réécoutée par une transcription automatique ; {douteux} sont marquées <b>à réécouter</b> (la transcription s'éloignait du texte ou entendait des mots en trop ; souvent c'est la transcription qui se trompe, « saule » entendu « sol »). Les mêmes fichiers jouent dans le lien d'essai du jeu.</p>
<nav>{nav}</nav>{''.join(cartes)}</main></body></html>""")
print('page', OUT, len(man), 'répliques', douteux, 'douteuses')
