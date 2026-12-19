import { scoreWord, verdictText } from './pronunciada'

/**
 * Vérification de Pronunciada sur de vraies voix (pour le parent, dans les réglages).
 * Enregistrements Lingua Libre (Wikimedia Commons, licence libre) de locuteurs adultes :
 * - le mot bien lu doit être accepté ;
 * - un mot voisin (« loupe » pour « loup », « boule » pour « poule »…) joue le rôle d'une
 *   erreur faite exprès : il doit être refusé.
 * Le moteur et les réglages utilisés sont ceux du jeu (seuil, erreurs proches).
 */
export interface CheckCase {
  /** Mot attendu par le jeu. */
  word: string
  /** Mot réellement dit dans l'enregistrement. */
  said: string
  speaker: string
}

const ok = (word: string, ...speakers: string[]): CheckCase[] => speakers.map((speaker) => ({ word, said: word, speaker }))
const err = (word: string, said: string, ...speakers: string[]): CheckCase[] => speakers.map((speaker) => ({ word, said, speaker }))

export const CHECK_CASES: CheckCase[] = [
  // Bonnes lectures
  ...ok('loup', 'Poslovitch', 'WikiLucas00'),
  ...ok('trop', 'WikiLucas00', 'DSwissK'),
  ...ok('bras', 'Aemines2', 'Aemines3'),
  ...ok('gris', 'Aemines1', 'Aemines4'),
  ...ok('près', 'X-Javier', 'Lepticed7'),
  ...ok('chaud', 'GrandCelinien', 'Lepticed7'),
  ...ok('froid', 'GAllegre', 'Poslovitch'),
  ...ok('grand', 'Guilhelma', 'Poslovitch'),
  ...ok('gros', 'WikiLucas00', 'Poslovitch'),
  ...ok('camp', 'WikiLucas00', 'Poslovitch'),
  ...ok('lait', 'GrandCelinien', 'Lepticed7'),
  ...ok('poule', 'DSwissK', 'Aemines3'),
  ...ok('boule', 'Ltrlg', 'Aemines3'),
  ...ok('poire', 'GrandCelinien', 'WikiLucas00'),
  ...ok('boire', 'Lepticed7', 'WikiLucas00'),
  ...ok('poisson', 'X-Javier', 'Lepticed7'),
  ...ok('boisson', 'WikiLucas00', 'Poslovitch'),
  ...ok('touche', 'WikiLucas00', 'Sartus85'),
  ...ok('douche', 'Benoît Prieur', 'Lepticed7'),
  ...ok('cadeau', 'Poslovitch', 'WikiLucas00'),
  ...ok('gâteau', 'GrandCelinien', 'Aemines1'),
  ...ok('mouche', 'LoquaxFR', 'WikiLucas00'),
  ...ok('mousse', 'WikiLucas00', 'DSwissK'),
  ...ok('joue', 'Lepticed7', 'Pamputt'),
  ...ok('chou', 'X-Javier', 'Sartus85'),
  ...ok('vivre', 'GrandCelinien', 'Lepticed7'),
  ...ok('livre', 'GrandCelinien', 'Lepticed7'),
  ...ok('fruit', 'Fhala.K', 'Aemines1'),
  ...ok('trou', 'Poslovitch', 'WikiLucas00'),
  ...ok('trois', 'Aemines2', 'Aemines6'),
  ...ok('seize', 'Aemines3', 'Lepticed7'),
  ...ok('chambre', 'Justforoc', 'Aemines2'),
  ...ok('gronder', 'Guilhelma', 'X-Javier'),
  ...ok('chanter', 'GrandCelinien', 'Lepticed7'),
  ...ok('tomber', 'Lepticed7', 'Poslovitch'),
  ...ok('aider', 'Ltrlg', 'Guilhelma'),
  ...ok('frapper', 'Guilhelma', 'X-Javier'),
  ...ok('trouver', 'GrandCelinien', 'Poslovitch'),
  ...ok('gratter', 'Guilhelma', 'X-Javier'),
  ...ok('premier', 'Lepticed7', 'Poslovitch'),
  ...ok('fermier', 'LoquaxFR', 'Poslovitch'),
  ...ok('léger', 'LoquaxFR', 'WikiLucas00'),
  ...ok('boulanger', 'WikiLucas00', 'LoquaxFR'),
  ...ok('étranger', 'Lepticed7', 'Sartus85'),
  // Lettre muette prononcée
  ...err('loup', 'loupe', 'Guilhelma', 'Jules78120'),
  ...err('trop', 'trope', 'Lepticed7', 'Jérémy-Günther-Heinz Jähnick'),
  ...err('bras', 'brasse', 'VictorDtmtc', 'WikiLucas00'),
  ...err('gris', 'grise', 'Poslovitch', 'DenisdeShawi'),
  ...err('près', 'presse', 'Poslovitch'),
  ...err('chaud', 'chaude', 'Pamputt', 'Poslovitch'),
  ...err('froid', 'froide', 'Roptat', 'Sartus85'),
  ...err('grand', 'grande', 'Sartus85'),
  ...err('gros', 'grosse', 'Poslovitch', 'LoquaxFR'),
  ...err('camp', 'campe', 'DenisdeShawi'),
  ...err('lait', 'laide', 'LoquaxFR'),
  // « -er » lu « ère » (comme « grondère » pour « gronder »)
  ...err('premier', 'première', 'WikiLucas00', 'Poslovitch'),
  ...err('fermier', 'fermière', 'Pamputt', 'Jérémy-Günther-Heinz Jähnick'),
  ...err('léger', 'légère', 'Lepticed7'),
  ...err('boulanger', 'boulangère', 'Lepticed7', 'LoquaxFR'),
  ...err('étranger', 'étrangère', '0x010C', 'Jérémy-Günther-Heinz Jähnick'),
  // Consonne confondue (b/p, t/d, v/f, ch/s…) et mots voisins
  ...err('poule', 'boule', 'Jules78120', 'Ltrlg'),
  ...err('boule', 'poule', 'DSwissK', 'Aemines3'),
  ...err('poire', 'boire', 'Lepticed7', 'WikiLucas00'),
  ...err('boire', 'poire', 'GrandCelinien', 'WikiLucas00'),
  ...err('poisson', 'boisson', 'WikiLucas00', 'Poslovitch'),
  ...err('boisson', 'poisson', 'X-Javier', 'Lepticed7'),
  ...err('touche', 'douche', 'Benoît Prieur', 'Lepticed7'),
  ...err('douche', 'touche', 'WikiLucas00', 'Sartus85'),
  ...err('cadeau', 'gâteau', 'GrandCelinien', 'Aemines1'),
  ...err('gâteau', 'cadeau', 'Poslovitch', 'WikiLucas00'),
  ...err('mouche', 'mousse', 'WikiLucas00', 'DSwissK'),
  ...err('mousse', 'mouche', 'LoquaxFR', 'WikiLucas00'),
  ...err('joue', 'chou', 'X-Javier', 'Sartus85'),
  ...err('chou', 'joue', 'Lepticed7', 'Pamputt'),
  ...err('vivre', 'livre', 'GrandCelinien', 'Lepticed7'),
  ...err('livre', 'vivre', 'GrandCelinien', 'Lepticed7'),
  ...err('fruit', 'frite', 'Lepticed7', 'Poslovitch'),
  ...err('trou', 'trois', 'Aemines2', 'Aemines6'),
  ...err('trois', 'trou', 'Poslovitch', 'WikiLucas00'),
  ...err('seize', 'treize', 'Aemines1', 'WikiLucas00'),
]

export interface CheckResult extends CheckCase {
  expected: 'accepté' | 'refusé'
  got: 'accepté' | 'refusé' | 'erreur'
  good: boolean
  detail: string
  ms: number
}

const fileOf = (c: CheckCase) => `File:LL-Q150 (fra)-${c.speaker}-${c.said}.wav`

/** Adresses des enregistrements (API de Wikimedia Commons, par paquets de 40). */
async function urls(cases: CheckCase[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  const titles = [...new Set(cases.map(fileOf))]
  for (let i = 0; i < titles.length; i += 40) {
    const q = new URLSearchParams({
      action: 'query',
      titles: titles.slice(i, i + 40).join('|'),
      prop: 'imageinfo',
      iiprop: 'url',
      format: 'json',
      origin: '*',
    })
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${q}`).then((x) => x.json())
    const norm = new Map<string, string>((r.query?.normalized ?? []).map((n: { from: string; to: string }) => [n.to, n.from]))
    for (const p of Object.values(r.query?.pages ?? {}) as { title: string; imageinfo?: { url: string }[] }[])
      if (p.imageinfo?.[0]) out.set(norm.get(p.title) ?? p.title, p.imageinfo[0].url)
  }
  return out
}

async function load16k(url: string): Promise<Float32Array> {
  const data = await fetch(url).then((r) => r.arrayBuffer())
  const ac = new AudioContext()
  try {
    const buf = await ac.decodeAudioData(data)
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000)
    const src = off.createBufferSource()
    src.buffer = buf
    src.connect(off.destination)
    src.start()
    return (await off.startRendering()).getChannelData(0).slice()
  } finally {
    void ac.close()
  }
}

/** Lance la vérification ; `onResult` est appelé après chaque enregistrement. */
export async function runCheck(onResult: (r: CheckResult) => void, cases = CHECK_CASES, stop = () => false) {
  const where = await urls(cases)
  for (const c of cases) {
    if (stop()) return
    const expected = c.said === c.word ? 'accepté' : 'refusé'
    const url = where.get(fileOf(c))
    const t0 = performance.now()
    try {
      if (!url) throw new Error('enregistrement introuvable')
      const v = await scoreWord(await load16k(url), c.word)
      if (!v) throw new Error('mot sans prononciation attendue')
      const got = v.ok ? 'accepté' : 'refusé'
      onResult({ ...c, expected, got, good: got === expected, detail: verdictText(v, c.word), ms: Math.round(performance.now() - t0) })
    } catch (e) {
      onResult({ ...c, expected, got: 'erreur', good: false, detail: e instanceof Error ? e.message : String(e), ms: 0 })
    }
  }
}
