/**
 * Le micro entend-il la voix de Plume ?
 *
 * Sur beaucoup d'appareils (haut-parleur d'ordinateur, tablette), le micro reprend la voix de Plume :
 * la synthèse vocale ne passe pas par l'annulation d'écho du navigateur. Jugée comme une lecture, sa
 * voix validait des petits mots et des prénoms toute seule (bench/plume-voice.ts). Sur d'autres
 * (casque, téléphone qui annule l'écho), le micro ne l'entend pas : il peut rester ouvert pendant
 * qu'elle parle, et l'enfant n'attend pas la fin de la consigne.
 *
 * On ne peut pas le savoir d'avance : on le mesure à chaque parole de Plume, en regardant le niveau
 * du micro au moment où elle commence à parler.
 * - Calme juste avant, puis du son dans les 0,7 s qui suivent son premier mot : le micro l'entend.
 * - Calme juste avant, et un niveau qui ne bouge pas pendant sa première seconde et demie : il ne
 *   l'entend pas.
 * - Du son pendant une grande part d'une parole : dans le doute, il l'entend.
 * Tant que rien n'est mesuré (« inconnu »), on fait comme s'il l'entendait : c'est le choix sûr.
 *
 * Sans navigateur (seulement des nombres) : testé dans echo.test.ts.
 */
export type EchoState = 'unknown' | 'yes' | 'no'

/** Calme exigé avant la parole (ms). */
const PRE_MS = 350
/** Écho : fenêtre après le début de la parole (ms) et nombre de trames au-dessus du seuil de voix. */
const ONSET_MS = 700
const ONSET_LOUD = 3
/** Pas d'écho : durée observée (ms) sans que le niveau monte. */
const CLEAR_MS = 1500
/** … le niveau moyen ne doit pas dépasser celui d'avant de plus que ça. */
const CLEAR_RATIO = 1.6
const CLEAR_ABS = 0.001
/** Part d'une parole (d'au moins CLEAR_MS) passée au-dessus du seuil de voix : au-delà, écho supposé. */
const LOUD_FRAC = 0.4

interface Frame {
  t: number
  rms: number
  loud: boolean
}

export class EchoWatch {
  state: EchoState = 'unknown'
  onChange?: (s: EchoState) => void
  private recent: Frame[] = []
  private utt: { t0: number; pre: number | null; n: number; loud: number; onsetLoud: number; sum: number; clearN: number; clearLoud: number; cleared: boolean } | null = null

  private set(s: EchoState) {
    if (this.state === s) return
    this.state = s
    this.onChange?.(s)
  }

  /** Nouveau micro, autre appareil : tout est à mesurer de nouveau. */
  reset() {
    this.recent = []
    this.utt = null
    this.set('unknown')
  }

  /** Une trame du micro : heure (ms), niveau, et seuil de voix du découpage (segmenter.ts). */
  frame(t: number, rms: number, thr: number) {
    const loud = rms > thr
    this.recent.push({ t, rms, loud })
    while (this.recent.length && this.recent[0].t < t - 2 * PRE_MS) this.recent.shift()
    const u = this.utt
    if (!u) return
    const dt = t - u.t0
    u.n++
    if (loud) u.loud++
    if (dt <= ONSET_MS && loud && ++u.onsetLoud >= ONSET_LOUD && u.pre !== null) this.set('yes')
    if (dt <= CLEAR_MS) {
      u.clearN++
      u.sum += rms
      if (loud) u.clearLoud++
    } else if (!u.cleared) {
      u.cleared = true
      // Calme avant, et rien n'a bougé depuis que Plume parle : le micro ne l'entend pas.
      const mean = u.clearN ? u.sum / u.clearN : Infinity
      if (u.pre !== null && u.clearN >= 12 && u.clearLoud === 0 && mean <= Math.max(u.pre * CLEAR_RATIO, u.pre + CLEAR_ABS)) this.set('no')
    }
  }

  /** Plume commence à parler (le son sort). */
  utterStart(t: number) {
    const before = this.recent.filter((f) => f.t >= t - PRE_MS)
    const quiet = before.length >= 3 && before.every((f) => !f.loud)
    this.utt = { t0: t, pre: quiet ? before.reduce((s, f) => s + f.rms, 0) / before.length : null, n: 0, loud: 0, onsetLoud: 0, sum: 0, clearN: 0, clearLoud: 0, cleared: false }
  }

  /** Plume a fini (ou a été coupée). */
  utterEnd(t: number) {
    const u = this.utt
    this.utt = null
    if (!u || t - u.t0 < CLEAR_MS || u.n < 12) return
    if (u.loud / u.n >= LOUD_FRAC) this.set('yes')
  }
}

/** L'appareil en cours (une seule mesure pour toute la page, gardée d'un exercice à l'autre). */
export const echo = new EchoWatch()
export const echoState = () => echo.state
