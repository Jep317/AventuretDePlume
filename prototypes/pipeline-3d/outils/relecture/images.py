# Outils d'image de la page de relecture. python3 images.py <entree.json> <sortie.json>
# entree : [[chemin, "vue"|"vignette"], …] ; sortie : {chemin: {hash, vignette?}} : `hash` = empreinte de la vue (16 x 7
# gris) pour ne garder qu'une fois une même vue de caméra ; `vignette` : la même image en petit, webp en base64.
import sys, json, io, base64
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def une(e):
    chemin, genre = e
    im = Image.open(chemin).convert('RGB')
    r = {'hash': list(im.crop((0, im.height // 5, im.width, im.height)).convert('L').resize((16, 7), Image.BILINEAR).tobytes())}
    if genre == 'vignette':
        im.thumbnail((360, 200)); b = io.BytesIO(); im.save(b, 'WEBP', quality=62); r['vignette'] = base64.b64encode(b.getvalue()).decode()
    return chemin, r
if __name__ == '__main__':
    with ThreadPoolExecutor(4) as p: json.dump(dict(p.map(une, json.load(open(sys.argv[1])))), open(sys.argv[2], 'w'))
