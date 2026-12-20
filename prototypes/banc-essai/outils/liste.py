# Liste les traversées volume par volume. Usage : python3 outils/liste.py <dossier du relevé> [strict]
import json, sys
r = json.load(open(sys.argv[1] + '/rapport.json'))
cle = 'strict' if len(sys.argv) > 2 else 'traversees'
for x in sorted(r[cle]['liste'], key=lambda x: x['debut']):
    print(f"{x['debut']:6.2f} +{x['duree']:.2f} s  {x['profondeur']*100:4.1f} cm  {x['a']} x {x['b']}  (pire {x['pire']:.2f})")
