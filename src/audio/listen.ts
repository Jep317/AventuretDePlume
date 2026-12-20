import { getState } from '../state/store'
import { isSpeaking, onSpeakingChange } from './voice'

/**
 * Micro de Plume : reconnaissance vocale du navigateur (Web Speech API, fr-FR).
 * - Écoute en continu et redémarre seule (Android coupe après un silence).
 * - Se met en pause quand Plume parle, pour ne pas s'entendre elle-même.
 * - Micro choisi dans les réglages : passé à la reconnaissance si le navigateur le permet
 *   (Chrome récent : start(piste audio)), sinon micro par défaut du système.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type SR = any
const Ctor: (new () => SR) | undefined =
  typeof window !== 'undefined' ? ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition) : undefined

/**
 * Aperçu de test publié sur claude.ai : la page tourne dans un cadre qui n'a pas le micro.
 * La plateforme prête alors sa dictée (capacité « dictation »), qui doit être lancée
 * par un toucher de l'enfant (état « tap »).
 */
interface Dict {
  start(o?: { language?: string }): Promise<void>
  stop(): Promise<void>
  onPartial(h: (e: { text: string }) => void): () => void
  onFinal(h: (e: { text: string }) => void): () => void
  onState(h: (e: { state: string; reason?: string }) => void): () => void
}
const claudeUse = (): ((n: string) => Promise<any>) | undefined =>
  typeof window !== 'undefined' ? (window as any).claude?.use?.bind((window as any).claude) : undefined
let dict: Dict | null = null
const artifact = !!claudeUse()
if (artifact)
  claudeUse()!('dictation')
    .then((d: Dict | null) => (dict = d))
    .catch(() => {})

export const recognitionSupported = !!Ctor || artifact
/** Dans l'aperçu claude.ai, le micro de l'appareil n'est pas choisi par la page. */
export const micChoiceSupported = !!Ctor && !artifact

export type MicState = 'off' | 'starting' | 'listening' | 'paused' | 'tap' | 'denied' | 'unsupported'

export interface Listener {
  stop: () => void
  /** Couper / remettre le micro sans quitter l'écran. */
  setEnabled: (on: boolean) => void
  /** À appeler directement depuis un toucher (aperçu claude.ai : la dictée démarre ainsi). */
  tap: () => void
}

const words = (t: string) => t.split(/\s+/).filter(Boolean)

/** Écoute par la dictée de la plateforme (aperçu claude.ai). */
function listenDictation(onHeard: (texts: string[], final: boolean, resultKey: string) => void, onState: (s: MicState) => void): Listener {
  let n = 0
  let enabled = true
  let partial = ''
  let skip = 0 // mots prononcés pendant que Plume parlait (sa propre voix), à ignorer
  const unsubs: (() => void)[] = []
  const send = (text: string, final: boolean) => {
    if (isSpeaking()) return
    const t = words(text).slice(skip).join(' ')
    if (t) onHeard([t], final, `d${n}`)
  }
  const hook = (d: Dict) => {
    unsubs.push(
      d.onPartial(({ text }) => {
        partial = text
        send(text, false)
      }),
      d.onFinal(({ text }) => {
        send(text, true)
        partial = ''
        skip = 0
        n++
      }),
      d.onState(({ state, reason }) => {
        if (!enabled) return
        if (state === 'listening') onState('listening')
        else if (state === 'starting') onState('starting')
        else if (state === 'idle') onState(reason === 'not_granted' ? 'denied' : reason === 'unavailable' ? 'unsupported' : 'tap')
      }),
      onSpeakingChange((sp) => {
        if (!sp) skip = words(partial).length
      }),
    )
  }
  let hooked = false
  const ensure = () => {
    if (dict && !hooked) {
      hooked = true
      hook(dict)
    }
    return dict
  }
  onState('tap')
  return {
    stop() {
      enabled = false
      unsubs.forEach((u) => u())
      void dict?.stop().catch(() => {})
    },
    setEnabled(on) {
      enabled = on
      if (!on) {
        void dict?.stop().catch(() => {})
        onState('off')
      } else onState('tap')
    },
    tap() {
      const d = ensure()
      if (!d || !enabled) return onState(d ? 'tap' : 'unsupported')
      d.start({ language: 'fr' }).catch((e: { code?: string }) => {
        if (e?.code === 'not_granted') onState('denied')
        else if (e?.code === 'unavailable') onState('unsupported')
        else onState('tap')
      })
    },
  }
}

/**
 * Démarre l'écoute. `onHeard` reçoit les transcriptions possibles (provisoires comprises),
 * `onState` l'état du micro pour l'affichage.
 */
export function listen(
  onHeard: (texts: string[], final: boolean, resultKey: string) => void,
  onState: (s: MicState) => void,
  /**
   * `throughPlume` : ne pas se mettre en pause quand Plume parle. Seulement pour l'écoute qui guide
   * Pronunciada dans les phrases (elle ne valide rien) : chaque pause coûte une seconde de reprise,
   * pendant laquelle une lecture commencée tout de suite n'était pas entendue.
   */
  opts: { throughPlume?: boolean } = {},
): Listener {
  if (artifact) return listenDictation(onHeard, onState)
  if (!Ctor) {
    onState('unsupported')
    return { stop() {}, setEnabled() {}, tap() {} }
  }
  let active = true
  let enabled = true
  let running = false
  let rec: SR | null = null
  let stream: MediaStream | null = null
  let restartTimer: ReturnType<typeof setTimeout> | undefined
  let denied = false
  let session = 0

  const wantRun = () => active && enabled && !denied && (opts.throughPlume || !isSpeaking())

  async function track(): Promise<MediaStreamTrack | null> {
    const id = getState().settings.micId
    if (!id || !navigator.mediaDevices?.getUserMedia) return null
    if (stream?.getAudioTracks()[0]?.readyState === 'live') return stream.getAudioTracks()[0]
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: id } },
      })
      return stream.getAudioTracks()[0] ?? null
    } catch {
      return null
    }
  }

  async function start() {
    clearTimeout(restartTimer)
    if (!wantRun() || running) return
    running = true
    onState('starting')
    const r: SR = new Ctor!()
    const sid = ++session
    rec = r
    r.lang = 'fr-FR'
    r.continuous = true
    r.interimResults = true
    r.maxAlternatives = 5
    r.onstart = () => {
      if (rec !== r) return
      onState('listening')
      kick()
    }
    r.onresult = (e: any) => {
      kick()
      if (rec !== r) return
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        const alts: string[] = []
        for (let k = 0; k < res.length; k++) alts.push(res[k].transcript)
        onHeard(alts, !!res.isFinal, `${sid}:${i}`)
      }
    }
    r.onerror = (e: any) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        denied = true
        onState('denied')
      }
    }
    r.onend = () => {
      if (rec !== r) return
      running = false
      rec = null
      if (denied) return
      if (wantRun()) restartTimer = setTimeout(start, 250)
      else onState(enabled && active ? 'paused' : 'off')
    }
    const t = await track()
    if (rec !== r) return
    try {
      if (t) r.start(t)
      else r.start()
    } catch {
      try {
        r.start()
      } catch {
        running = false
        rec = null
        restartTimer = setTimeout(start, 800)
      }
    }
  }

  /**
   * Garde-fou : sur certains téléphones la reconnaissance reste ouverte mais n'entend plus rien.
   * Sans aucun résultat pendant un moment, on la relance discrètement.
   */
  let watchdog: ReturnType<typeof setTimeout> | undefined
  function kick() {
    clearTimeout(watchdog)
    watchdog = setTimeout(() => {
      if (!rec || !wantRun()) return
      halt()
      void start()
    }, 10000)
  }

  function halt() {
    clearTimeout(restartTimer)
    clearTimeout(watchdog)
    const r = rec
    rec = null
    running = false
    try {
      r?.abort()
    } catch {
      /* rien */
    }
  }

  const unsub = onSpeakingChange((sp) => {
    if (opts.throughPlume) return
    if (sp) {
      halt()
      if (active && enabled && !denied) onState('paused')
    } else restartTimer = setTimeout(start, 350)
  })

  void start()

  return {
    stop() {
      active = false
      unsub()
      halt()
      stream?.getTracks().forEach((t) => t.stop())
      stream = null
    },
    tap() {
      // Micro refusé puis autorisé (toucher ou réglage du site) : on réessaie.
      denied = false
      void start()
    },
    setEnabled(on) {
      enabled = on
      if (on) void start()
      else {
        halt()
        onState('off')
      }
    },
  }
}

/** Liste des micros (les noms n'apparaissent qu'après autorisation). */
export async function microphones(askPermission = false): Promise<MediaDeviceInfo[]> {
  const md = navigator.mediaDevices
  if (!md?.enumerateDevices) return []
  if (askPermission && md.getUserMedia) {
    try {
      const s = await md.getUserMedia({ audio: true })
      s.getTracks().forEach((t) => t.stop())
    } catch {
      /* refusé */
    }
  }
  return (await md.enumerateDevices()).filter((d) => d.kind === 'audioinput')
}
