"""Les bruits de l'aventure fabriqués ici, sans aucun enregistrement : du souffle filtré, façonné par des enveloppes.
  rafale : le coup de vent du quai ; ailes : Margot bat des ailes ; saut : des pattes sur les planches ;
  accoste : le bateau touche le quai ; vent, grotte, glisse : des fonds qui durent (l'alpage, la galerie, la luge) ;
  sonnaille-1 et -2 : la cloche d'une brebis.
Usage : python3 outils/sons/bruits.py <dossier de sortie> [noms]   (paquets : numpy, ffmpeg)
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
alea = np.random.default_rng(22)


def souffle(duree, grave, aigu, pente=1.0):
    """Du bruit blanc gardé entre deux fréquences (bords doux, un peu plus sourd vers l'aigu)."""
    nb = int(duree * SR)
    f = np.fft.rfftfreq(nb, 1 / SR)
    g = 1 / (1 + (grave / np.maximum(f, 1)) ** 4) / (1 + (f / aigu) ** 4) / np.maximum(f / grave, 1) ** (pente / 2)
    x = np.fft.irfft(np.fft.rfft(alea.standard_normal(nb)) * g, nb)
    return x / np.abs(x).max()


def cloche(t, milieu, avant, apres):
    return np.where(t < milieu, np.exp(-((t - milieu) / avant) ** 2), np.exp(-((t - milieu) / apres) ** 2))


def rafale():
    t = np.arange(int(4.2 * SR)) / SR
    # Le vent monte en intensité ET en hauteur : trois bandes, la plus aiguë seulement au plus fort.
    force = cloche(t, 1.4, 0.65, 1.0) * (1 + 0.25 * np.sin(2 * np.pi * 2.3 * t + 1) * np.sin(2 * np.pi * 0.9 * t))
    son = souffle(4.2, 120, 420) * force + 0.6 * souffle(4.2, 400, 1100) * force ** 1.8 + 0.25 * souffle(4.2, 1500, 4000) * force ** 3
    # Le froissement des lettres qui passent.
    for _ in range(14):
        a = alea.uniform(0.9, 2.4)
        k = int(a * SR)
        d = int(0.07 * SR)
        son[k:k + d] += 0.12 * souffle(0.07, 2500, 7000, 0)[:d] * np.hanning(d)
    return son


def ailes():
    son = np.zeros(int(1.5 * SR))
    for i, (a, v) in enumerate([(0.0, 0.7), (0.21, 1), (0.42, 0.95), (0.64, 0.8), (0.88, 0.55)]):
        d = 0.2
        t = np.arange(int(d * SR)) / SR
        b = souffle(d, 180, 900) * cloche(t, 0.07, 0.03, 0.045) + 0.3 * souffle(d, 1200, 3500) * cloche(t, 0.05, 0.015, 0.03)
        k = int(a * SR)
        son[k:k + len(b)] += v * b
    return son


def saut():
    t = np.arange(int(0.5 * SR)) / SR
    son = np.zeros_like(t)
    for a, v in ((0.0, 1), (0.045, 0.6)):          # deux pattes, l'une juste après l'autre
        u = np.maximum(t - a, 0)
        bois = sum(k * np.sin(2 * np.pi * f * u) * np.exp(-u * am) for f, k, am in ((135, 1, 28), (262, 0.45, 40), (410, 0.22, 55)))
        son += v * bois * (1 - np.exp(-u * 900)) * (t >= a)
    return son + 0.25 * souffle(0.5, 300, 1800) * np.exp(-t * 70)


def accoste():
    """Le bateau touche le quai : deux coups sourds dans la coque, puis le bois qui grince une fois."""
    t = np.arange(int(1.9 * SR)) / SR
    son = np.zeros_like(t)
    for a, v in ((0.02, 1), (0.42, 0.45)):
        u = np.maximum(t - a, 0)
        coup = sum(k * np.sin(2 * np.pi * f * u) * np.exp(-u * am) for f, k, am in ((78, 1, 11), (143, 0.6, 16), (236, 0.3, 24), (390, 0.12, 40)))
        son += v * coup * (1 - np.exp(-u * 500)) * (t >= a)
    # Grincement : le bois accroche et lâche, 45 à 70 fois par seconde ; chaque lâcher fait sonner la planche.
    k = 0.62
    while k < 1.45:
        u = t[: int(0.03 * SR)]
        choc = sum(a * np.sin(2 * np.pi * f * u) * np.exp(-u * 190) for f, a in ((520, 1), (870, 0.6), (1340, 0.3)))
        i = int(k * SR)
        son[i:i + len(u)] += 0.16 * np.sin(np.pi * (k - 0.62) / 0.83) * alea.uniform(0.7, 1) * choc
        k += 1 / (45 + 25 * np.sin(np.pi * (k - 0.62) / 0.83)) * alea.uniform(0.93, 1.07)
    return son


def houle(t, periodes, phase=0):
    """Une force qui va et vient lentement (0 à 1), sans jamais se répéter à l'oreille."""
    return 0.5 + 0.5 * sum(np.sin(2 * np.pi * t / p + phase + i * 1.7) for i, p in enumerate(periodes)) / len(periodes)


def vent():
    """Le vent de la montagne : un souffle grave qui respire, un peu d'herbe par-dessus au plus fort."""
    d = 26
    t = np.arange(d * SR) / SR
    a, b = houle(t, (9.1, 5.3, 3.1)), houle(t, (7.3, 4.1, 2.3), 2)
    return souffle(d, 110, 380) * (0.35 + a) + 0.45 * souffle(d, 350, 900) * (0.1 + b) ** 2 + 0.12 * souffle(d, 1800, 4500) * a ** 3


def grotte():
    """L'air de la galerie : très grave, presque rien ; une résonance douce, comme dans une grande jarre."""
    d = 24
    t = np.arange(d * SR) / SR
    return souffle(d, 60, 190, 2) * (0.6 + 0.4 * houle(t, (8.3, 5.1))) + 0.25 * souffle(d, 205, 225, 0) * houle(t, (6.7, 3.9), 1)


def glisse():
    """Les patins de la luge sur la neige : un froissement régulier, de petits grains de glace."""
    d = 14
    t = np.arange(d * SR) / SR
    son = 0.5 * souffle(d, 250, 900) + 0.6 * souffle(d, 1400, 4200) * (0.6 + 0.4 * houle(t, (1.7, 0.9, 0.53)))
    grains = np.zeros(d * SR)
    grains[alea.integers(0, d * SR, 500)] = alea.uniform(0.3, 1, 500)
    k = np.exp(-np.arange(int(0.012 * SR)) / (0.0025 * SR)) * alea.standard_normal(int(0.012 * SR))
    return son + 0.18 * np.convolve(grains, k)[:d * SR]


def sonnaille(base, coups):
    """Une petite cloche de tôle au cou d'une brebis : des partiels qui ne s'accordent pas, vite éteints."""
    t = np.arange(int(1.9 * SR)) / SR
    son = np.zeros_like(t)
    for a, v in coups:
        u = np.maximum(t - a, 0)
        son += v * (t >= a) * (1 - np.exp(-u * 3000)) * sum(k * np.sin(2 * np.pi * base * r * u) * np.exp(-u * am) for r, k, am in ((1, 1, 9), (1.52, 0.7, 12), (2.31, 0.45, 18), (3.47, 0.25, 30), (4.9, 0.12, 45)))
    return son


# Un bruit : (fabrique, crête) ; un fond qui dure : (fabrique, force en LUFS), sans fondu aux bords (ambiance.ts le recouvre).
BRUITS = {'accoste': (accoste, 0.6), 'rafale': (rafale, 0.6), 'ailes': (ailes, 0.5), 'saut': (saut, 0.6),
          'sonnaille-1': (lambda: sonnaille(690, ((0.02, 0.8), (0.31, 1), (0.52, 0.5), (0.98, 0.7))), 0.4),
          'sonnaille-2': (lambda: sonnaille(860, ((0.02, 1), (0.44, 0.6), (0.61, 0.8))), 0.4)}
FONDS = {'vent': (vent, -26), 'grotte': (grotte, -30), 'glisse': (glisse, -26)}

if __name__ == '__main__':
    vers = Path(sys.argv[1])
    vers.mkdir(parents=True, exist_ok=True)
    voulu = lambda nom: len(sys.argv) < 3 or nom in sys.argv[2:]
    for nom, (f, force) in FONDS.items():
        if not voulu(nom):
            continue
        s = f()
        pcm = (s / np.abs(s).max() * 0.5 * 32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'loudnorm=I={force}:TP=-4:LRA=11,aresample={SR}',
                        '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', str(vers / f'{nom}.mp3')], input=pcm, check=True)
    for nom, (f, crete) in BRUITS.items():
        if not voulu(nom):
            continue
        s = f()
        bord = int(0.01 * SR)
        s[-bord:] *= np.linspace(1, 0, bord)
        pcm = (s / np.abs(s).max() * crete * 32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k',
                        '-map_metadata', '-1', str(vers / f'{nom}.mp3')], input=pcm, check=True)
