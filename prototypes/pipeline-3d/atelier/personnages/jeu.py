# Les sept mascottes du jeu des exercices et de la maison (public/trois) : celles de l'aventure, visage compris, avec
# leurs trois autres couleurs du vestiaire (VARIANTS de src/components/Dragon.tsx, Robot.tsx…) et les os des gestes
# drôles que lit src/trois/pose.ts : queue2, queue3, oreille2, antenne, aile. Plume a son fichier : plume_jeu.py.
#   python atelier/fabriquer.py personnage pistache_jeu ; puis npx tsx outils/compagnons.ts pistache_jeu
# Chaque couleur sort en une image de plus pour la même peau (p.tenues). Les tons que le dessin n'a pas (light, deep,
# rim, breastDark) suivent ceux de la couleur d'origine.
import importlib

TEINTES = dict(
    pistache=dict(
        bleu=dict(body='#6FA8E8', light='#8FBFF2', dark='#4D86C9', face='#C5DDF7', snout='#DCEBFB', nostril='#3C6AA0', rim='#3C6AA0'),
        rouge=dict(body='#EE6B6B', light='#F68E8B', dark='#C94D4D', face='#F8C4C0', snout='#FBD9D6', nostril='#A83E3E', rim='#A83E3E', spike='#F7C948'),
        violet=dict(body='#A88BE0', light='#BFA6EE', dark='#8466C7', face='#DDD0F7', snout='#EAE2FB', nostril='#6A4FA8', rim='#6A4FA8', spike='#7FD3C4')),
    boulon=dict(
        dore=dict(body='#E3B95A', light='#EFCF83', dark='#B98D2E', deep='#987222', visor='#FFF3D6'),
        rose=dict(body='#F0A3BE', light='#F7BFD2', dark='#C97A96', deep='#AB607C', visor='#FDE7EF', coral='#B79CF0'),
        vert=dict(body='#8CCB9B', light='#AADBB5', dark='#5FA06F', deep='#4A8559', visor='#E3F5E7')),
    gribouille=dict(
        vert=dict(body='#8CCB6E', dark='#679F4F', belly='#DDF2CF', snout='#B6E0A0', frill='#F7C948', edge='#E6B030', dot='#FFF3D6'),
        bleu=dict(body='#7FB2E8', dark='#5A8FC9', belly='#D5E6FA', snout='#B2D1F3'),
        rose=dict(body='#F2A0B8', dark='#CF7894', belly='#FBE0E8', snout='#F7C4D3', frill='#B79CF0', edge='#9A7FE0', dot='#FFF1CC')),
    roussette=dict(
        blanc=dict(body='#F4F1EC', dark='#D8D2C8', cream='#FFFFFF', paw='#8A8F9E'),
        gris=dict(body='#9AA0B0', dark='#787E90', cream='#EEF0F5', paw='#3D4152'),
        rouge=dict(body='#D9603A', dark='#B04A2A', paw='#4A2A1E')),
    rubis=dict(
        bleu=dict(body='#6F95C9', light='#8DAEDB', dark='#4F74A6', deep='#3E5F8C'),
        jaune=dict(breast='#F7C948', breastDark='#DDA92B'),
        rose=dict(breast='#F28AB2', breastDark='#D96C97', body='#8E7A8F', light='#A894A9', dark='#6E5B70', deep='#59485B')),
    caramel=dict(
        blanc=dict(body='#F6F4F0', dark='#DDD8CF', deep='#B9B2A6'),
        gris=dict(body='#B9BDC8', dark='#979CAA', deep='#787D8C'),
        chocolat=dict(body='#9A6B4A', dark='#7A5136', deep='#5E3C27')),
    paillette=dict(
        rose=dict(body='#F9D3E3', dark='#EEB6CD', snout='#FBE6EF'),
        bleu=dict(body='#D3E6F9', dark='#B3CEEB', snout='#F9DDE8'),
        violet=dict(body='#DCCFF5', dark='#C3B0EC', hoof='#F28AB2')))


def decrire(nom):
    mascotte = importlib.import_module(f'personnages.{nom}').decrire
    p = mascotte(jeu={})
    for couleur, t in TEINTES[nom].items():
        p.teinter(couleur, mascotte(jeu=t))
    return p
