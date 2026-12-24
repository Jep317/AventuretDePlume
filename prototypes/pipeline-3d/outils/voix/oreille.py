# Juger une prise à l'oreille : les sons (espeak), pas les lettres (« Lis-les » entendu « l'îlé » est juste), et la mélodie.
import difflib, re, threading
import numpy as np, parselmouth, espeakng_loader
from parselmouth.praat import call
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend
ESPEAK, VERROU = EspeakBackend('fr-fr'), threading.Lock()   # espeak ne supporte pas deux appels à la fois

def phonemes(t):
    with VERROU: p = ''.join(ESPEAK.phonemize([re.sub(r"[^\w' ]+", ' ', t.replace('’', "'").lower())], strip=True))
    p = re.sub(r'\(..?\)|[ˈˌː \-]', '', p)
    for a, b in (('ə', ''), ('ɛ', 'e'), ('ɔ', 'o'), ('ø', 'œ'), ('ɑ', 'a')): p = p.replace(a, b)
    return re.sub(r'(.)\1', r'\1', p)

def ressemblance(ecrit, entendu): return difflib.SequenceMatcher(None, phonemes(ecrit), phonemes(entendu), autojunk=False).ratio()

def melodie(x, sr=16000):
    """L'écart de hauteur, en demi-tons : sous 2 à 2,5, une phrase sonne plate."""
    f = parselmouth.Sound(x.astype(float), sr).to_pitch(pitch_floor=70, pitch_ceiling=700).selected_array['frequency']; f = f[f > 0]
    if len(f) < 5: return 0.0
    st = 12 * np.log2(f / np.median(f)); return float(st[abs(st) < 11].std())

def finition(x, sr, hauteur, ampleur, pause=0.2):
    """Pauses resserrées, voix un peu plus haute, plus chantante (Praat) ; le débit se règle ensuite par `effet` : la recette de Caramel."""
    n = sr // 100; garde, blanc = [], 0
    for i in range(0, len(x), n):
        blanc = blanc + 1 if np.sqrt(np.mean(x[i:i + n] ** 2)) < 0.008 else 0
        if blanc * 0.01 <= pause: garde.append(x[i:i + n])
    s = parselmouth.Sound(np.concatenate(garde).astype(float), sr)
    f = s.to_pitch(0.01, 120, 700).selected_array['frequency']; med = np.median(f[f > 0])
    m = call(s, 'To Manipulation', 0.01, 120, 700); t = call(m, 'Extract pitch tier'); call(t, 'Formula', f'{med}*{hauteur}*(self/{med})^{ampleur}')
    call([m, t], 'Replace pitch tier')
    return np.clip(call(m, 'Get resynthesis (overlap-add)').values[0], -1, 1).astype(np.float32)
