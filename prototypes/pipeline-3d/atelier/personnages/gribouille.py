# Gribouille, le petit tricératops (compagnon du vestiaire, src/components/Dino.tsx) : collerette à festons, trois cornes.
from personnages.mascotte import mascotte


def decrire():
    return mascotte('gribouille', 'Gribouille', espece='dino', rythme=0.9, couleurs=dict(
        body='#9C8BE0', dark='#7A68C7', frill='#F6B183', frillEdge='#EE9A68', dot='#FBE29A', snout='#B9ADEE', belly='#D9D0F7', nostril='#6A58B4', iris='#3E9A47', irisClair='#6CC274', pupil='#1C2A16'), teintes=dict(
        vert=dict(body='#8CCB6E', dark='#679F4F', belly='#DDF2CF', snout='#B6E0A0', frill='#F7C948', frillEdge='#E6B030', dot='#FFF3D6', nostril='#4F8040'),
        bleu=dict(body='#7FB2E8', dark='#5A8FC9', belly='#D5E6FA', snout='#B2D1F3', nostril='#4373A8'),
        rose=dict(body='#F2A0B8', dark='#CF7894', belly='#FBE0E8', snout='#F7C4D3', frill='#B79CF0', frillEdge='#9A7FE0', dot='#FFF1CC', nostril='#B05A78')))
