# Les films des collisions (src/sonde-film.ts) : les images d'un dossier deviennent deux images animées qui tournent en
# boucle, <nom>-v.webp (la vue de l'enfant, à vitesse réelle) et <nom>-d.webp (le détail, au ralenti). Le contact
# (images « c », avec le cercle rouge) s'arrête un instant.
# python3 films.py <dossier films>… : chaque <dossier>/<nom>/ est remplacé par ses deux films.
import sys, glob, os, shutil
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

def film(dossier):
    try:
        for genre, ralenti in (('v', 1), ('d', 2.5)):
            f = sorted(glob.glob(f'{dossier}/{genre}*.webp'))
            if not f: return
            nom = [os.path.basename(x)[:-5].split('@') for x in f]          # 07c@50 : la septième, au contact, 50 ms après
            t = [int(x[1]) for x in nom] + [int(nom[-1][1]) + 400]
            contact = [i for i, x in enumerate(nom) if x[0].endswith('c')]
            durees = [max(20, round((b - a) * ralenti)) for a, b in zip(t, t[1:])]
            if contact: durees[contact[len(contact) // 2]] = 900
            images = [Image.open(x).convert('RGB') for x in f]
            images[0].save(f'{dossier}-{genre}.webp', save_all=True, append_images=images[1:], duration=durees, loop=0, quality=55, method=3, minimize_size=False)
        shutil.rmtree(dossier)
    except Exception as e:
        print('film perdu', dossier, e)

if __name__ == '__main__':
    with ThreadPoolExecutor(3) as p:
        list(p.map(film, [d for la in sys.argv[1:] for d in sorted(glob.glob(la + '/*')) if os.path.isdir(d)]))
