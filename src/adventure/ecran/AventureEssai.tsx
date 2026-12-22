import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { FullscreenBtn } from '../../components/ui'
import { COMPANION_BY_ID } from '../../data/companions'
import { getState } from '../../state/store'
import { COURRIER_D_ESSAI, trialMailOf } from '../courrier/essai'
import { DU_JOUR, mailId, mailStatus } from '../courrier/fiches'
import { begin, leave, step, waiting, type Attente } from '../noyau/actions'
import { indexOf } from '../noyau/etat'
import { casesOf, expectedCase, issueAt, type Geste } from '../noyau/gestes'
import { sceneOf, type Scene } from '../noyau/scene'
import { dictatedWord, textToShow } from '../noyau/textes'
import type { Action, Case, Ecriture, Etat, Issue, Recompense } from '../noyau/types'
import { aidAfter, type Aide } from '../noyau/voix'
import { compareLetters, cutText, isWord } from '../socle/aides'
import { dictableWords, type Surete } from '../socle/dictables'
import type { ReglagePalier } from '../socle/palier'
import { Dictation } from './Dictee'
import { besideStorage, ESSAI_COURRIER, HISTOIRE as H, jumpTo, jumpToMoment, keep, openSession, restartSession, type Seance } from './partie'
import { hasTableau, Tableau, type Rendu } from './tableaux'
import { hush, setVoice, speak, voiceOf, VOIX_DEPART } from './voix'
import './ecran.css'

/**
 * Écran d'essai de l'aventure, en formes neutres : des cadres et des
 * étiquettes, aucun décor ni personnage dessiné (le dessin viendra avec les
 * directions de Jérémie). Il montre ce que le moteur donne et lui renvoie ce
 * que l'enfant touche ; il ne décide jamais si un geste est juste.
 */

const ix = indexOf(H)
/** L'essai du courrier a sa propre sauvegarde d'essai : il ne se mélange pas avec l'essai du prologue. */
const STOCKAGE = ESSAI_COURRIER && typeof localStorage !== 'undefined' ? besideStorage(localStorage, '.courrier') : localStorage
const today = () => new Date().toISOString().slice(0, 10)
const seed = () => Math.floor(Math.random() * 2 ** 31)

/** Essai d'un tableau : l'aperçu construit avec VITE_ADVENTURE_PREVIEW=poste (ou ouvert avec #poste) s'ouvre dans la poste. */
const DIRECT = import.meta.env.VITE_ADVENTURE_PREVIEW === 'poste' || (typeof location !== 'undefined' && location.hash === '#poste') ? 'village.poste' : null
const direct = (s: Seance) => (DIRECT && s.etat.lieu !== DIRECT ? jumpTo(STOCKAGE, s, seed(), DIRECT) : s)
/** Essai d'un moment : ouvert avec #colis, l'aperçu commence au colis de Milo (la dictée de Barnabé). */
const MOMENT_DIRECT = typeof location !== 'undefined' && location.hash === '#colis' ? 'colis-de-milo' : null

/** Nom lisible d'un identifiant des fiches, faute de nom écrit : « village.poste » → « poste ». */
const plain = (id: string) => (id.split('.').pop() ?? id).replace(/-/g, ' ')
const nameOf = (id: string) => ix.personnages.get(id)?.nom ?? ix.objets.get(id)?.nom ?? plain(id)
const fontOf = (e: Ecriture | undefined) => (e === 'attachee' ? 'av-attachee' : 'av-imprimerie')

/** Tout ce qu'une récompense apporte, dit en clair : gemmes, coffres, objets. */
const prize = (r: Recompense) => [r.gemmes ? `${r.gemmes} gemmes` : '', r.coffres ? (r.coffres > 1 ? `${r.coffres} coffres` : 'un coffre') : '', ...(r.objets ?? []).map(nameOf)].filter(Boolean).join(', ') || plain(r.id)

const NOM_AIDE: Record<Aide, string> = { situer: 'situer', comparer: 'comparer', decouper: 'découper en syllabes', 'lire-ensemble': 'lire ensemble' }

/**
 * Ce que le jeu habituel apporte, en lecture seule : le compagnon, les étoiles, et les mots à dicter
 * (ceux des dictées réussies à deux étoiles, les moins sûrs d'abord).
 * `motsDEssai` : pour l'outil du parent, si l'enfant n'a encore aucun mot, ceux de la première dictée.
 */
function player(reglage: ReglagePalier, motsDEssai = false) {
  const s = getState()
  const etoiles = Object.fromEntries(Object.entries(s.progress).map(([id, p]) => [id, p.bestStars]))
  const surete: Surete = Object.fromEntries(Object.entries(s.progress).map(([id, p]) => [id, Object.fromEntries(Object.entries(p.words).map(([w, x]) => [w, x.mastery]))]))
  const graine = [...s.companion].reduce((n, c) => n + c.charCodeAt(0), 0)
  // Dans l'essai du courrier, tout doit pouvoir arriver : les dictées du courrier d'essai comptent pour deux étoiles au moins.
  if (ESSAI_COURRIER) return { compagnon: s.companion, etoiles, reglage, ...trialMailOf(s.dictees, etoiles, surete, graine) }
  let dictables = dictableWords(s.dictees, etoiles, surete, graine)
  if (motsDEssai && dictables.length === 0 && s.dictees[0]) dictables = dictableWords(s.dictees, { [s.dictees[0].id]: 2 }, {}, graine)
  return { compagnon: s.companion, etoiles, reglage, dictables }
}

/** L'essai du courrier commence à la poste, sacoche reçue, devant le courrier du jour (une partie déjà commencée se reprend). */
function mailTrial(reglage: ReglagePalier, neuve = false): Seance {
  const s = openSession(STOCKAGE, player(reglage), seed())
  return neuve || !s.etat.sacoche.includes('sacoche') ? jumpToMoment(STOCKAGE, s, seed(), DU_JOUR) : s
}

interface Retour {
  montre?: string
  dit?: { qui: string; texte: string }
  /** Une réplique qui reste à écrire. */
  aEcrire?: string
}

export default function AventureEssai() {
  const [reglage, setReglage] = useState<ReglagePalier>('auto')
  const [seance, setSeance] = useState<Seance>(() =>
    ESSAI_COURRIER
      ? mailTrial('auto')
      : MOMENT_DIRECT
        ? jumpToMoment(STOCKAGE, openSession(STOCKAGE, player('auto', true), seed()), seed(), MOMENT_DIRECT)
        : direct(openSession(STOCKAGE, player('auto'), seed())),
  )
  const [papier, setPapier] = useState<string | null>(null)
  const [retour, setRetour] = useState<Retour | null>(null)
  const [rendu, setRendu] = useState<Rendu>({ riche: true, volume: true })
  const { etat, ctx } = seance
  const attente = waiting(H, etat, ctx)
  const scene = useMemo(() => sceneOf(H, etat, ctx), [etat, ctx])
  // Un nouvel écran (un autre lieu, le pas suivant, une aide de plus) se lit depuis le haut : la page ne reste pas là où le doigt l'avait laissée.
  const vue = `${etat.lieu}/${attente?.moment.id ?? ''}/${attente?.rang ?? ''}/${attente?.aides ?? ''}`
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [vue])

  const go = (suivant: Etat, r: Retour | null = null) => {
    hush()
    setRetour(r)
    setPapier(null)
    if (r?.dit) speak(r.dit.qui, r.dit.texte)
    setSeance(keep(STOCKAGE, seance, suivant, today()))
  }
  const changeLevel = (r: ReglagePalier) => {
    setReglage(r)
    setSeance(openSession(STOCKAGE, player(r), seed()))
  }
  // Ce qui est écrit sur un objet de la sacoche (une lettre reçue) : l'enfant peut le relire quand il veut.
  const ecrit = (objet: string) => {
    const defi = ix.objets.get(objet)?.defi
    const texte = defi ? textToShow(H, etat, defi, ctx.version ?? 'P1') : null
    return defi && texte ? { texte: texte.texte, ecriture: ix.defis.get(defi)?.consigne } : null
  }
  const ouvert = papier !== null && etat.sacoche.includes(papier) ? ecrit(papier) : null

  return (
    <div className={`av${hasTableau(scene.lieu) ? ' av-plein' : ''}`}>
      <header className="av-tete">
        <strong>
          {scene.nomDuJour}, {plain(scene.moment)}
        </strong>
        <span>{plain(scene.lieu)}</span>
        {ESSAI_COURRIER && <span className="av-essai">courrier d’essai</span>}
        <span className="av-gains">{seance.data.gains.gemmes} gemmes dans l’essai</span>
        <FullscreenBtn discreet />
      </header>
      {hasTableau(scene.lieu) && <p className="av-note av-tourne">Tourne le téléphone : l’image prend tout l’écran.</p>}

      {!seance.enregistre && <p className="av-note">Le navigateur refuse d’enregistrer : la partie continue, mais elle ne sera pas gardée.</p>}
      {seance.gagne.length > 0 && <p className="av-gagne">Gagné : {seance.gagne.map(prize).join(', ')}</p>}
      {retour && <Feedback retour={retour} />}

      {attente && hasTableau(scene.lieu) && <Tableau scene={scene} etat={etat} actifs={new Set()} rendu={rendu} />}
      {attente ? (
        <Step key={`${attente.moment.id}/${attente.rang}`} etat={etat} attente={attente} version={ctx.version ?? 'P1'} onStep={(reponse, r) => go(step(H, etat, ctx, reponse), r)} onLeave={() => go(leave(H, etat, ctx))} />
      ) : (
        <Free scene={scene} etat={etat} rendu={rendu} version={ctx.version ?? 'P1'} onAction={(a) => go(begin(H, etat, ctx, a))} />
      )}

      <footer className="av-sac">
        <span className="av-sac-titre">Dans la sacoche :</span>
        {scene.sacoche.length === 0 ? (
          <em>rien</em>
        ) : (
          scene.sacoche.map((o) =>
            ecrit(o) ? (
              // Une lettre reçue se relit quand on veut : la toucher la déplie, la toucher encore la replie.
              <button key={o} className={`av-objet av-lisible${papier === o ? ' av-choisi' : ''}`} data-objet={o} aria-pressed={papier === o} onClick={() => setPapier(papier === o ? null : o)}>
                {nameOf(o)}
              </button>
            ) : (
              <span key={o} className="av-objet">
                {nameOf(o)}
              </span>
            ),
          )
        )}
        {scene.mains.map((o) => (
          <span key={o} className="av-objet av-main">
            dans les mains : {nameOf(o)}
          </span>
        ))}
      </footer>
      {ouvert && (
        <p className={`av-papier av-deplie ${fontOf(ouvert.ecriture)}`} data-papier={papier}>
          {ouvert.texte}
        </p>
      )}

      <Tools rendu={rendu} onRendu={setRendu} reglage={reglage} version={ctx.version ?? 'P1'} compagnon={ctx.compagnon} onLevel={changeLevel} onRestart={() => setSeance(ESSAI_COURRIER ? mailTrial(reglage, true) : direct(restartSession(STOCKAGE, seance, seed())))}
        courrier={ESSAI_COURRIER ? mailStatus(COURRIER_D_ESSAI, etat.journal) : null}
        dictables={ctx.dictables ?? []}
        onDictation={() => {
          hush()
          setRetour(null)
          setSeance(jumpToMoment(STOCKAGE, openSession(STOCKAGE, player(reglage, true), seed()), seed(), 'colis-de-milo'))
        }}
      />
    </div>
  )
}

function Feedback({ retour }: { retour: Retour }) {
  return (
    <div className="av-retour">
      {retour.montre && <p className="av-image">{retour.montre}</p>}
      {retour.aEcrire && <p className="av-a-ecrire">Texte à écrire : {retour.aEcrire}</p>}
      {retour.dit && (
        <p className="av-bulle">
          <b>{nameOf(retour.dit.qui)}</b> {retour.dit.texte}
        </p>
      )}
    </div>
  )
}

// ─── Quand l'enfant a la main ───────────────────────────────────────
function Free({ scene, etat, rendu, version, onAction }: { scene: Scene; etat: Etat; rendu: Rendu; version: 'P1' | 'P3' | 'P5'; onAction: (a: Action) => void }) {
  const [ouvert, setOuvert] = useState<string | null>(null)
  const at = (ancre: string | null) => scene.moments.filter((m) => m.ancre === ancre)
  const touch = (ancre: string) => {
    const ms = at(ancre)
    if (ms.length === 1) onAction({ type: 'jouer', moment: ms[0].id, branches: [] })
    else if (ms.length > 1) setOuvert(ouvert === ancre ? null : ancre)
  }
  const chooser = (ancre: string) =>
    ouvert === ancre && (
      // Le choix s'ouvre sous le doigt : il se montre, même en bas de page.
      <div className="av-plusieurs" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
        {at(ancre).map((m) => {
          // Un moment qui commence par un geste avec un objet tenu (une lettre à livrer) : l'enfant choisit l'objet, tel qu'il le voit.
          // Pareil pour un geste qui répond à un texte tenu (un petit mot) : on montre le texte.
          const p = ix.moments.get(m.id)?.pas[0]
          const tenu = p?.t === 'geste' && (p.objet || (p.defi && ix.objets.get(p.defi)?.defi === p.defi)) ? p : null
          const texte = tenu?.defi ? textToShow(H, etat, tenu.defi, version, tenu.objet) : null
          const jouer = () => onAction({ type: 'jouer', moment: m.id, branches: [] })
          return tenu ? (
            <button key={m.id} className={`av-lettre av-petite${texte && texte.texte.split(' ').length > 3 ? ' av-longue' : ''}`} data-moment={m.id} onClick={jouer}>
              {texte ? <span className={fontOf(ix.defis.get(tenu.defi ?? '')?.consigne)}>{texte.texte}</span> : <i className="av-manque">enveloppe à écrire</i>}
              <small>{nameOf(tenu.objet ?? tenu.defi ?? '')}</small>
            </button>
          ) : (
            <button key={m.id} className="av-btn" data-moment={m.id} onClick={jouer}>
              {plain(m.id)}
            </button>
          )
        })}
      </div>
    )

  // Un lieu dessiné : l'enfant touche le tableau. Les sorties et les attentes restent en boutons dessous.
  if (hasTableau(scene.lieu)) {
    const actifs = new Set([...scene.moments.flatMap((m) => (m.ancre ? [m.ancre] : [])), ...scene.sorties.map((s) => `vers:${s.vers}`)])
    return (
      <main className="av-scene">
        <Tableau scene={scene} etat={etat} actifs={actifs} rendu={rendu} onTouch={(id) => (id.startsWith('vers:') ? onAction({ type: 'aller', vers: id.slice(5) }) : touch(id))} />
        {ouvert && chooser(ouvert)}
        <nav className="av-sorties">
          {scene.sorties.map((s) => (
            <button key={s.vers} className="av-btn av-aller" data-vers={s.vers} onClick={() => onAction({ type: 'aller', vers: s.vers })}>
              Aller : {plain(s.vers)}
            </button>
          ))}
          {scene.attentes.map((a) => (
            <button key={a.bouton} className="av-btn av-temps" onClick={() => onAction(a.action)}>
              {a.bouton}
            </button>
          ))}
        </nav>
      </main>
    )
  }

  return (
    <main className="av-scene">
      <section className="av-lieu">
        {scene.personnages.map((p) => (
          <div key={p}>
            <button className={`av-perso${at(p).length ? ' av-actif' : ''}`} data-ancre={p} disabled={!at(p).length} onClick={() => touch(p)}>
              <b>{nameOf(p)}</b>
              <small>{ix.personnages.get(p)?.espece}</small>
            </button>
            {chooser(p)}
          </div>
        ))}
        {scene.elements.map((e) => (
          <div key={e.id} className={e.cases.length > 0 ? 'av-large' : undefined}>
            <button className={`av-element${at(e.id).length ? ' av-actif' : ''}`} data-ancre={e.id} disabled={!at(e.id).length} onClick={() => touch(e.id)}>
              <b>{plain(e.id)}</b>
              <small>{plain(e.etat)}</small>
              {e.cases.length > 0 && <Cases cases={e.cases} ecriture={ix.elements.get(e.id)?.ecriture} />}
            </button>
            {chooser(e.id)}
          </div>
        ))}
        {at(null).map((m) => (
          <button key={m.id} className="av-btn" data-moment={m.id} onClick={() => onAction({ type: 'jouer', moment: m.id, branches: [] })}>
            {plain(m.id)}
          </button>
        ))}
      </section>

      <nav className="av-sorties">
        {scene.sorties.map((s) => (
          <button key={s.vers} className="av-btn av-aller" data-vers={s.vers} onClick={() => onAction({ type: 'aller', vers: s.vers })}>
            Aller : {plain(s.vers)}
            {s.par ? ` (${plain(s.par)})` : ''}
          </button>
        ))}
        {scene.attentes.map((a) => (
          <button key={a.bouton} className="av-btn av-temps" onClick={() => onAction(a.action)}>
            {a.bouton}
          </button>
        ))}
      </nav>
    </main>
  )
}

function Cases({ cases, ecriture, vise, estompees, bonne }: { cases: Case[]; ecriture?: Ecriture; vise?: (id: string) => void; estompees?: Set<string>; bonne?: string | null }) {
  return (
    <span className="av-cases">
      {cases.map((c) => (
        <span
          key={c.id}
          data-case={c.id}
          role={vise ? 'button' : undefined}
          className={`av-case ${fontOf(ecriture)}${estompees?.has(c.id) ? ' av-estompe' : ''}${bonne === c.id ? ' av-montree' : ''}`}
          onClick={vise ? () => vise(c.id) : undefined}
        >
          {c.etiquette ?? <i className="av-manque">sans nom</i>}
        </span>
      ))}
    </span>
  )
}

// ─── Un moment en cours, pas à pas ──────────────────────────────────
interface StepProps {
  etat: Etat
  attente: Attente
  version: 'P1' | 'P3' | 'P5'
  onStep: (reponse?: string, retour?: Retour | null) => void
  onLeave: () => void
}

function Step({ etat, attente, version, onStep, onLeave }: StepProps) {
  const { pas } = attente
  // Un défi d'écriture : le mot que la partie a gardé pour lui, dicté par le personnage du moment.
  const mot = pas.t === 'defi' ? dictatedWord(H, etat, pas.defi) : null
  const dicteur = attente.moment.ancre && ix.personnages.has(attente.moment.ancre) ? attente.moment.ancre : 'plume'
  // Une réplique se dit toute seule quand elle arrive ; un texte à lire, jamais.
  useEffect(() => {
    if (pas.t === 'dit') speak(pas.qui, pas.texte)
  }, [pas])

  let corps
  if (pas.t === 'temps') corps = <p className="av-image">{pas.montre}</p>
  else if (pas.t === 'dit')
    corps = (
      <p className="av-bulle">
        <b>{nameOf(pas.qui)}</b> {pas.texte}
        <button className="av-son" aria-label="Réécouter" onClick={() => speak(pas.qui, pas.texte)}>
          ♪
        </button>
      </p>
    )
  else if (pas.t === 'defi' && mot !== null) corps = <Dictation qui={dicteur} nom={nameOf(dicteur)} mot={mot} onDone={() => onStep()} />
  else if (pas.t === 'defi') corps = <Reading etat={etat} defi={pas.defi} version={version} />
  else if (pas.t === 'a-ecrire') corps = <p className="av-a-ecrire">Texte à écrire : {pas.quoi}</p>
  else if (pas.t === 'choix')
    corps = (
      <div className="av-choix">
        {pas.options
          .filter((o) => attente.reponses.includes(o.id))
          .map((o) => (
            <button key={o.id} className="av-btn" data-issue={o.id} onClick={() => onStep(o.id)}>
              {o.bouton}
            </button>
          ))}
      </div>
    )
  else if (pas.t === 'geste') corps = <Gesture etat={etat} attente={attente} pas={pas} version={version} onStep={onStep} />

  const seul = pas.t !== 'geste' && pas.t !== 'choix' && mot === null
  return (
    <main className="av-pas">
      {corps}
      <div className="av-suite">
        {attente.quittable && (
          <button className="av-btn av-quitter" onClick={onLeave}>
            Plus tard
          </button>
        )}
        {seul && (
          <button className="av-btn av-continuer" onClick={() => onStep()}>
            Continuer
          </button>
        )}
      </div>
    </main>
  )
}

/** Un texte à lire : sur son papier, dans son écriture. La voix ne le lit pas, sauf s'il se lit avec Plume. */
function Reading({ etat, defi, version }: { etat: Etat; defi: string; version: 'P1' | 'P3' | 'P5' }) {
  const d = ix.defis.get(defi)
  const texte = textToShow(H, etat, defi, version)
  if (!d) return null
  return (
    <div className="av-lecture">
      {texte ? <p className={`av-papier ${fontOf(d.consigne)}`}>{texte.texte}</p> : <p className="av-a-ecrire">Texte à écrire : {d.versions[version]?.aEcrire ?? d.but}</p>}
      {d.attendu.type === 'accompagne' && texte ? (
        <button className="av-btn" onClick={() => speak('plume', texte.texte, true)}>
          Lire avec Plume
        </button>
      ) : (
        d.attendu.type !== 'accompagne' &&
        (d.attendu.type === 'lieu' ? (
          <p className="av-note">La réponse se donne sur place, en touchant le bon endroit.</p>
        ) : (
          <p className="av-note">Réponse attendue ({d.attendu.type}) : pas encore à l’écran, « Continuer » passe.</p>
        ))
      )}
    </div>
  )
}

/** Un geste : glisser l'objet vers une case (ou le toucher, puis toucher la case), ou toucher ce qui est visé. */
function Gesture({ etat, attente, pas, version, onStep }: { etat: Etat; attente: Attente; pas: Geste; version: 'P1' | 'P3' | 'P5'; onStep: StepProps['onStep'] }) {
  const cases = casesOf(H, pas)
  const bonne = expectedCase(H, pas)
  const [pris, setPris] = useState(false)
  const [rappel, setRappel] = useState(false)
  // La dernière case visée à tort : c'est avec elle que l'aide « comparer » met le texte tenu côte à côte.
  const [fausse, setFausse] = useState<string | null>(null)
  const aide = aidAfter(attente.aides)
  const answer = (issue: Issue | undefined) => issue && onStep(issue.id, issue.montre || issue.dit || issue.aEcrire ? { montre: issue.montre, dit: issue.dit, aEcrire: issue.aEcrire } : null)

  // Sans case à viser : l'enfant touche ce que le geste vise (plusieurs issues : une par bouton).
  if (bonne === null) {
    const issues = pas.issues.filter((o) => attente.reponses.includes(o.id))
    // Le geste répond à un texte déjà lu : il reste sous les yeux (on peut le relire, la voix ne le lit pas).
    const lu = pas.defi ? textToShow(H, etat, pas.defi, version) : null
    return (
      <div className="av-geste">
        {lu && <p className={`av-papier ${fontOf(ix.defis.get(pas.defi ?? '')?.consigne)}`}>{lu.texte}</p>}
        <p className="av-note">
          Geste : {pas.geste} sur « {nameOf(pas.sur)} »{pas.objet ? `, avec ${nameOf(pas.objet)}` : ''}
        </p>
        {issues.map((o) => (
          <button key={o.id} className="av-element av-actif" data-issue={o.id} onClick={() => answer(o)}>
            <b>{issues.length === 1 ? nameOf(pas.sur) : plain(o.id)}</b>
          </button>
        ))}
      </div>
    )
  }

  const d = pas.defi ? ix.defis.get(pas.defi) : undefined
  const texte = pas.defi ? textToShow(H, etat, pas.defi, version, pas.objet) : null
  const aim = (id: string) => {
    const issue = pas.issues.find((o) => o.id === issueAt(H, pas, id))
    if (issue?.aide) setFausse(id)
    answer(issue)
  }
  const visee = cases.find((c) => c.id === fausse)?.etiquette
  // Les aides s'ajoutent : à partir de « découper », le texte tenu garde ses syllabes en couleurs.
  const coupe = aide === 'decouper' || aide === 'lire-ensemble'
  // Première aide : on montre où chercher (la moitié des cases où se trouve la bonne).
  const moitie = Math.ceil(cases.length / 2)
  const rang = cases.findIndex((c) => c.id === bonne)
  const estompees = aide ? new Set(cases.filter((_, i) => i < moitie !== rang < moitie).map((c) => c.id)) : undefined

  return (
    <div className="av-geste">
      {aide && (
        <p className="av-aide">
          Aide {attente.aides} : {NOM_AIDE[aide]}
          {(aide === 'comparer' || aide === 'decouper') && texte && visee && <Compare tenu={texte.texte} vise={visee} />}
          {aide === 'lire-ensemble' && texte && (
            <button className="av-btn" onClick={() => speak('plume', texte.texte, true)}>
              Lire avec Plume
            </button>
          )}
        </p>
      )}
      <Letter texte={texte?.texte} ecriture={d?.consigne} coupe={coupe} nom={pas.objet ? nameOf(pas.objet) : ''} pris={pris} onTake={() => setPris(!pris)} onDrop={aim} />
      <div className="av-element av-cible">
        <b>{plain(pas.sur)}</b>
        <Cases
          cases={cases}
          ecriture={ix.elements.get(pas.sur)?.ecriture}
          estompees={estompees}
          bonne={aide === 'lire-ensemble' ? bonne : null}
          vise={(id) => {
            if (pris) aim(id)
            else setRappel(true)
          }}
        />
      </div>
      {rappel && !pris && <p className="av-note">Touche d’abord la lettre, puis la case. Ou fais-la glisser.</p>}
    </div>
  )
}

/**
 * Aide « comparer » : le texte tenu et l'étiquette de la case visée à tort, l'un sous l'autre, dans la même écriture.
 * Deux mots seuls sont mis lettre sous lettre, et les lettres qui diffèrent sont repérées.
 */
function Compare({ tenu, vise }: { tenu: string; vise: string }) {
  const lettres = isWord(tenu) && isWord(vise) ? compareLetters(tenu, vise) : null
  // Deux mots qui n'ont aucune lettre en commun au même rang : rien à repérer, tout diffère.
  const proches = !!lettres && lettres.a.some((x) => !x.autre)
  const ligne = (qui: string, mot: string, l?: { c: string; autre: boolean }[]) => (
    <span className="av-compare-ligne">
      <small>{qui}</small>
      {l ? (
        <span className="av-compare-mot" aria-label={mot}>
          {l.map((x, i) => (
            <span key={i} aria-hidden className={x.autre && proches ? 'av-autre' : undefined}>
              {x.c}
            </span>
          ))}
        </span>
      ) : (
        <span>{mot}</span>
      )}
    </span>
  )
  return (
    <span className="av-compare av-imprimerie">
      {ligne('Tu tiens', tenu, lettres?.a)}
      {ligne('Tu as visé', vise, lettres?.b)}
    </span>
  )
}

/** Aide « découper » : le texte, ses syllabes en deux couleurs qui alternent, dans son écriture. */
function Syllables({ texte }: { texte: string }) {
  // Les morceaux à la suite, chaque syllabe avec son rang dans le texte (les couleurs alternent d'un mot à l'autre aussi).
  const morceaux = cutText(texte).flatMap((m) => (m.syllabes ? m.syllabes.map((t) => ({ t, syllabe: true })) : [{ t: m.autre ?? '', syllabe: false }]))
  const rang = (i: number) => morceaux.slice(0, i).filter((m) => m.syllabe).length
  return (
    <span aria-label={texte}>
      {morceaux.map((m, i) => (
        <span key={i} aria-hidden className={m.syllabe ? (rang(i) % 2 ? 'av-syl-b' : 'av-syl-a') : undefined}>
          {m.t}
        </span>
      ))}
    </span>
  )
}

/** La lettre tenue : elle se glisse du doigt, ou se choisit d'un toucher. */
function Letter({ texte, ecriture, coupe, nom, pris, onTake, onDrop }: { texte?: string; ecriture?: Ecriture; coupe?: boolean; nom: string; pris: boolean; onTake: () => void; onDrop: (caseId: string) => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const debut = useRef<{ x: number; y: number; loin: boolean } | null>(null)
  const move = (e: ReactPointerEvent) => {
    const d = debut.current
    if (!d || !ref.current) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.hypot(dx, dy) > 10) d.loin = true
    if (d.loin) ref.current.style.transform = `translate(${dx}px, ${dy}px)`
  }
  const up = (e: ReactPointerEvent) => {
    const d = debut.current
    debut.current = null
    if (!d || !ref.current) return
    ref.current.style.transform = ''
    if (!d.loin) return onTake()
    // Ce qui se trouve sous le doigt, la lettre mise de côté le temps de regarder.
    ref.current.style.pointerEvents = 'none'
    const dessous = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-case]')
    ref.current.style.pointerEvents = ''
    const id = dessous?.getAttribute('data-case')
    if (id) onDrop(id)
  }
  return (
    <button
      ref={ref}
      className={`av-lettre${pris ? ' av-prise' : ''}`}
      aria-pressed={pris}
      onPointerDown={(e) => {
        debut.current = { x: e.clientX, y: e.clientY, loin: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        debut.current = null
        if (ref.current) ref.current.style.transform = ''
      }}
      // Au clavier : Entrée ou Espace choisit la lettre, comme un toucher.
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onTake()
        }
      }}
    >
      {texte ? <span className={fontOf(ecriture)}>{coupe ? <Syllables texte={texte} /> : texte}</span> : <i className="av-manque">enveloppe à écrire</i>}
      <small>{nom}</small>
    </button>
  )
}

// ─── Outils de l'essai (pour le parent) ─────────────────────────────
/** Tenues d'essai : des objets du vestiaire, portés seulement dans l'aperçu (la sauvegarde du jeu n'est pas touchée). */
const TENUES: { nom: string; cles: string[] | undefined }[] = [
  { nom: 'Celle du jeu', cles: undefined },
  { nom: 'Facteur', cles: ['cap:bleu', 'scarf:rouge'] },
  { nom: 'Pluie', cles: ['raincoat:jaune', 'boots:jaune', 'hat:rouge'] },
  { nom: 'Fête', cles: ['crown:dore', 'bowtie:rouge', 'cape:violet', 'glasses:rouge'] },
]

function Pick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button className={`av-btn${on ? ' av-choisi' : ''}`} aria-pressed={on} onClick={onClick}>
      {label}
    </button>
  )
}

const ESSAIS: { qui: string; texte: string; source: string }[] = [
  { qui: 'plume', texte: 'Relis le mot de Margot.', source: 'réplique des fiches' },
  { qui: 'barnabe', texte: 'Hmpf. Une chouette facteur ? … Bon. On n’a pas le choix.', source: 'réplique des fiches' },
  { qui: 'margot', texte: 'Une nouvelle ! Une nouvelle !', source: 'réplique des fiches' },
  // Milo n'a encore aucune réplique écrite : une phrase d'essai, qui n'est pas un texte de l'histoire.
  { qui: 'milo', texte: 'Bonjour, je m’appelle Milo.', source: 'phrase d’essai, hors histoire' },
]

interface ToolsProps {
  rendu: Rendu
  onRendu: (r: Rendu) => void
  reglage: ReglagePalier
  version: string
  compagnon: string
  onLevel: (r: ReglagePalier) => void
  onRestart: () => void
  /** Mots que Barnabé peut dicter, d'après le jeu. */
  dictables: string[]
  onDictation: () => void
  /** Dans l'essai du courrier : ce qui est arrivé et ce qui est fait. */
  courrier: { arrives: string[]; faits: string[] } | null
}

const SORTES = { 'a-porter': 'lettre à porter', 'petit-mot': 'petit mot', colis: 'colis' } as const

function Tools({ rendu, onRendu, reglage, version, compagnon, onLevel, onRestart, dictables, onDictation, courrier }: ToolsProps) {
  const [, redraw] = useState(0)
  const [sur, setSur] = useState(false)
  const paliers: ReglagePalier[] = ['auto', 1, 2, 3, 4, 5]
  return (
    <details className="av-outils">
      <summary>Outils de l’essai (parent)</summary>

      {courrier && (
        <>
          <h3>Courrier du jour (essai)</h3>
          <p className="av-note">
            Ces lettres sont des exemples à relire, pas des textes du jeu. Sept courriers d’essai : cinq lettres d’exemple du document à relire et deux colis. Barnabé en donne trois par jour à la poste ; « Dormir » fait venir la suite. Pour l’essai, les dictées 1 à 3 comptent pour deux
            étoiles. Un courrier touché dans la sacoche se relit.
          </p>
          <ul className="av-courrier">
            {COURRIER_D_ESSAI.map((c) => {
              const id = mailId(c)
              const etat = courrier.faits.includes(id) ? 'fait' : courrier.arrives.includes(id) ? 'arrivé' : 'pas encore arrivé'
              return (
                <li key={id} data-courrier={id} data-etat={etat}>
                  {SORTES[c.sorte]} {id} : {etat}
                </li>
              )
            })}
          </ul>
        </>
      )}

      <h3>Dessin des personnages</h3>
      <div className="av-choix">
        <Pick on={rendu.volume} onClick={() => onRendu({ ...rendu, volume: true })} label="En volume" />
        <Pick on={!rendu.volume} onClick={() => onRendu({ ...rendu, volume: false })} label="À plat, comme le jeu" />
      </div>
      <p className="av-note">Une tenue du vestiaire, pour voir si les objets tiennent toujours :</p>
      <div className="av-choix">
        {TENUES.map((t) => (
          <Pick key={t.nom} on={rendu.tenue === t.cles} onClick={() => onRendu({ ...rendu, tenue: t.cles })} label={t.nom} />
        ))}
      </div>

      <h3>Dessin du tableau</h3>
      <div className="av-choix">
        <Pick on={rendu.riche} onClick={() => onRendu({ ...rendu, riche: true })} label="Détaillé" />
        <Pick on={!rendu.riche} onClick={() => onRendu({ ...rendu, riche: false })} label="Premier jet" />
      </div>

      <h3>Essai des voix</h3>
      {ESSAIS.map((e) => {
        const v = voiceOf(e.qui)
        const set = (pitch: number, rate: number) => {
          setVoice(e.qui, { pitch, rate })
          redraw((n) => n + 1)
        }
        return (
          <div key={e.qui} className="av-voix">
            <p>
              <b>{nameOf(e.qui)}</b> « {e.texte} » <small>({e.source})</small>
            </p>
            <label>
              Hauteur {v.pitch.toFixed(2)}
              <input type="range" min={0.3} max={2} step={0.05} value={v.pitch} onChange={(x) => set(Number(x.target.value), v.rate)} />
            </label>
            <label>
              Vitesse {v.rate.toFixed(2)}
              <input type="range" min={0.6} max={1.4} step={0.05} value={v.rate} onChange={(x) => set(v.pitch, Number(x.target.value))} />
            </label>
            <button className="av-btn" onClick={() => speak(e.qui, e.texte)}>
              Écouter
            </button>
            <button className="av-btn av-quitter" onClick={() => set(VOIX_DEPART[e.qui].pitch, VOIX_DEPART[e.qui].rate)}>
              Revenir au départ
            </button>
          </div>
        )
      })}

      <h3>Longueur des textes</h3>
      <p className="av-note">
        Compagnon : {COMPANION_BY_ID[compagnon as keyof typeof COMPANION_BY_ID]?.name ?? compagnon}. Version montrée : {version}. Un texte déjà lu garde sa version.
      </p>
      <div className="av-choix">
        {paliers.map((p) => (
          <button key={p} className={`av-btn${p === reglage ? ' av-choisi' : ''}`} aria-pressed={p === reglage} onClick={() => onLevel(p)}>
            {p === 'auto' ? 'D’après les étoiles' : `Palier ${p}`}
          </button>
        ))}
      </div>

      <h3>Mot dicté (le colis de Milo)</h3>
      <p className="av-note">
        {dictables.length > 0
          ? `Mots des dictées à deux étoiles, les moins sûrs d’abord : ${dictables.slice(0, 6).join(', ')}${dictables.length > 6 ? `… (${dictables.length} mots)` : ''}.`
          : 'Aucune dictée à deux étoiles dans le jeu : le colis de Milo n’est pas proposé à l’enfant. Le bouton prend alors les mots de la première dictée, pour l’essai.'}
      </p>
      <button className="av-btn" onClick={onDictation}>
        Essayer la dictée de Barnabé (partie neuve)
      </button>

      <h3>Partie d’essai</h3>
      {sur ? (
        <div className="av-choix">
          <button
            className="av-btn av-continuer"
            onClick={() => {
              setSur(false)
              onRestart()
            }}
          >
            Oui, recommencer cette partie
          </button>
          <button className="av-btn" onClick={() => setSur(false)}>
            Non
          </button>
        </div>
      ) : (
        <button className="av-btn" onClick={() => setSur(true)}>
          Recommencer la partie de ce compagnon
        </button>
      )}
      <p className="av-note">L’essai a sa propre sauvegarde : le jeu habituel n’est ni lu ni modifié, sauf les étoiles et la sûreté des mots, qui sont seulement lues.</p>
    </details>
  )
}
