import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Go } from '../App'
import { line } from '../data/dialogues'
import { itemsOf, lectureOf, lectureRef, type Lecture } from '../data/lectures'
import { say, sayAdvice, sayParts, sayText, voiceActive, voiceAudible, voiceEndedAt, voiceOverlap } from '../audio/voice'
import { echoState } from '../audio/echo'
import { netSound } from '../audio/voicing'
import { AdviceBook, adviceFor, confirmLine, type FaultInfo } from '../engine/advice'
import { sfx } from '../audio/sfx'
import { listen, type Listener, type MicState } from '../audio/listen'
import { MicHelp } from '../components/MicHelp'
import { lastAnalysisMs, listenPronunciada, noiseFault, micDiagText, loadPronunciada, passProb, scoreWord, usePronunciadaStatus, verdictText, type SegmentTimes } from '../audio/pronunciada'
import { keepClip } from '../audio/harvest'
import {
  chooseRange,
  orderCheck,
  pickRange,
  scoreFinal,
  scorePartial,
  sentenceDiag,
  sentenceParts,
  sentenceTarget,
  type WordState,
} from '../audio/sentence'
import { readingStars, sentenceWords, tokens } from '../engine/reading'
import { Plume, type Mood } from '../components/Plume'
import { Btn, Confetti, HeartWin, Overlay, PlumeSays, Stars, FullscreenBtn } from '../components/ui'
import { ChestIcon, CheckIcon, GemIcon, HomeIcon, MicIcon, SpeakerIcon } from '../components/Icons'
import { recordReadingEnd, updateSettings, useSave } from '../state/store'
import { announceBadges } from '../state/announce'
import { ChestModal } from './ChestModal'
import { AnalysisWand, type Seek } from '../components/AnalysisWand'

/** Temps sans lecture reconnue avant que Plume propose (une seule fois) son aide. */
const NUDGE_MS = { word: 15000, sentence: 25000 }

/**
 * Lecture à voix haute : l'enfant lit, Plume écoute avec le micro.
 * Fluide : un mot reconnu passe tout seul au suivant, sans parole de Plume.
 * Jamais punitif : ce que le micro entend d'autre est ignoré (l'enfant peut réfléchir
 * tout haut ou parler à quelqu'un) ; le bouton vert permet toujours de passer
 * (micro absent, refusé ou qui comprend mal). Seule l'aide de Plume (haut-parleur)
 * compte pour les étoiles.
 */
/** Conseil « endroit calme » déjà dit depuis l'ouverture du jeu. */
let calmSaid = false
/**
 * Consignes déjà dites en entier depuis l'ouverture du jeu : les fois suivantes, Plume dit seulement
 * quelques mots (Jérémie, 20/12 : les consignes ralentissent beaucoup le jeu).
 */
const introSaid = new Set<string>()
const INTRO_SHORT = {
  readingIntroNoMic: 'readingIntroShort',
  readingIntroWords: 'readingIntroShort',
  readingIntroSentences: 'readingIntroShort',
  readingIntroPairs: 'readingIntroPairsShort',
  readingIntroFamilies: 'readingIntroFamiliesShort',
} as const
type IntroId = keyof typeof INTRO_SHORT
/** La consigne à dire : entière la première fois, courte ensuite. */
const introLine = (id: IntroId) => {
  if (introSaid.has(id)) return line(INTRO_SHORT[id])
  introSaid.add(id)
  return line(id)
}

/** Vraies lectures ratées avant que le bouton « J'ai lu » apparaisse (micro allumé), puis avant de passer. */
const MISSES_FOR_SKIP = 2
const MISSES_TO_MOVE_ON = 4
/** Bruit : sur les derniers morceaux, combien de bruits (rien de lu reconnu) avant que Plume le dise. */
const NOISY_WINDOW = 4
const NOISY_COUNT = 3

export function ReadingScreen({ go, id }: { go: Go; id: string }) {
  const l = lectureOf(id)!
  const items = useMemo(() => itemsOf(l), [l])
  const micOn = useSave((s) => s.settings.micOn)
  // Pronunciada écoute mots et phrases (phrases notées mot par mot) ; seuil et erreurs proches fixes.
  // La reconnaissance du navigateur écoute aussi les phrases (guide seulement).
  const threshold = passProb()
  const pStatus = usePronunciadaStatus()
  const [last, setLast] = useState<string | null>(null)
  /** Mots seuls : la ligne d'avant reste visible (pour comparer une erreur et la relecture qui suit). */
  const [prevLast, setPrevLast] = useState<string | null>(null)
  const lastRef = useRef<string | null>(null)
  const pending = useSave((s) => s.pendingChests)
  const sentences = l.kind === 'phrases'

  const [index, setIndex] = useState(0)
  const [helped, setHelped] = useState<boolean[]>([])
  const [done, setDone] = useState<boolean[]>([])
  const [found, setFound] = useState<Set<number>>(new Set())
  const [ok, setOk] = useState(false)
  const [mic, setMic] = useState<MicState>('off')
  const [text, setText] = useState('')
  const [mood, setMood] = useState<Mood>('smile')
  const [bounce, setBounce] = useState(0)
  const [end, setEnd] = useState<{ stars: number; gems: number; hearts?: number; heartsFull?: boolean } | null>(null)
  const [chest, setChest] = useState(false)
  // Phrases avec Pronunciada : état de chaque mot, analyse en cours, ce qu'a écrit le navigateur.
  const [wordStates, setWordStates] = useState<WordState[]>([])
  const [analyzing, setAnalyzing] = useState(false)
  const [google, setGoogle] = useState<string | null>(null)
  // Baguette de Plume pendant une analyse après un silence (durée estimée d'après les précédentes).
  const [seek, setSeek] = useState<Seek | null>(null)
  // Durée estimée : mot = durée fixe (petits morceaux) ; phrase = ms par seconde de voix,
  // car l'analyse dure d'autant plus que le morceau est long. Gardée d'une partie à l'autre.
  const est = useRef<{ word: number; sentence: number }>(
    (() => {
      try {
        return { word: 2500, sentence: 700, ...JSON.parse(localStorage.getItem('plume.pronEst') ?? '{}') }
      } catch {
        return { word: 2500, sentence: 700 }
      }
    })(),
  )
  const cardRef = useRef<HTMLElement>(null)
  const startSeek = (from?: number, to?: number, audioSec = 1) => {
    const s = {
      from,
      to,
      start: performance.now(),
      est: sentences ? est.current.sentence * Math.max(0.5, audioSec) : est.current.word,
      audioSec,
    }
    setSeek(s)
    return s
  }
  const endSeek = (s: Seek & { audioSec?: number }) => {
    const ms = performance.now() - s.start
    if (sentences) est.current.sentence = Math.round(est.current.sentence * 0.5 + (ms / Math.max(0.5, s.audioSec ?? 1)) * 0.5)
    else est.current.word = Math.round(est.current.word * 0.5 + ms * 0.5)
    try {
      localStorage.setItem('plume.pronEst', JSON.stringify(est.current))
    } catch {
      /* rien */
    }
    // Comparé par l'heure de début : la baguette a pu être resserrée entre-temps (nouvel objet).
    // Avant, elle ne s'effaçait alors jamais et la jauge restait pleine (Jérémie, 20/12).
    setSeek((cur) => (cur?.start === s.start ? null : cur))
  }

  // Références pour le micro (son rappel est créé une seule fois).
  const st = useRef({
    index: 0,
    busy: false,
    found: new Set<number>(),
    warned: new Set<number>(),
    /** Mots déjà refusés une fois (lus, pas du bruit) : au 2e essai, le micro est plus tolérant (decide.ts, retry). */
    refused: new Set<number>(),
    nudged: false,
    tapAsked: false,
  })
  const listener = useRef<Listener | null>(null)
  const googleListener = useRef<Listener | null>(null)
  const googleHeard = useRef(new Map<string, string>())
  // Heure d'arrivée de chaque texte du navigateur, et début de la voix du morceau en cours :
  // un texte arrivé avant (celui de l'essai précédent, souvent en retard) ne guide pas Plume.
  const googleAt = useRef(new Map<string, number>())
  const segStartAt = useRef(0)
  /** Fin du dernier morceau du micro : une voix a commencé après (segStartAt plus récent) = l'enfant lit. */
  const segEndAt = useRef(0)
  // Dernier texte (même provisoire) du navigateur. Sans aucun mot écrit depuis le début du
  // morceau, rien n'est validé : le clavier et les bruits n'écrivent rien (choix de Jérémie).
  // Le navigateur ne valide toujours rien lui-même.
  const googleAnyAt = useRef(0)
  const googleDown = useRef(false)
  const googleGate = () => !!googleListener.current && !googleDown.current
  /** Phrases : mots validés (jamais retirés), numéro du morceau en cours, analyse progressive en cours. */
  const pr = useRef({ ok: new Set<number>(), seq: 0, partialBusy: false, retry: new Set<number>(), heard: 0 })
  const nudgeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  /**
   * Plume parle (consigne, rappel, conseil) et le micro de Pronunciada :
   * - si le micro entend sa voix, ou qu'on ne le sait pas encore, ou si elle lit l'élément à lire :
   *   rien de ce qui est capté pendant ce temps ne compte (sa voix validait des mots toute seule) ;
   * - si le micro ne l'entend pas (casque, écho annulé : mesuré, audio/echo.ts), il reste ouvert :
   *   l'enfant peut lire par-dessus, sa lecture est validée et Plume se tait. Un tel morceau ne
   *   déclenche ni conseil ni mot à relire, et ne valide pas un mot (de 3 lettres ou plus) que Plume
   *   vient de dire.
   */
  const advice = useRef(new AdviceBook())
  /** La bulle parle de l'élément affiché (conseil, rappel) : à remplacer dès qu'il est bien lu. */
  const bubbleAboutItem = useRef(false)
  /** Petit mot dit à la dernière validation (« Oui », « Bien »… ou '' : mot seul), pour varier. */
  const lastConfirm = useRef<string | null>(null)
  /**
   * Vraies lectures ratées sur l'élément affiché : refusées, sans compter le bruit, les morceaux
   * ignorés ni ceux qui chevauchent la voix de Plume (demandes de Jérémie, 21/12). Avec le micro :
   * le bouton « J'ai lu » n'apparaît qu'après MISSES_FOR_SKIP essais ratés, et au bout de
   * MISSES_TO_MOVE_ON Plume dit l'élément et on passe au suivant (compté comme aidé pour les étoiles).
   */
  const [misses, setMisses] = useState(0)
  const missRef = useRef(0)
  const miss = () => {
    const m = ++missRef.current
    setMisses(m)
    if (m >= MISSES_TO_MOVE_ON) success({ given: true })
    return m >= MISSES_TO_MOVE_ON
  }
  /** Ce que Plume a dit pendant un morceau du micro, et s'il faut l'ignorer. */
  const plumeOver = (startAt: number, endAt: number) => {
    const ov = voiceOverlap(startAt, endAt)
    return {
      any: ov.any,
      ignore: ov.any && (ov.model || echoState() !== 'no'),
      said: new Set(ov.any ? tokens(ov.text).filter((w) => w.length >= 3) : []),
    }
  }
  const IGNORED_PLUME = 'morceau ignoré : Plume parlait'

  const advise = (r: FaultInfo | undefined, where: string) => {
    if (!r) return false
    const a = adviceFor(r, where)
    // Paires : le mot piège a déjà son petit rappel (readingPairWatch).
    if (!a || (l.kind === 'paires' && a.key === 'piege')) return false
    const t = advice.current.pick(a, st.current.index, performance.now())
    if (!t) return false
    clearTimeout(nudgeTimer.current)
    setMood('encourage')
    setText(sayAdvice(t))
    bubbleAboutItem.current = true
    armNudge()
    return true
  }
  /**
   * Trop de bruit autour : si la plupart des derniers morceaux ne sont que du bruit (rien de lu
   * reconnu, bruit sec, morceau ignoré), Plume le dit gentiment, une fois par exercice, sans couper le micro.
   */
  const noisy = useRef({ recent: [] as boolean[], told: false })
  const noteNoise = (isNoise: boolean): boolean => {
    const n = noisy.current
    n.recent.push(isNoise)
    if (n.recent.length > NOISY_WINDOW) n.recent.shift()
    if (n.told || n.recent.filter(Boolean).length < NOISY_COUNT || voiceActive() || st.current.busy) return false
    n.told = true
    n.recent = []
    clearTimeout(nudgeTimer.current)
    setMood('encourage')
    setText(sayAdvice(line('readingNoisy')))
    bubbleAboutItem.current = true
    armNudge()
    return true
  }
  const item = items[index]
  const helpedRef = useRef<boolean[]>([])
  helpedRef.current = helped

  const armNudge = () => {
    clearTimeout(nudgeTimer.current)
    if (st.current.nudged) return
    const delay = sentences ? NUDGE_MS.sentence : NUDGE_MS.word
    const fire = () => {
      if (st.current.busy || st.current.nudged) return
      // Le délai compte à partir de la fin de la dernière parole de Plume : après une longue consigne,
      // l'enfant a le même temps pour lire avant qu'elle reparle.
      const since = voiceActive() ? 0 : performance.now() - voiceEndedAt()
      if (since < delay) {
        nudgeTimer.current = setTimeout(fire, delay - since + 50)
        return
      }
      st.current.nudged = true
      setMood('encourage')
      setText(say('readingNudge'))
      bubbleAboutItem.current = true
    }
    nudgeTimer.current = setTimeout(fire, delay)
  }

  const resetSentence = () => {
    pr.current = { ok: new Set(), seq: pr.current.seq + 1, partialBusy: false, retry: new Set(), heard: 0 }
    googleHeard.current.clear()
    googleAt.current.clear()
    setWordStates([])
    setGoogle(null)
    setLast(null)
    // Mots seuls : la ligne du mot accepté reste visible sur le mot suivant.
    setPrevLast(sentences ? null : lastRef.current)
    lastRef.current = null
  }

  const finish = (h: boolean[]) => {
    clearTimeout(nudgeTimer.current)
    over.current = true
    queue.current = []
    listener.current?.stop()
    listener.current = null
    googleListener.current?.stop()
    googleListener.current = null
    const stars = readingStars(h.filter(Boolean).length, items.length)
    const g = recordReadingEnd(id, stars)
    announceBadges(g.badges)
    sfx('fanfare')
    setMood('joy')
    setText(say('readingEnd', {}, { queue: true }))
    setEnd({ stars, gems: g.gems, hearts: g.hearts, heartsFull: g.heartsFull })
  }

  /** Élément lu : on le marque et on passe au suivant, sans attendre. */
  const success = (o: { given?: boolean } = {}) => {
    const s = st.current
    if (s.busy) return
    s.busy = true
    const i = s.index
    if (o.given) {
      // Raté plusieurs fois pour de vrai : Plume dit l'élément et on continue, sans gronder.
      // Compté comme aidé (étoiles), mais pas relu plus tard.
      const h = Object.assign([...helpedRef.current], { [i]: true })
      helpedRef.current = h
      setHelped(h)
    }
    // Plume redit le mot validé pour que l'enfant soit sûr (« Oui, chat. », parfois « chat. ») ;
    // phrase : seulement « Oui ! », « Bien ! »… Elle coupe ce qu'elle disait (consigne, conseil) et la
    // bulle le remplace. Même règle que ses autres paroles (plumeOver) : si le micro entend sa voix,
    // ce qui chevauche ces quelques mots est ignoré (sa voix ne valide pas le mot suivant) ; avec un
    // casque, l'enfant peut lire le mot suivant par-dessus.
    if (o.given) {
      const t = sentences ? `${items[i].text} On continue !` : `C’est « ${items[i].text} ». On continue !`
      setText(t)
      sayParts([{ text: t, rate: 0.85 }], { model: true })
    } else {
      const c = confirmLine(sentences ? null : items[i].text, lastConfirm.current)
      lastConfirm.current = c.lead
      setText(c.text)
      // L'enfant lit déjà la suite (morceau en attente ou voix en cours) et le micro entend Plume :
      // elle se tait (la bulle suffit), sinon sa voix ferait ignorer cette lecture.
      const childReading = queue.current.length > 0 || segStartAt.current > segEndAt.current
      if (!childReading || echoState() === 'no') sayText(c.text)
    }
    bubbleAboutItem.current = false
    setOk(true)
    setDone((d) => Object.assign([...d], { [i]: true }))
    sfx('success')
    setMood('joy')
    setBounce((b) => b + 1)
    // L'élément suivant n'apparaît qu'une fois que Plume a fini de redire celui-ci, si le micro entend
    // sa voix : sinon l'enfant le lirait pendant qu'elle parle, et sa lecture serait ignorée.
    const t0 = performance.now()
    const next = () => {
      const waited = performance.now() - t0
      if (waited < 4000 && echoState() !== 'no' && voiceAudible()) {
        setTimeout(next, 100)
        return
      }
      setOk(false)
      if (i + 1 >= items.length) {
        finish(helpedRef.current)
        return
      }
      s.index = i + 1
      s.found = new Set()
      s.busy = false
      resetSentence()
      setFound(new Set())
      missRef.current = 0
      setMisses(0)
      setIndex(i + 1)
      setMood('smile')
      armNudge()
    }
    setTimeout(next, 550)
  }


  // Consigne, puis écoute.
  useEffect(() => {
    const intro = !micOn
      ? 'readingIntroNoMic'
      : l.kind === 'paires'
        ? 'readingIntroPairs'
        : l.kind === 'familles'
          ? 'readingIntroFamilies'
          : sentences
            ? 'readingIntroSentences'
            : 'readingIntroWords'
    // Micro : une fois par visite, Plume rappelle de s'installer au calme (demande de Jérémie, 20/12).
    // Deux paroles à la suite : dès la première, le micro sait s'il entend Plume (audio/echo.ts).
    if (micOn && !calmSaid) {
      calmSaid = true
      const parts = [line('readingCalm'), introLine(intro)]
      setText(parts.join(' '))
      sayParts(parts.map((text) => ({ text })))
    } else setText(sayText(introLine(intro)))
    over.current = false
    return () => {
      clearTimeout(nudgeTimer.current)
      over.current = true
      listener.current?.stop()
      listener.current = null
      googleListener.current?.stop()
      googleListener.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Micro allumé / éteint (réglage gardé dans la sauvegarde).
  useEffect(() => {
    if (end) return
    if (listener.current && !micOn) {
      listener.current.stop()
      listener.current = null
      googleListener.current?.stop()
      googleListener.current = null
      setMic('off')
      clearTimeout(nudgeTimer.current)
    }
    if (micOn && !listener.current) {
      const onState = (m: MicState) => {
        setMic(m)
        if (m === 'tap' && !st.current.tapAsked) {
          st.current.tapAsked = true
          say('readingTapMic', {}, { queue: true })
        }
        if (m === 'denied' || m === 'unsupported') clearTimeout(nudgeTimer.current)
      }
      void loadPronunciada()
      listener.current = sentences
          ? listenPronunciada((samples, _info, times) => segmentRef.current(samples, times), onState, {
              endSilence: 1.0,
              maxSec: 20,
              partialEvery: 1,
              onPartial: (samples) => partialRef.current(samples),
              onStart: () => {
                pr.current.seq += 1
                segStartAt.current = performance.now()
              },
            })
          : listenPronunciada((samples, _info, times) => segmentRef.current(samples, times), onState, {
              // Déchiffrage lent (sons d'enfant du 21/12 : prénom, préparer, gratter) : coupé à 4 s, le mot arrivait en deux.
              maxSec: 6,
              onStart: () => (segStartAt.current = performance.now()),
            })
      armNudge()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micOn, end])

  // Phrases : la reconnaissance du navigateur écoute en plus (toujours), pour guider la recherche des mots
  // relus, ignorer les morceaux sans aucun mot et signaler au parent des mots ajoutés ou dans le désordre.
  useEffect(() => {
    // Tests navigateur (bench/e2e) : Chromium sans écran n'a pas de vraie reconnaissance, on s'en passe.
    const noGoogle = (window as { __plumeNoGoogle?: boolean }).__plumeNoGoogle
    const want = micOn && !end && sentences && !noGoogle
    if (!want) {
      googleListener.current?.stop()
      googleListener.current = null
      return
    }
    if (!googleListener.current)
      googleListener.current = listen(
        (alts, final, key) => {
          if (alts[0]) googleAnyAt.current = performance.now()
          if (final && alts[0]) {
            googleHeard.current.set(key, alts[0])
            googleAt.current.set(key, performance.now())
          }
        },
        (m) => {
          if (m === 'denied' || m === 'unsupported') {
            googleDown.current = true
            setGoogle('indisponible ici')
          }
        },
        { throughPlume: true },
      )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micOn, end])

  /**
   * Pronunciada : les morceaux enregistrés sont jugés un par un, dans l'ordre. Chacun est comparé au
   * mot affiché quand son tour arrive : après une erreur, la bonne lecture qui suit n'attend pas
   * derrière une autre analyse ; et un mot lu pendant que le précédent s'allume compte pour le suivant.
   */
  const queue = useRef<{ samples: Float32Array; startAt: number; endAt: number }[]>([])
  const draining = useRef(false)
  const over = useRef(false)
  const onSegment = (samples: Float32Array, times: SegmentTimes) => {
    if (over.current) return
    const seg = { samples, ...times }
    segEndAt.current = performance.now()
    // La voix de Plume (le micro l'entend, ou elle lisait l'élément) : jamais jugée.
    if (plumeOver(seg.startAt, seg.endAt).ignore) return setLast(IGNORED_PLUME)
    queue.current.push(seg)
    // Appareil lent : on ne garde que les deux derniers morceaux.
    while (queue.current.length > 2) queue.current.shift()
    void drain()
  }
  const drain = async () => {
    if (draining.current) return
    draining.current = true
    try {
      while (queue.current.length && !over.current) {
        // Un mot vient d'être validé : on attend que le suivant soit affiché.
        if (st.current.busy) {
          await new Promise((r) => setTimeout(r, 60))
          continue
        }
        const seg = queue.current.shift()!
        try {
          if (sentences) await sentenceSegment(seg.samples, st.current.index, seg.startAt, seg.endAt)
          else await wordSegment(seg.samples, seg.startAt, seg.endAt)
        } catch {
          // analyse manquée : le morceau suivant la remplace
        }
      }
    } finally {
      draining.current = false
    }
  }

  /** Un morceau évalué par rapport au mot attendu, sans rien ajouter. */
  const wordSegment = async (samples: Float32Array, startAt: number, endAt: number) => {
    const s = st.current
    const i = s.index
    const it = items[i]
    const sk = startSeek()
    const v = await scoreWord(samples, it.text, { retry: s.refused.has(i) }).finally(() => endSeek(sk))
    // Récolte des sons (option parent, coupée par défaut) : rien ne sort de l'appareil.
    if (v) keepClip(samples, { kind: 'word', exercise: l.id, index: i, item: it.text, ok: v.ok, summary: verdictText(v, it.text), verdict: v, inAdvice: plumeOver(startAt, endAt).any, threshold: passProb() })
    if (!v || st.current.index !== i || st.current.busy) return
    if (!v.ok && !v.omitted && v.fault?.kind !== 'bruit') st.current.refused.add(i)
    // Relu après l'analyse : entre-temps, le micro a pu se rendre compte qu'il entend Plume.
    const plume = plumeOver(startAt, endAt)
    if (plume.ignore) return setLast(IGNORED_PLUME)
    const inAdvice = plume.any
    const secs = (samples.length / 16000).toFixed(1).replace('.', ',')
    setPrevLast(lastRef.current)
    lastRef.current = `${verdictText(v, it.text)} · morceau ${secs} s${inAdvice ? ' · lu pendant que Plume parlait' : ''}`
    setLast(lastRef.current)
    if (v.ok && !(inAdvice && tokens(it.text).some((w) => plume.said.has(w)))) return success()
    // Lu pendant que Plume parlait : on ne dit rien de plus.
    if (inAdvice) return
    // Bruit (rien de lu reconnu) : Plume peut proposer un endroit plus calme.
    if (noteNoise(!!v.omitted || v.fault?.kind === 'bruit' || (!!v.sound && !!noiseFault(v.sound, v.phones.length, v.prob)))) return
    // Un autre morceau attend déjà (l'enfant a relu) : pas de réaction à celui-ci.
    if (miss()) return
    if (queue.current.length) return
    armNudge()
    if (advise(v.fault, 'ce mot')) return
    // Paires : même petit rappel que le moteur actuel si c'est l'autre mot de la paire qui est reconnu.
    if (l.kind === 'paires' && !s.warned.has(i)) {
      const partner = l.rows[it.row].items[1 - it.col]
      if (partner && v.trap === partner) {
        // Dit une seule fois par exercice (Jérémie : énervant à chaque paire) ; ensuite Plume encourage sans parler.
        const first = s.warned.size === 0
        s.warned.add(i)
        setMood('encourage')
        if (first) {
          setText(say('readingPairWatch'))
          bubbleAboutItem.current = true
        }
      }
    }
  }

  /** Premier mot de la phrase pas encore validé (la suite de la lecture part de là). */
  const firstTodo = () => {
    const n = sentenceTarget(items[st.current.index].text)?.words.length ?? 0
    let k = 0
    while (k < n && pr.current.ok.has(k)) k++
    return k
  }
  const showStates = () => {
    const n = sentenceTarget(items[st.current.index].text)?.words.length ?? 0
    const from = firstTodo()
    setWordStates(
      Array.from({ length: n }, (_, k) =>
        pr.current.ok.has(k) ? 'ok' : pr.current.retry.has(k) ? 'retry' : k >= from && k < from + pr.current.heard ? 'heard' : 'todo',
      ),
    )
  }

  /** Pendant la lecture : les mots déjà bien lus s'allument, sans attendre la fin. */
  const onPartial = async (samples: Float32Array) => {
    const p = pr.current
    if (!sentences || st.current.busy || p.partialBusy) return
    // Relecture de mots isolés (d'autres mots déjà validés après) : pas d'analyse en cours de route.
    if (p.ok.size && [...p.ok].some((k) => k > firstTodo())) return
    if (googleGate() && googleAnyAt.current < segStartAt.current) return
    const i = st.current.index
    const seq = p.seq
    p.partialBusy = true
    setAnalyzing(true)
    try {
      const n = await scorePartial(items[i].text, firstTodo(), samples)
      if (st.current.index !== i || pr.current !== p || p.seq !== seq) return
      if (n > p.heard) {
        p.heard = n
        showStates()
        armNudge()
      }
    } catch {
      // analyse manquée : la suivante la remplacera
    } finally {
      p.partialBusy = false
      setAnalyzing(false)
    }
  }
  const partialRef = useRef(onPartial)
  partialRef.current = onPartial

  /** Après un silence : contrôle complet du morceau (erreurs proches comprises). */
  const sentenceSegment = async (samples: Float32Array, i: number, startAt: number, endAt: number) => {
    const p = pr.current
    // Le navigateur rend souvent sa transcription juste après le silence : on l'attend un peu,
    // pour savoir quels mots de la phrase l'enfant vient de (re)lire.
    for (const [k, at] of googleAt.current)
      if (at < startAt) {
        googleHeard.current.delete(k)
        googleAt.current.delete(k)
      }
    if (googleListener.current && !googleHeard.current.size)
      for (let w = 0; w < 6 && !googleHeard.current.size; w++) await new Promise((r) => setTimeout(r, 100))
    // Rien écrit du tout pendant ce morceau : on attend encore un peu, puis on l'ignore.
    if (googleGate() && !googleHeard.current.size && googleAnyAt.current < startAt)
      for (let w = 0; w < 10 && !googleHeard.current.size; w++) await new Promise((r) => setTimeout(r, 100))
    if (googleGate() && !googleHeard.current.size && googleAnyAt.current < startAt) {
      setLast('morceau ignoré : le navigateur n’y a entendu aucun mot (bruit, clavier ?)')
      keepClip(samples, { kind: 'sentence', exercise: l.id, index: i, item: items[i].text, ok: false, summary: 'ignoré', verdict: null, okBefore: [...p.ok], ignored: 'aucun mot du navigateur', inAdvice: plumeOver(startAt, endAt).any })
      noteNoise(true)
      return
    }
    const heardNow = [...googleHeard.current.values()].join(' ')
    const ranges = chooseRange(items[i].text, p.ok, heardNow)
    setAnalyzing(true)
    let vs
    let from = 0
    let to = 0
    const diag: { ignored?: string } = {}
    try {
      // La baguette ne parcourt que les mots que l'enfant a pu dire dans ce morceau (environ un mot par
      // demi-seconde de voix), pas toute la suite de la phrase (Jérémie, 20/12 : « deux mots dits, toute la
      // phrase parcourue »). Dès que la meilleure partie est trouvée, elle se limite aux mots entendus.
      const audioSec = samples.length / 16000
      // Voix nette du morceau (sans les silences avant, entre les mots et après).
      const words = Math.max(1, Math.round(netSound(samples) / 0.4))
      const first = ranges[0]?.[0] ?? 0
      const maxTo = Math.max(...ranges.map((r) => r[1]))
      const sk = startSeek(first, Math.min(maxTo, first + words), audioSec)
      try {
        const pick = await pickRange(items[i].text, ranges, samples)
        ;[from, to] = pick.range
        const said = pick.pre ? pick.pre.words.reduce((n, w, k) => (w.omitted ? n : k + 1), 0) : 0
        const shown = said ? from + said : Math.min(to, from + words)
        setSeek((cur) => (cur?.start === sk.start ? { ...cur, from, to: Math.max(from + 1, shown) } : cur))
        vs = await scoreFinal(items[i].text, from, samples, to, pick.pre, diag)
      } finally {
        endSeek(sk)
      }
    } catch {
      return
    } finally {
      setAnalyzing(false)
    }
    keepClip(samples, {
      kind: 'sentence', exercise: l.id, index: i, item: items[i].text, ok: !diag.ignored && vs.every((v) => v.ok), summary: diag.ignored ? `ignoré : ${diag.ignored}` : sentenceDiag(vs),
      verdict: vs, okBefore: [...p.ok], from, to, heard: heardNow, ignored: diag.ignored, inAdvice: plumeOver(startAt, endAt).any, threshold: passProb(),
    })
    if (st.current.index !== i || st.current.busy || pr.current !== p) return
    // Relu après l'analyse : entre-temps, le micro a pu se rendre compte qu'il entend Plume.
    const plume = plumeOver(startAt, endAt)
    if (plume.ignore) {
      p.heard = 0
      showStates()
      return setLast(IGNORED_PLUME)
    }
    const inAdvice = plume.any
    if (diag.ignored) {
      p.heard = 0
      showStates()
      setLast(`morceau ignoré : ${diag.ignored}`)
      noteNoise(true)
      return
    }
    p.heard = 0
    const fresh = vs.filter((v) => !p.ok.has(v.index))
    for (const v of fresh) {
      // Pendant que Plume parlait : les mots qu'elle vient de dire ne sont pas validés par ce morceau.
      if (inAdvice && v.ok && tokens(v.text).some((w) => plume.said.has(w))) v.ok = false
      // déjà validé : un mot vert le reste
      if (v.ok) {
        p.ok.add(v.index)
        p.retry.delete(v.index)
      } else if (!inAdvice) p.retry.add(v.index)
    }
    const heardText = [...googleHeard.current.values()].join(' ') || heardNow
    googleHeard.current.clear()
    googleAt.current.clear()
    if (!heardText) setGoogle('rien écrit pour ce morceau')
    if (heardText) {
      const o = orderCheck(items[i].text, heardText)
      setGoogle(
        `« ${heardText} »` +
          (o.extra.length ? ` · ajouté ou répété : ${o.extra.join(', ')}` : '') +
          (o.swapped.length ? ` · pas à sa place : ${o.swapped.join(', ')}` : ''),
      )
    }
    const sought = sentenceTarget(items[i].text)!
      .words.slice(from, to)
      .map((w) => w.text)
      .join(' ')
    setLast(
      `cherché : « ${sought} »${heardNow ? ' (guidé par le navigateur)' : ranges.length > 1 ? ` (meilleure de ${ranges.length} parties essayées)` : ''} · ${sentenceDiag(fresh)}`,
    )
    showStates()
    const n = sentenceTarget(items[i].text)?.words.length ?? 0
    if (n && p.ok.size >= n) return success()
    if (inAdvice) return armNudge()
    if (noteNoise(fresh.length > 0 && fresh.every((v) => v.omitted))) return
    if (fresh.some((v) => !v.ok) && miss()) return
    if (fresh.some((v) => !v.ok)) setMood('encourage')
    armNudge()
    // Conseil sur le premier mot refusé dont l'erreur est reconnue.
    for (const v of fresh) if (!v.ok && advise(v.fault, 'le mot souligné en orange')) break
  }

  const segmentRef = useRef(onSegment)
  segmentRef.current = onSegment

  /** Plume lit l'élément : c'est une aide (compte pour les étoiles). */
  const help = () => {
    if (st.current.busy) return
    const h = Object.assign([...helped], { [index]: true })
    helpedRef.current = h
    setHelped(h)
    st.current.nudged = true
    clearTimeout(nudgeTimer.current)
    setMood('smile')
    const t = item.text
    setText(t)
    // Plume dit l'élément lui-même : le micro n'écoute jamais pendant ce temps (model).
    sayParts(
      [
        { text: t, rate: sentences ? 0.85 : 0.75 },
        { pause: 300 },
        { text: micOn ? 'À toi !' : 'À toi ! Puis touche le bouton vert.' },
      ],
      { model: true },
    )
  }

  const restart = () => {
    noisy.current = { recent: [], told: false }
    over.current = false
    queue.current = []
    st.current = {
      ...st.current,
      index: 0,
      busy: false,
      found: new Set(),
      warned: new Set(),
      refused: new Set(),
      nudged: false,
    }
    advice.current.reset()
    resetSentence()
    missRef.current = 0
    setMisses(0)
    setIndex(0)
    setHelped([])
    setDone([])
    setFound(new Set())
    setEnd(null)
    setMood('smile')
    setText(sayText(introLine(micOn ? 'readingIntroWords' : 'readingIntroNoMic')))
  }

  const micLabel =
    mic === 'denied'
      ? 'Micro refusé par le navigateur'
      : mic === 'unsupported'
        ? 'Micro non disponible sur cet appareil'
        : micOn && mic === 'tap'
          ? 'Touche pour que Plume t’écoute'
          : micOn
            ? 'Couper le micro'
            : 'Allumer le micro'
  const micBroken = mic === 'denied' || mic === 'unsupported'
  // Diagnostic du micro (adulte), rafraîchi deux fois par seconde.
  const [diag, setDiag] = useState('')
  useEffect(() => {
    if (!micOn || end) return
    const t = setInterval(() => setDiag(micDiagText()), 500)
    return () => clearInterval(t)
  }, [micOn, end])
  // Son coupé par le téléphone : n'importe quel toucher sur l'écran le rouvre.
  useEffect(() => {
    if (mic !== 'tap') return
    const h = () => listener.current?.tap()
    document.addEventListener('pointerdown', h)
    return () => document.removeEventListener('pointerdown', h)
  }, [mic])
  /** Micro de nouveau autorisé : les écoutes repartent. */
  const retryMic = () => {
    listener.current?.tap()
    googleDown.current = false
    googleListener.current?.tap()
  }

  return (
    <main className="screen play-screen reading-screen">
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: 'map' })}>
          <HomeIcon size={34} />
        </Btn>
        <div className="reading-head">
          {/* Repère du cahier et consigne, pour l'adulte */}
          <span className="reading-ref">{lectureRef(l)}</span>
          <span className="reading-title">{l.title}</span>
          <div className="fs-progress" aria-label={`${index + 1} sur ${items.length}`}>
            <span
              style={{
                width: `${(100 * done.filter(Boolean).length) / items.length}%`,
              }}
            />
          </div>
        </div>
        <div className="top-actions">
          <FullscreenBtn discreet />
        </div>
      </header>

      <PlumeSays mood={mood} text={text} size={96} bounceKey={bounce} compact />

      <section ref={cardRef} className={`reading-card ${ok ? 'ok' : ''} ${sentences ? 'sentence' : ''}`} aria-live="polite">
        {micOn && <AnalysisWand card={cardRef} seek={seek} />}
        {sentences && sentenceTarget(item.text) ? (
          <p className="reading-sentence">
            {sentenceParts(item.text).map((part, k) => (
              <span
                key={k}
                data-w={part.word}
                className={
                  part.word === undefined
                    ? ''
                    : ({ ok: 'heard', heard: 'pending', retry: 'retry', todo: '' } as const)[wordStates[part.word] ?? 'todo']
                }
              >
                {part.text}
              </span>
            ))}
          </p>
        ) : sentences ? (
          <p className="reading-sentence">
            {sentenceWords(item.text, true).map((w, i) => (
              <span key={i} className={found.has(i) ? 'heard' : ''}>
                {w.text}{' '}
              </span>
            ))}
          </p>
        ) : (
          <span className="reading-word">{withAffix(item.text, item.label)}</span>
        )}
      </section>

      {micOn && mic === 'denied' && <MicHelp onAllowed={retryMic} />}

      <div className="reading-actions">
        <Btn label="Écouter Plume le lire" variant="primary" size="lg" onClick={help} silent>
          <SpeakerIcon size={44} />
        </Btn>
        <button
          type="button"
          className={`mic-chip ${micBroken ? 'broken' : micOn ? mic : 'off'}`}
          aria-label={micLabel}
          title={micLabel}
          onClick={() => {
            if (mic === 'denied') return retryMic()
            if (micBroken) return
            if (micOn && mic === 'tap') listener.current?.tap()
            else updateSettings({ micOn: !micOn })
          }}
        >
          <MicIcon size={34} off={!micOn || micBroken} />
        </button>
        {(!micOn || micBroken || pStatus.state === 'error' || misses >= MISSES_FOR_SKIP) && (
          <Btn label="J’ai lu, on passe à la suite" variant="ok" size="lg" onClick={() => success()}>
            <CheckIcon size={44} />
          </Btn>
        )}
      </div>

      {micOn && (
        // Pour l'adulte : état du moteur expérimental et dernier score (jamais lu à l'enfant).
        <p className="engine-info">
          Pronunciada :{' '}
          {mic === 'denied'
            ? 'le micro est refusé par le navigateur. Le bouton vert permet de continuer.'
            : mic === 'unsupported'
              ? 'pas de micro disponible ici. Le bouton vert permet de continuer.'
              : pStatus.state === 'ready'
                ? sentences
                  ? `${analyzing ? 'analyse… ' : ''}${wordStates.filter((w) => w === 'ok').length}/${
                      sentenceTarget(item.text)?.words.length ?? 0
                    } mots validés${last ? ` · ${last}` : ''} (seuil ${Math.round(threshold * 100)} %${
                      lastAnalysisMs() ? `, dernière analyse ${lastAnalysisMs()} ms` : ''
                    })`
                  : last === null
                    ? `prêt, j’écoute.${prevLast ? ` · avant : ${prevLast}` : ''}`
                    : `${last} (seuil ${Math.round(threshold * 100)} %${lastAnalysisMs() ? `, analyse ${lastAnalysisMs()} ms` : ''})${prevLast ? ` · avant : ${prevLast}` : ''}`
                : pStatus.state === 'loading'
                  ? `chargement du modèle… ${pStatus.percent} % (une seule fois, environ 70 Mo)`
                  : pStatus.state === 'error'
                    ? `${pStatus.message} Le bouton vert permet de continuer.`
                    : 'en attente.'}
          {sentences && google && <span className="eng-google">Navigateur : {google}</span>}
          {diag && <span className="eng-google">{diag}</span>}
        </p>
      )}

      <Board l={l} index={index} done={done} />

      {end && !chest && (
        <Overlay>
          {end.stars >= 2 && <Confetti count={end.stars === 3 ? 40 : 24} />}
          <Plume mood="joy" size={150} bounceKey="end" />
          <div className="result-stars">
            <Stars count={end.stars} size={64} />
          </div>
          <div className="gem-win small">
            <GemIcon size={44} />
            <span>+{end.gems}</span>
          </div>
          <HeartWin n={end.hearts} full={end.heartsFull} />
          {pending > 0 && (
            <div className="overlay-actions">
              <Btn
                label={pending > 1 ? 'Ouvrir les coffres' : 'Ouvrir le coffre'}
                variant="accent"
                size="xl"
                className="chest-btn"
                onClick={() => setChest(true)}
              >
                <ChestIcon size={64} />
                {pending > 1 && <span className="badge-count">{pending}</span>}
              </Btn>
            </div>
          )}
          <div className="overlay-actions">
            <Btn label="Retour à la carte" size="lg" onClick={() => go({ name: 'map' })}>
              <HomeIcon size={40} />
            </Btn>
            <Btn label="Relire" size="lg" variant="primary" onClick={restart}>
              <span className="replay-icon">↻</span>
            </Btn>
          </div>
        </Overlay>
      )}
      {chest && <ChestModal onClose={() => setChest(false)} />}
    </main>
  )
}

/** Mot avec la partie commune colorée (« im-poli », « heur-eux »). */
function withAffix(word: string, label?: string): ReactNode {
  if (!label) return word
  const core = label.replace(/-/g, '')
  if (label.endsWith('-') && word.startsWith(core))
    return (
      <>
        <b className="affix">{core}</b>
        {word.slice(core.length)}
      </>
    )
  if (label.startsWith('-') && word.endsWith(core))
    return (
      <>
        {word.slice(0, word.length - core.length)}
        <b className="affix">{core}</b>
      </>
    )
  return word
}

/**
 * Un mot du tableau ne passe jamais à la ligne : si le plus long ne tient pas
 * dans sa case (téléphone étroit), toute la grille prend une police un peu plus
 * petite, la même pour toutes les cases.
 */
function useFitBoard(l: Lecture) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const board = ref.current
    if (!board || l.kind === 'phrases') return
    const fit = () => {
      board.style.removeProperty('--board-scale')
      let scale = 1
      board.querySelectorAll<HTMLElement>('.board-cell').forEach((c) => {
        const t = c.querySelector<HTMLElement>('.cell-text')
        if (!t) return
        const cs = getComputedStyle(c)
        const room = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 1
        const need = t.getBoundingClientRect().width
        if (need > room && need > 0) scale = Math.min(scale, room / need)
      })
      if (scale < 1) board.style.setProperty('--board-scale', String(Math.max(0.5, scale * 0.98)))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(board)
    document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [l])
  return ref
}

/** Le tableau du cahier, en petit : ce qui est lu en vert, l'élément en cours entouré. */
function Board({ l, index, done }: { l: Lecture; index: number; done: boolean[] }) {
  const ref = useFitBoard(l)
  let k = 0
  const cell = (text: string, label?: string) => {
    const i = k++
    return (
      <span key={i} className={`board-cell${done[i] ? ' done' : ''}${i === index ? ' current' : ''}`}>
        <span className="cell-text">{withAffix(text, label)}</span>
      </span>
    )
  }
  if (l.kind === 'phrases')
    return (
      <div ref={ref} className="reading-board phrases" aria-hidden="true">
        {l.rows.map((r) => cell(r.items[0]))}
      </div>
    )
  if (l.kind === 'paires')
    return (
      <div ref={ref} className="reading-board pairs" aria-hidden="true">
        {l.rows.map((r, ri) => (
          <span key={ri} className="board-pair">
            {r.items.map((t) => cell(t))}
          </span>
        ))}
      </div>
    )
  return (
    <div ref={ref} className="reading-board" aria-hidden="true">
      {l.rows.map((r, ri) => (
        <div key={ri} className="board-row">
          {r.label && <span className="board-label">{r.label}</span>}
          {r.items.map((t) => cell(t, r.label))}
        </div>
      ))}
    </div>
  )
}
