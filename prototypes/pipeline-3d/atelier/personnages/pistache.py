# Pistache, le petit dragon (compagnon du vestiaire, src/components/Dragon.tsx) : ailes de cuir, cornes, crête, queue en cœur.
from personnages.mascotte import mascotte


def decrire():
    return mascotte('pistache', 'Pistache', espece='dragon', couleurs={}, rythme=1.05, teintes=dict(
        bleu=dict(body='#6FA8E8', dark='#4D86C9', face='#C5DDF7', snout='#DCEBFB', nostril='#3C6AA0'),
        rouge=dict(body='#EE6B6B', dark='#C94D4D', face='#F8C4C0', snout='#FBD9D6', nostril='#A83E3E', spike='#F7C948'),
        violet=dict(body='#A88BE0', dark='#8466C7', face='#DDD0F7', snout='#EAE2FB', nostril='#6A4FA8', spike='#7FD3C4')))
