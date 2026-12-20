/**
 * Découpe le son du micro en morceaux : un morceau = de la voix entre deux silences.
 * Sans navigateur (seulement des nombres) : le banc d'essai (bench/) fait passer les mêmes
 * enregistrements et les mêmes bruits par ce découpage que le jeu.
 */
export interface SegmenterOptions {
  /** Silence (s) qui termine un morceau : court pour un mot, plus long pour une phrase. */
  endSilence?: number
  /** Durée maximale d'un morceau (s). */
  maxSec?: number
  /** Intervalle minimal entre deux morceaux provisoires (s) ; 0 = aucun. */
  partialEvery?: number
  /** Réglages du découpage, pour les essais du banc (par défaut : VOICE_FLOOR, MIN_VOICED). */
  floor?: number
  minVoiced?: number
}

export interface SegmentInfo {
  /** Durée (s) passée au-dessus du seuil de voix. */
  voiced: number
  /** Niveau le plus fort du morceau, et bruit de fond au début. */
  peak: number
  noise: number
}

/** Niveau minimal d'une voix, et rapport au bruit de fond. */
export const VOICE_FLOOR = 0.008
export const VOICE_RATIO = 3
/**
 * Un morceau dont la voix dure moins que ça (s) est ignoré. Avec 0,15 s, les mots courts dits
 * normalement étaient perdus (« cri », « près », « trop » : 4 à 45 % des mots de vraies voix selon
 * le niveau, bench/vad.ts) ; avec 0,08 s, aucun. Les clics qui passent sont écartés ensuite
 * (son tenu trop court, voicing.ts).
 */
export const MIN_VOICED = 0.08
/** Trames gardées avant le début de la voix (début du mot non coupé). */
const PRE_FRAMES = 4

export interface SegmenterEvents {
  segment: (frames: Float32Array[], info: SegmentInfo) => void
  partial?: (frames: Float32Array[]) => void
  start?: () => void
  /** Diagnostic du micro (jeu seulement) : niveau de chaque trame, seuil, morceau trop court. */
  frame?: (rms: number, thr: number) => void
  short?: () => void
}

export class Segmenter {
  private noise = 0.01
  private speaking = false
  private frames: Float32Array[] = []
  private pre: Float32Array[] = []
  private quiet = 0
  private voiced = 0
  private peak = 0
  private lastPartial = 0
  private readonly end: number
  private readonly max: number
  private readonly every: number
  private readonly floor: number
  private readonly minVoiced: number
  private readonly rate: number
  private readonly on: SegmenterEvents

  constructor(rate: number, opts: SegmenterOptions, on: SegmenterEvents) {
    this.rate = rate
    this.on = on
    this.end = opts.endSilence ?? 0.6
    this.max = opts.maxSec ?? 4
    this.every = opts.partialEvery ?? 0
    this.floor = opts.floor ?? VOICE_FLOOR
    this.minVoiced = opts.minVoiced ?? MIN_VOICED
  }

  /** Plume parle, ou le micro est coupé : ce qui est en cours est jeté. */
  reset() {
    this.speaking = false
    this.frames = []
    this.pre.length = 0
  }

  /** Niveau à dépasser pour une voix, à cet instant. */
  threshold() {
    return Math.max(this.floor, this.noise * VOICE_RATIO)
  }

  /** Une trame de son (mono, à la fréquence du micro). */
  push(x: Float32Array) {
    const frameSec = x.length / this.rate
    let sum = 0
    for (let i = 0; i < x.length; i++) sum += x[i] * x[i]
    const rms = Math.sqrt(sum / x.length)
    const thr = this.threshold()
    this.on.frame?.(rms, thr)
    if (!this.speaking) {
      this.noise = this.noise * 0.95 + Math.min(rms, 0.05) * 0.05
      this.pre.push(x)
      if (this.pre.length > PRE_FRAMES) this.pre.shift()
      if (rms > thr) {
        this.speaking = true
        this.frames = [...this.pre]
        this.quiet = 0
        this.voiced = 1
        this.peak = rms
        this.lastPartial = this.frames.length
        this.on.start?.()
      }
      return
    }
    this.frames.push(x)
    if (rms > thr) {
      this.voiced++
      this.quiet = 0
      if (rms > this.peak) this.peak = rms
    } else this.quiet++
    const long = this.frames.length * frameSec > this.max
    if (this.on.partial && this.every > 0 && this.quiet === 0 && (this.frames.length - this.lastPartial) * frameSec >= this.every) {
      this.lastPartial = this.frames.length
      this.on.partial(this.frames.slice())
    }
    if (this.quiet * frameSec > this.end || long) {
      const segment = this.frames
      const info = { voiced: this.voiced * frameSec, peak: this.peak, noise: this.noise }
      this.speaking = false
      this.frames = []
      this.pre.length = 0
      if (info.voiced >= this.minVoiced) this.on.segment(segment, info)
      else this.on.short?.()
    }
  }
}

/** Les morceaux d'un enregistrement entier (banc d'essai) : trames de même durée que dans le navigateur. */
export function segmentsOf(samples: Float32Array, rate: number, opts: SegmenterOptions = {}): { samples: Float32Array; info: SegmentInfo; start: number }[] {
  const out: { samples: Float32Array; info: SegmentInfo; start: number }[] = []
  const frame = Math.round((2048 / 48000) * rate)
  let at = 0
  const join = (fs: Float32Array[]) => {
    const x = new Float32Array(fs.reduce((n, f) => n + f.length, 0))
    let o = 0
    for (const f of fs) {
      x.set(f, o)
      o += f.length
    }
    return x
  }
  const seg = new Segmenter(rate, opts, {
    segment: (fs, info) => out.push({ samples: join(fs), info, start: at / rate - fs.reduce((n, f) => n + f.length, 0) / rate }),
  })
  // Une demi-seconde de silence au bout : le dernier morceau se termine comme au micro.
  const tail = Math.ceil(((opts.endSilence ?? 0.6) + 0.2) * rate)
  const all = new Float32Array(samples.length + tail)
  all.set(samples)
  for (; at + frame <= all.length; at += frame) seg.push(all.subarray(at, at + frame))
  return out
}
