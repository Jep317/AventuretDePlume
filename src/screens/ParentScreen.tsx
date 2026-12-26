import { useMemo, useRef, useState } from 'react'
import { HarvestTab } from './HarvestTab'
import { LONGUEURS, passedDictations, startOf, versionFor, type ReglageTextes, type VersionLue } from '../adventure/socle/palier'
import { activityLabel, kindOf } from '../map/activities'
import { LECTURES, lectureRef } from '../data/lectures'
import { ALL_KEYS as ALL_ITEM_KEYS, ITEMS } from '../data/wardrobe'
import type { Go } from '../App'
import { say, sayText, sayWord, speechSupported, stopSpeaking, useFrenchVoices } from '../audio/voice'
import { BADGES } from '../data/rewards'
import { difficulty, MASTERY_MAX } from '../engine/scoring'
import { chars } from '../engine/spelling'
import type { Dictee, Hint, Word } from '../engine/types'
import { ALL_KEYS } from '../components/Keyboard'
import { HomeIcon } from '../components/Icons'
import { Btn } from '../components/ui'
import { PLACES, placeOf, type PlaceId } from '../components/Places'
import {
  deleteDictee,
  getState,
  progressOf,
  resetAll,
  resetDictee,
  saveDictee,
  statsOf,
  unreadableSaves,
  updateSettings,
  useSave,
} from '../state/store'
import { readFullSave, restartStory, restoreSave, startedStories, writeSaveFile } from '../state/saveFile'

type Tab = 'progress' | 'dictees' | 'voice' | 'sons' | 'data'

/** Espace parent : protégé par une petite multiplication, inaccessible à un enfant de CE1. */
export function ParentScreen({ go }: { go: Go }) {
  const [ok, setOk] = useState(false)
  const [tab, setTab] = useState<Tab>('progress')
  if (!ok) return <Gate onOk={() => setOk(true)} onCancel={() => go({ name: 'map' })} />
  return (
    <main className="screen parent-screen">
      <header className="parent-header">
        <Btn label="Retour au jeu" onClick={() => go({ name: 'map' })}>
          <HomeIcon size={30} />
        </Btn>
        <h1>Espace parent</h1>
      </header>
      <nav className="tabs">
        {(
          [
            ['progress', 'Progrès'],
            ['dictees', 'Dictées'],
            ['voice', 'Voix et affichage'],
            ['sons', 'Sons de lecture'],
            ['data', 'Sauvegarde'],
          ] as [Tab, string][]
        ).map(([t, l]) => (
          <button key={t} type="button" className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {l}
          </button>
        ))}
      </nav>
      <div className="parent-body">
        {tab === 'progress' && <ProgressTab />}
        {tab === 'dictees' && <DicteesTab />}
        {tab === 'voice' && <VoiceTab />}
        {tab === 'sons' && <HarvestTab />}
        {tab === 'data' && <DataTab />}
      </div>
    </main>
  )
}

function Gate({ onOk, onCancel }: { onOk: () => void; onCancel: () => void }) {
  const [q] = useState(() => {
    const a = 6 + Math.floor(Math.random() * 4)
    const b = 6 + Math.floor(Math.random() * 4)
    return { a, b }
  })
  const [v, setV] = useState('')
  const [err, setErr] = useState(false)
  return (
    <main className="screen parent-screen gate">
      <form
        className="gate-card"
        onSubmit={(e) => {
          e.preventDefault()
          if (Number(v) === q.a * q.b) onOk()
          else {
            setErr(true)
            setV('')
          }
        }}
      >
        <h1>Espace parent</h1>
        <p>Pour entrer, répondez à la question :</p>
        <label className="gate-q">
          {q.a} × {q.b} =
          <input autoFocus inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ''))} aria-label="Réponse" />
        </label>
        {err && <p className="error-text">Ce n’est pas la bonne réponse.</p>}
        <div className="row">
          <button type="button" className="pbtn" onClick={onCancel}>
            Retour au jeu
          </button>
          <button type="submit" className="pbtn primary">
            Entrer
          </button>
        </div>
      </form>
    </main>
  )
}

// ─── Progrès ───────────────────────────────────────────────────────
function ProgressTab() {
  const s = useSave((x) => x)
  const all = s.dictees.flatMap((d) => d.words.map((w) => ({ d, w, st: statsOf(progressOf(s, d.id), w.id) })))
  const hard = all.filter((x) => x.st.attempts > 0 && difficulty(x.st) >= 0.45).sort((a, b) => difficulty(b.st) - difficulty(a.st))
  return (
    <div className="ptab">
      <section className="pcard">
        <h2>Vue d’ensemble</h2>
        <p>
          Mots réussis : <b>{s.totals.solved}</b> · dont sans erreur : <b>{s.totals.perfects}</b> · gemmes : <b>{s.gems}</b> · badges :{' '}
          <b>
            {s.badges.length}/{BADGES.length}
          </b>{' '}
          · vestiaire :{' '}
          <b>
            {new Set(s.owned.map((k) => k.split(':')[0])).size}/{ITEMS.length}
          </b>{' '}
          objets,{' '}
          <b>
            {s.owned.length}/{ALL_ITEM_KEYS.length}
          </b>{' '}
          couleurs
        </p>
      </section>
      <section className="pcard">
        <h2>Mots difficiles</h2>
        {hard.length === 0 ? (
          <p className="muted">Aucun mot ne pose de difficulté particulière pour l’instant.</p>
        ) : (
          <ul className="hard-list">
            {hard.slice(0, 10).map(({ d, w, st }) => (
              <li key={d.id + w.id}>
                <b>{w.text}</b> (dictée {d.number}) : {st.errors} erreur{st.errors > 1 ? 's' : ''} en {st.attempts} essai
                {st.attempts > 1 ? 's' : ''}
                {lastWrong(st) && (
                  <>
                    {' '}
                    · dernière erreur : <i>{lastWrong(st)}</i>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {s.dictees.map((d) => {
        const p = progressOf(s, d.id)
        return (
          <section className="pcard" key={d.id}>
            <h2>{kindOf(d) === 'liste' ? `${activityLabel(d)} (dictée n°${d.number})` : `Dictée n°${d.number} — ${d.title}`}</h2>
            <p>
              Jauge : <b>{Math.round(p.gauge)} %</b> · Défi {p.challengeUnlocked ? 'débloqué' : 'verrouillé'} · Meilleur résultat :{' '}
              <b>{'★'.repeat(p.bestStars) || '—'}</b>
              {p.blueStar ? ' + étoile bleue' : ''} · Défis joués : {p.challengesDone}
              {p.dictationsDone ? ` · Grandes dictées : ${p.dictationsDone}` : ''}
            </p>
            <table className="ptable">
              <thead>
                <tr>
                  <th>Mot</th>
                  <th>Maîtrise</th>
                  <th>Réussis / essais</th>
                  <th>Sans erreur</th>
                  <th>Erreurs</th>
                  <th>Dernière erreur</th>
                </tr>
              </thead>
              <tbody>
                {d.words.map((w) => {
                  const st = statsOf(p, w.id)
                  return (
                    <tr key={w.id}>
                      <td>
                        <b>{w.text}</b>
                      </td>
                      <td>
                        <meter min={0} max={MASTERY_MAX} value={st.mastery} /> {st.mastery}/{MASTERY_MAX}
                      </td>
                      <td>
                        {st.successes} / {st.attempts}
                      </td>
                      <td>{st.perfects}</td>
                      <td>{st.errors}</td>
                      <td>
                        <i>{lastWrong(st) ?? ''}</i>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <button
              type="button"
              className="pbtn danger"
              onClick={() => confirm(`Remettre à zéro la progression de la dictée n°${d.number} ?`) && resetDictee(d.id)}
            >
              Réinitialiser cette dictée
            </button>
          </section>
        )
      })}
      <section className="pcard">
        <h2>Lecture à voix haute</h2>
        <p>Étoiles : 3 si l’enfant a presque tout lu seul, moins s’il a souvent demandé à Plume de lire.</p>
        <ul className="plist">
          {LECTURES.map((l) => {
            const p = progressOf(s, l.id)
            return (
              <li key={l.id}>
                <b>{lectureRef(l)}</b> — {l.title} :{' '}
                {p.challengesDone ? `${'★'.repeat(p.bestStars)} (lu ${p.challengesDone} fois)` : 'pas encore lu'}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function lastWrong(st: { history: { wrong?: string }[] }) {
  for (let i = st.history.length - 1; i >= 0; i--) if (st.history[i].wrong) return st.history[i].wrong
  return undefined
}

// ─── Dictées ───────────────────────────────────────────────────────
function DicteesTab() {
  const dictees = useSave((s) => s.dictees)
  const [editing, setEditing] = useState<Dictee | null>(null)
  if (editing) return <DicteeEditor initial={editing} onDone={() => setEditing(null)} />
  const nextNum = Math.max(0, ...dictees.map((d) => d.number)) + 1
  return (
    <div className="ptab">
      <section className="pcard">
        <h2>Dictées</h2>
        <p className="muted">
          Les dictées ajoutées ici apparaissent sur la carte, dans l’ordre de leur numéro. Le jeu n’affiche jamais l’orthographe d’un mot
          avant qu’il soit trouvé.
        </p>
        <ul className="dictee-list">
          {dictees.map((d) => (
            <li key={d.id}>
              <span>
                <b>n°{d.number}</b> — {kindOf(d) === 'liste' ? `${d.title} (branche)` : d.title}{' '}
                <span className="muted">({d.words.map((w) => w.text).join(', ')})</span>
              </span>
              <span className="row">
                <button type="button" className="pbtn" onClick={() => setEditing(structuredClone(d))}>
                  Modifier
                </button>
                <button
                  type="button"
                  className="pbtn danger"
                  onClick={() => confirm(`Supprimer la dictée n°${d.number} et sa progression ?`) && deleteDictee(d.id)}
                >
                  Supprimer
                </button>
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="pbtn primary"
          onClick={() => setEditing({ id: `d${Date.now().toString(36)}`, number: nextNum, title: '', words: [] })}
        >
          + Ajouter une dictée
        </button>
      </section>
    </div>
  )
}

const hintsToText = (h?: Hint[]) => (h ?? []).map((x) => (x.speech ? `${x.text} | ${x.speech}` : x.text)).join('\n')
const textToHints = (s: string): Hint[] =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [text, speech] = l.split('|').map((x) => x.trim())
      return speech ? { text, speech } : { text }
    })

function slug(s: string) {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'mot'
  )
}

type DraftWord = { id: string; text: string; sentence: string; say: string; hints: string; plural: boolean; wasPlural: boolean }

function DicteeEditor({ initial, onDone }: { initial: Dictee; onDone: () => void }) {
  const [number, setNumber] = useState(String(initial.number))
  const [title, setTitle] = useState(initial.title)
  const [titleSpeech, setTitleSpeech] = useState(initial.titleSpeech ?? '')
  const [text, setText] = useState(initial.text ?? '')
  const [place, setPlace] = useState<PlaceId>(() =>
    placeOf(
      initial,
      getState().dictees.findIndex((x) => x.id === initial.id),
    ),
  )
  const [words, setWords] = useState<DraftWord[]>(() =>
    initial.words.map((w) => ({
      id: w.id, text: w.text, sentence: w.sentence ?? '', say: w.say ?? '', hints: hintsToText(w.hints),
      plural: w.plural === true, wasPlural: w.plural === true,
    })),
  )
  const [quick, setQuick] = useState('')

  const problems = useMemo(() => {
    const p: string[] = []
    if (!Number(number)) p.push('Indiquez un numéro de dictée.')
    if (!title.trim()) p.push('Indiquez un titre (par exemple « Son [k] »).')
    if (words.length === 0) p.push('Ajoutez au moins un mot.')
    words.forEach((w, i) => {
      const t = w.text.trim()
      if (!t) p.push(`Le mot n°${i + 1} est vide.`)
      const bad = chars(t).filter((c) => !ALL_KEYS.has(c))
      if (bad.length) p.push(`« ${t} » contient des caractères absents du clavier : ${[...new Set(bad)].join(' ')}`)
    })
    return p
  }, [number, title, words])

  const upd = (i: number, patch: Partial<DraftWord>) => setWords((ws) => ws.map((w, k) => (k === i ? { ...w, ...patch } : w)))

  const toWord = (w: DraftWord, used: Set<string>): Word => {
    let id = w.id || slug(w.text)
    while (used.has(id)) id += '-2'
    used.add(id)
    const out: Word = { id, text: w.text.trim().toLocaleLowerCase('fr-FR') }
    if (w.sentence.trim()) out.sentence = w.sentence.trim()
    if (w.say.trim()) out.say = w.say.trim()
    const h = textToHints(w.hints)
    if (h.length) out.hints = h
    // Décoché alors qu'il était coché : on garde « false » pour qu'une mise à jour du jeu ne le recoche pas.
    if (w.plural) out.plural = true
    else if (w.wasPlural) out.plural = false
    return out
  }

  const save = () => {
    const used = new Set<string>()
    const d: Dictee = {
      ...initial,
      number: Number(number),
      title: title.trim(),
      words: words.map((w) => toWord(w, used)),
      place,
    }
    if (titleSpeech.trim()) d.titleSpeech = titleSpeech.trim()
    else delete d.titleSpeech
    if (text.trim()) d.text = text.trim()
    else delete d.text
    saveDictee(d)
    onDone()
  }

  const addQuick = () => {
    const list = quick
      .split(/[,;\n–—]+/)
      .map((x) => x.trim())
      .filter(Boolean)
    setWords((ws) => [...ws, ...list.map((t) => ({ id: '', text: t, sentence: '', say: '', hints: '', plural: false, wasPlural: false }))])
    setQuick('')
  }

  return (
    <div className="ptab">
      <section className="pcard editor">
        <h2>{initial.words.length ? `Modifier la dictée n°${initial.number}` : 'Nouvelle dictée'}</h2>
        <div className="grid2">
          <label>
            Numéro
            <input inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label>
            Titre affiché
            <input value={title} placeholder="Son [k]" onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Titre prononcé (facultatif)
            <input value={titleSpeech} placeholder="le son « keu »" onChange={(e) => setTitleSpeech(e.target.value)} />
          </label>
          <label>
            Lieu sur la carte
            <select value={place} onChange={(e) => setPlace(e.target.value as PlaceId)}>
              {(Object.keys(PLACES) as PlaceId[]).map((k) => (
                <option key={k} value={k}>
                  {PLACES[k].name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Texte de la dictée complète (facultatif). Mettez entre [crochets] ce que l’enfant écrit seul (les parties grisées de la feuille) :
          la « grande dictée » et son étoile bleue s’ouvrent alors après le défi.
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="[Un garçon arrive] à l’école [avec son ballon]."
          />
        </label>

        <h3>Mots</h3>
        <p className="muted">
          Écrivez les mots en minuscules, avec leurs accents. Les apostrophes, traits d’union et espaces sont acceptés (une touche espace
          apparaît alors sur le clavier). La <b>phrase d’exemple</b> est lue après le mot pour éviter les confusions (« quand » / « camp »).
          Les <b>indices</b> sont donnés à partir de la 3ᵉ erreur, un par ligne, du plus léger au plus explicite ; pour une version orale
          différente, ajoutez-la après une barre : <code>texte affiché | texte prononcé</code>. Sans indice, Plume fait réécouter le mot
          lentement puis révèle les lettres une à une.
        </p>
        {words.map((w, i) => (
          <div className="word-edit" key={i}>
            <div className="grid2">
              <label>
                Mot n°{i + 1}
                <input value={w.text} onChange={(e) => upd(i, { text: e.target.value })} />
              </label>
              <label>
                Phrase d’exemple
                <input value={w.sentence} onChange={(e) => upd(i, { sentence: e.target.value })} />
              </label>
              <label>
                Prononciation spéciale (facultatif)
                <input value={w.say} placeholder="si la voix lit mal le mot" onChange={(e) => upd(i, { say: e.target.value })} />
              </label>
            </div>
            <label>
              Indices (un par ligne)
              <textarea rows={2} value={w.hints} onChange={(e) => upd(i, { hints: e.target.value })} />
            </label>
            <Toggle checked={w.plural} onChange={(v) => upd(i, { plural: v })}>
              Mot déjà au pluriel (Plume le dit à l’enfant)
            </Toggle>
            <div className="row">
              <button
                type="button"
                className="pbtn"
                onClick={() => sayWord({ id: 'test', text: w.text, sentence: w.sentence || undefined, say: w.say || undefined, plural: w.plural })}
              >
                🔊 Écouter
              </button>
              {textToHints(w.hints).length > 0 && (
                <button
                  type="button"
                  className="pbtn"
                  onClick={() => {
                    const h = textToHints(w.hints)
                    sayText(h.map((x) => x.speech ?? x.text).join(' '))
                  }}
                >
                  🔊 Indices
                </button>
              )}
              <button type="button" className="pbtn" disabled={i === 0} onClick={() => setWords((ws) => swap(ws, i, i - 1))}>
                ↑
              </button>
              <button type="button" className="pbtn" disabled={i === words.length - 1} onClick={() => setWords((ws) => swap(ws, i, i + 1))}>
                ↓
              </button>
              <button type="button" className="pbtn danger" onClick={() => setWords((ws) => ws.filter((_, k) => k !== i))}>
                Retirer
              </button>
            </div>
          </div>
        ))}
        <div className="quick-add">
          <label>
            Ajout rapide (mots séparés par des virgules ou des tirets)
            <input value={quick} placeholder="chanter – chercher – chaud" onChange={(e) => setQuick(e.target.value)} />
          </label>
          <button type="button" className="pbtn" onClick={addQuick} disabled={!quick.trim()}>
            Ajouter
          </button>
          <button
            type="button"
            className="pbtn"
            onClick={() => setWords((ws) => [...ws, { id: '', text: '', sentence: '', say: '', hints: '', plural: false, wasPlural: false }])}
          >
            + Un mot
          </button>
        </div>
        {problems.length > 0 && (
          <ul className="error-text">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        <div className="row">
          <button
            type="button"
            className="pbtn"
            onClick={() => {
              stopSpeaking()
              onDone()
            }}
          >
            Annuler
          </button>
          <button type="button" className="pbtn primary" disabled={problems.length > 0} onClick={save}>
            Enregistrer
          </button>
        </div>
      </section>
    </div>
  )
}

function swap<T>(a: T[], i: number, j: number) {
  const b = a.slice()
  ;[b[i], b[j]] = [b[j], b[i]]
  return b
}

// ─── Voix et affichage ─────────────────────────────────────────────
function VoiceTab() {
  const settings = useSave((s) => s.settings)
  const voices = useFrenchVoices()
  const frFR = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === 'fr-fr')
  return (
    <div className="ptab">
      <section className="pcard">
        <h2>Voix de Plume</h2>
        {!speechSupported ? (
          <p className="warn">
            Ce navigateur ne permet pas la synthèse vocale. Le jeu a besoin de la voix : utilisez Chrome, Edge ou Safari récents.
          </p>
        ) : voices.length === 0 ? (
          <p className="warn">
            Aucune voix française n’est disponible sur cet appareil. Le jeu reste jouable mais Plume ne pourra pas parler en français.
            <br />
            Sous Windows : Paramètres › Heure et langue › Voix › ajouter une voix « Français (France) ». Sur Android : Paramètres › Synthèse
            vocale › moteur Google, langue française. Microsoft Edge propose aussi des voix naturelles en ligne.
          </p>
        ) : (
          <>
            {frFR.length === 0 && (
              <p className="warn">Aucune voix « français de France » trouvée ; une autre voix française est utilisée.</p>
            )}
            <label>
              Voix
              <select value={settings.voiceURI ?? ''} onChange={(e) => updateSettings({ voiceURI: e.target.value || null })}>
                <option value="">Automatique (meilleure voix française)</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <label>
          Vitesse de la voix : {settings.rate.toFixed(2)}
          <input
            type="range"
            min={0.6}
            max={1.2}
            step={0.05}
            value={settings.rate}
            onChange={(e) => updateSettings({ rate: Number(e.target.value) })}
          />
        </label>
        <label>
          Volume : {Math.round(settings.volume * 100)} %
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
          />
        </label>
        <button type="button" className="pbtn" onClick={() => say('voiceTest')}>
          🔊 Tester la voix
        </button>
      </section>
      <section className="pcard">
        <h2>Options</h2>
        <Toggle checked={settings.sayContext} onChange={(v) => updateSettings({ sayContext: v })}>
          Lire une phrase d’exemple après chaque mot
        </Toggle>
        <Toggle checked={settings.sayLetters} onChange={(v) => updateSettings({ sayLetters: v })}>
          Dire le nom de chaque lettre touchée
        </Toggle>
        <Toggle checked={settings.sfx} onChange={(v) => updateSettings({ sfx: v })}>
          Petits bruitages (la voix reste active)
        </Toggle>
        <Toggle checked={settings.showBubbles} onChange={(v) => updateSettings({ showBubbles: v })}>
          Afficher le texte des bulles de Plume
        </Toggle>
        <label>
          Disposition du clavier
          <select value={settings.layout} onChange={(e) => updateSettings({ layout: e.target.value as 'abc' | 'azerty' })}>
            <option value="abc">Ordre alphabétique (recommandé en CE1)</option>
            <option value="azerty">AZERTY (comme un ordinateur)</option>
          </select>
        </label>
      </section>
      <TextLength />
    </div>
  )
}

/** La longueur des textes à lire dans l'aventure : elle monte toute seule avec les dictées réussies, le parent peut la fixer. */
function TextLength() {
  const save = useSave((s) => s)
  const passed = passedDictations(save)
  const now = versionFor(passed)
  const name = (v: VersionLue) => LONGUEURS.find(([x]) => x === v)![1]
  const next = LONGUEURS.find(([v]) => startOf(v) > passed)
  return (
    <section className="pcard">
      <h2>Textes à lire dans l’aventure</h2>
      <label>
        Longueur des textes
        <select value={save.settings.textes} onChange={(e) => updateSettings({ textes: e.target.value as ReglageTextes })}>
          <option value="auto">Automatique (textes {name(now)} en ce moment)</option>
          {LONGUEURS.map(([v, nom]) => (
            <option key={v} value={v}>
              Toujours {nom}
            </option>
          ))}
        </select>
      </label>
      <p className="muted">
        En automatique, les textes s’allongent avec les dictées réussies (2 étoiles ou plus) : moyens à partir de {startOf('P3')} dictées,
        longs à partir de {startOf('P5')}. Déjà réussies : {passed}.{next && ` Encore ${startOf(next[0]) - passed} avant les textes ${next[1]}.`} Un
        texte déjà lu ne change plus.
      </p>
    </section>
  )
}

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

// ─── Sauvegarde ────────────────────────────────────────────────────
function DataTab() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const [unreadable] = useState(unreadableSaves)
  const [stories, setStories] = useState(startedStories)

  const download = (data: string, name: string) => {
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${name}-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsg({ ok: true, text: 'Fichier de sauvegarde téléchargé.' })
  }
  const exportJson = () => download(writeSaveFile(getState()), 'plume-sauvegarde')

  const importJson = async (f: File) => {
    try {
      const data = readFullSave(await f.text())
      const adventure = data.adventure
        ? 'Les parties de l’aventure seront remplacées aussi.'
        : 'Ce fichier ne contient pas l’aventure : celle de cet appareil sera gardée.'
      if (!confirm(`Remplacer les données actuelles par celles du fichier (${data.save.dictees.length} dictée(s)) ? ${adventure}`)) return
      restoreSave(data)
      setStories(startedStories())
      setMsg({ ok: true, text: 'Données importées.' })
    } catch (e) {
      setMsg({ ok: false, text: `Import impossible : ${(e as Error).message}` })
    }
  }

  return (
    <div className="ptab">
      <section className="pcard">
        <h2>Sauvegarde</h2>
        <p className="muted">
          La progression est enregistrée automatiquement dans ce navigateur, sur cet appareil. Pour la transférer sur un autre appareil ou
          la mettre à l’abri, exportez-la en fichier JSON. Le fichier contient aussi l’aventure de chaque mascotte.
        </p>
        <div className="row">
          <button type="button" className="pbtn primary" onClick={exportJson}>
            Exporter (JSON)
          </button>
          <button type="button" className="pbtn" onClick={() => fileRef.current?.click()}>
            Importer un fichier…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importJson(f)
              e.target.value = ''
            }}
          />
        </div>
        {msg && <p className={msg.ok ? 'ok-text' : 'error-text'}>{msg.text}</p>}
      </section>
      {unreadable.length > 0 && (
        <section className="pcard">
          <h2>Ancienne sauvegarde abîmée</h2>
          <p className="muted">
            Le jeu n’a pas réussi à lire une ancienne sauvegarde et a commencé une nouvelle partie. L’ancienne n’est pas perdue : elle est
            gardée ici telle quelle. Téléchargez-la pour la faire réparer.
          </p>
          <div className="row">
            {unreadable.map((text, i) => (
              <button key={i} type="button" className="pbtn" onClick={() => download(text, `plume-sauvegarde-abimee-${i + 1}`)}>
                Télécharger l’ancienne sauvegarde{unreadable.length > 1 ? ` n° ${i + 1}` : ''}
              </button>
            ))}
          </div>
        </section>
      )}
      {stories.length > 0 && (
        <section className="pcard">
          <h2>Recommencer l’aventure</h2>
          <p className="muted">
            Chaque mascotte a sa propre histoire. La recommencer la remet au tout début ; les gemmes, les accessoires, les petits jeux et les
            dictées sont gardés.
          </p>
          <div className="row">
            {stories.map(({ key, name }) => (
              <button
                key={key}
                type="button"
                className="pbtn danger"
                onClick={() => {
                  if (!confirm(`Recommencer l’aventure de ${name} depuis le début ? Sa partie en cours sera perdue.`)) return
                  restartStory(key)
                  setStories(startedStories())
                }}
              >
                Recommencer avec {name}
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="pcard">
        <h2>Réinitialiser</h2>
        <div className="row">
          <button
            type="button"
            className="pbtn danger"
            onClick={() =>
              confirm('Effacer toute la progression (gemmes, étoiles, badges, accessoires) en gardant les dictées ?') && resetAll(true)
            }
          >
            Effacer la progression
          </button>
          <button
            type="button"
            className="pbtn danger"
            onClick={() => confirm('Tout effacer, y compris les dictées ajoutées ?') && resetAll(false)}
          >
            Tout effacer
          </button>
        </div>
      </section>
    </div>
  )
}
