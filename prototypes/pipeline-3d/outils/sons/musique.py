"""La musique de l'aventure, écrite ici note à note (aucune mélodie empruntée) : une barcarolle à 6/8, en ré majeur.
  traversee : harpe et flûte, très clairsemée (l'ouverture en mer, sous les premières répliques) ;
  arrivee   : le même thème qui s'ouvre, avec les cordes et le glockenspiel (l'île grossit, le port).
Écrit un fichier MIDI, joué par fluidsynth avec la banque FluidR3 GM (Frank Wen, licence MIT), puis rangé en mp3.
Usage : python3 outils/sons/musique.py <dossier de sortie>   (paquets : fluidsynth, fluid-soundfont-gm, ffmpeg)
"""
import struct
import subprocess
import sys
from pathlib import Path

BANQUE = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
NOTES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def n(s):
    """« F#5 » → numéro MIDI."""
    return NOTES[s[0]] + ('#' in s) + 12 * (int(s[-1]) + 1)


# Une mesure = 6 croches. Accords : basse, puis les notes de l'arpège de harpe.
ACCORDS = {
    'D': ('D2', ['D3', 'A3', 'D4', 'F#4', 'D4', 'A3']), 'A/C#': ('C#2', ['C#3', 'A3', 'C#4', 'E4', 'C#4', 'A3']),
    'Bm': ('B1', ['B2', 'F#3', 'B3', 'D4', 'B3', 'F#3']), 'G': ('G1', ['G2', 'D3', 'G3', 'B3', 'G3', 'D3']),
    'D/F#': ('F#1', ['F#2', 'D3', 'A3', 'D4', 'A3', 'D3']), 'Em': ('E2', ['E3', 'B3', 'E4', 'G4', 'E4', 'B3']),
    'A': ('A1', ['A2', 'E3', 'A3', 'C#4', 'A3', 'E3']),
}
NAPPE = {
    'D': ['A3', 'D4', 'F#4'], 'A/C#': ['A3', 'C#4', 'E4'], 'Bm': ['B3', 'D4', 'F#4'], 'G': ['B3', 'D4', 'G4'],
    'D/F#': ['A3', 'D4', 'F#4'], 'Em': ['B3', 'E4', 'G4'], 'A': ['A3', 'C#4', 'E4'],
}
THEME = [
    ('D', [('A4', 2), ('D5', 1), ('F#5', 3)]), ('A/C#', [('E5', 2), ('F#5', 1), ('E5', 3)]),
    ('Bm', [('D5', 2), ('B4', 1), ('D5', 3)]), ('G', [('B4', 2), ('D5', 1), ('G5', 3)]),
    ('D/F#', [('F#5', 2), ('E5', 1), ('D5', 3)]), ('G', [('B4', 2), ('D5', 1), ('E5', 3)]),
    ('A', [('E5', 2), ('F#5', 1), ('E5', 2), ('C#5', 1)]), ('D', [('D5', 6)]),
]
ENVOL = [
    ('Bm', [('F#5', 2), ('G5', 1), ('A5', 3)]), ('G', [('B5', 2), ('A5', 1), ('G5', 3)]),
    ('Em', [('G5', 2), ('F#5', 1), ('E5', 2), ('F#5', 1)]), ('A', [('E5', 5), ('C#5', 1)]),
]
FIN = [('D', [('D5', 6)]), ('D', [])]
VIDE = [('D', []), ('G', [])]

HARPE, FLUTE, CORDES, GLOCK, BASSE = 0, 1, 2, 3, 4
PROGRAMMES = {HARPE: 46, FLUTE: 73, CORDES: 49, GLOCK: 9, BASSE: 32}
PANO = {HARPE: 44, FLUTE: 70, CORDES: 64, GLOCK: 88, BASSE: 60}


def morceau(mesures, plein, intro):
    ev = []                                        # (instant en croches, canal, note, force, durée)
    for m, (acc, chant) in enumerate(mesures):
        t0 = m * 6
        basse, arp = ACCORDS[acc]
        dernier = m == len(mesures) - 1
        for i, a in enumerate(arp[:1] if dernier else arp):
            ev.append((t0 + i, HARPE, n(a), 58 - 6 * (i % 3 > 0) + (6 if plein else 0), 3))
        if dernier:
            for i, a in enumerate(['A3', 'D4', 'F#4', 'A4', 'D5']):
                ev.append((t0 + 0.25 * (i + 1), HARPE, n(a), 52, 8))
        t = t0
        for i, (note, d) in enumerate(chant):
            ev.append((t, FLUTE, n(note), (78 if plein else 66) + (4 if i == 0 else 0), d * 0.96))
            if plein and i == len(chant) - 1 and m % 2 == 1:
                ev.append((t, GLOCK, n(note) + 12, 40, 3))
            t += d
        if plein and m >= intro:
            for a in NAPPE[acc]:
                ev.append((t0, CORDES, n(a), 50 + min(m, 10), 6.1))
            ev.append((t0, BASSE, n(basse) + 12, 54, 5))
    return ev


def varint(v):
    o = [v & 0x7F]
    while v := v >> 7:
        o.insert(0, 0x80 | (v & 0x7F))
    return bytes(o)


def midi(ev, mesure_s):
    PPQ = 480                                      # une croche = 240 tics
    noire = int(mesure_s / 3 * 1e6)
    msgs = [(0, b'\xff\x51\x03' + noire.to_bytes(3, 'big'))]
    for c, p in PROGRAMMES.items():
        msgs += [(0, bytes([0xC0 | c, p])), (0, bytes([0xB0 | c, 10, PANO[c]])), (0, bytes([0xB0 | c, 91, 70]))]
    for t, c, note, f, d in ev:
        # Un souffle de main humaine : quelques tics de décalage, toujours les mêmes.
        k = (note * 7 + int(t * 13)) % 9 - 4
        a = max(0, int(t * 240) + k)
        msgs += [(a, bytes([0x90 | c, note, min(127, f + k // 2)])), (a + int(d * 240), bytes([0x80 | c, note, 0]))]
    msgs.sort(key=lambda m: (m[0], m[1][0] & 0xF0 == 0x90))
    corps, avant = b'', 0
    for t, m in msgs:
        corps += varint(t - avant) + m
        avant = t
    corps += varint(960) + b'\xff\x2f\x00'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, PPQ) + b'MTrk' + struct.pack('>I', len(corps)) + corps


MORCEAUX = {
    'musique-traversee': (morceau(VIDE + THEME + FIN[1:], False, 0), 2.2),
    'musique-arrivee': (morceau(VIDE[:1] + THEME + ENVOL + FIN, True, 0), 1.9),
}

if __name__ == '__main__':
    vers = Path(sys.argv[1])
    vers.mkdir(parents=True, exist_ok=True)
    for nom, (ev, mesure) in MORCEAUX.items():
        mid, wav = vers / f'{nom}.mid', vers / f'{nom}.wav'
        mid.write_bytes(midi(ev, mesure))
        fin = max(t for t, *_ in ev) * mesure / 6 + 5            # le dernier accord s'éteint, puis plus de blanc
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.7', '-r', '44100', '-F', str(wav), BANQUE, str(mid)], check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-t', f'{fin:.2f}',
                        '-af', f'loudnorm=I=-20:TP=-2:LRA=9,aresample=44100,afade=t=out:st={fin - 2:.2f}:d=2',
                        '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', str(vers / f'{nom}.mp3')], check=True)
        mid.unlink()
        wav.unlink()
