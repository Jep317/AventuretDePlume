// Écrire un mot dicté, dans une page 3D (commun aux jeux annexes, lot JA0) : les cases, le clavier, les aides.
//
// La correction est celle de l'entraînement du jeu, sans rien y changer (src/engine/training.ts : un encouragement, puis
// l'endroit de l'erreur, puis les indices du mot, puis une lettre ; l'enfant peut toujours finir). Modèle :
// src/adventure/ecran/Dictee.tsx, en React ; ici, du DOM simple, comme le reste des pages 3D.
//   - Seuls les mots des dictées s'écrivent (règle de Jérémie) : `motAEcrire` refuse les autres dès l'appel, un robot ou
//     une simple ouverture de la page le voit.
//   - Le mot est DIT, jamais écrit : ni dans le titre, ni dans une bulle de la page.
//   - Les phrases de Plume sont une liste finie (annexes.textes.ts), reprises des répliques du jeu (src/data/dialogues.ts)
//     pour être enregistrées une fois.
import { DEFAULT_DICTEES } from '../../../src/data/dictees'
import { chars, normalize } from '../../../src/engine/spelling'
import { askHelp, canAskHelp, eraseAll, eraseLast, newAttempt, typeChar, validate, type Feedback, type WordAttempt } from '../../../src/engine/training'
import type { Outcome, Word } from '../../../src/engine/types'
import { dictableWords } from '../../../src/adventure/socle/dictables'
import { DICTEES_DU_PARENT } from '../../../src/adventure/socle/dictees-du-parent'
import { NOTES_ECRIRE } from './annexes.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'
import { clavierAzerty } from './reglages-parent'

/** Le mot tel que le parent l'a laissé dans ses dictées ; sinon celui des dictées fournies : une scène écrite d'avance garde
 *  son mot, même retiré ou changé par le parent. */
function motConnu(texte: string): Word | undefined {
  const voulu = normalize(texte)
  for (const dictees of [DICTEES_DU_PARENT, DEFAULT_DICTEES]) {
    const memes = dictees.flatMap((d) => d.words).filter((w) => normalize(w.text) === voulu)
    // Le même mot dans deux dictées : celui qui a des indices.
    if (memes.length) return memes.find((w) => w.hints?.length) ?? memes[0]
  }
}
/** Le mot des dictées (ses indices, sa prononciation) ; une erreur s'il n'y est pas. */
export function motAEcrire(texte: string): Word {
  const mot = motConnu(texte)
  if (mot) return mot
  throw new Error(`« ${texte} » n'est pas un mot des dictées : l'enfant ne l'écrit pas (src/data/dictees.ts)`)
}
/** Un mot imposé par l'histoire (`OptionsEcrire.impose`) : celui des dictées s'il y est, sinon le mot seul. */
export function motImpose(texte: string): Word {
  return motConnu(texte) ?? { id: `impose.${normalize(texte)}`, text: texte }
}
/** Les mots qu'un jeu peut faire écrire, les moins sûrs d'abord. Pendant l'essai, toutes les dictées comptent comme
 *  réussies ; à la mise en ligne, on donnera les étoiles et la sûreté du vrai jeu. */
export function motsPossibles(etoiles?: Record<string, number>, surete?: Record<string, Record<string, number>>, graine = 0): string[] {
  return dictableWords(DICTEES_DU_PARENT, etoiles ?? Object.fromEntries(DICTEES_DU_PARENT.map((d) => [d.id, 3])), surete, graine)
}

const AZERTY = clavierAzerty()
const LETTRES = (AZERTY ? ['azertyuiop', 'qsdfghjklm', 'wxcvbn'] : ['abcdefg', 'hijklmn', 'opqrstu', 'vwxyz']).map((r) => [...r])
const ACCENTS = [...'éèêàçù'], AUTRES = [..."âîôûëïœ'-"]
const TOUCHES = new Set([...LETTRES.flat(), ...ACCENTS, ...AUTRES])
const VOYELLES = new Set('aeiouyéèêëàâîïôûùœ')

/** Les cases d'un mot qui s'écrit : ce qui est juste, l'erreur en orange, la place suivante (aussi : src/etoiles.ts). */
export function peindreCases(cases: HTMLElement, a: WordAttempt, mot: Word, reussi: boolean): void {
  const lettres = chars(mot.text), n = lettres.length
  const ecrit = reussi ? lettres : a.input
  const combien = reussi || a.showLength ? Math.max(n, ecrit.length) : ecrit.length + 1
  // Plusieurs mots (« tout à coup ») : un par ligne, les cases restent grandes.
  const long = Math.max(...Array.from({ length: combien }, (_, i) => ecrit[i] ?? '.').join('').split(' ').map((m) => m.length))
  cases.style.setProperty('--n', String(Math.max(long, 6)))
  cases.classList.toggle('en-lignes', ecrit.includes(' '))
  cases.replaceChildren(...Array.from({ length: combien }, (_, i) => {
    const c = element('span', 'case', ecrit[i] === ' ' ? '' : ecrit[i] ?? '')
    if (ecrit[i] === ' ') c.classList.add('vide')
    if (reussi || i < a.locked) c.classList.add('juste')
    else if (i === a.errorIndex) c.classList.add('erreur')
    else if (i === ecrit.length) c.classList.add('suivante')
    return c
  }))
  cases.setAttribute('aria-label', `Ta réponse : ${ecrit.join('')}`)
}
/** Ce que Plume répond à un essai (écrit au bas du panneau : `note`), et la suite de ce qui se dit. */
export function aDire(f: Feedback, mot: Word, qui: string): { phrase: string; note: string; suite: [string, string][] } {
  const phrase = NOTES_ECRIRE[f.line]!
  const suite: [string, string][] = [['plume', phrase]]
  if (f.type === 'hint') suite.push(['plume', f.hint.speech ?? f.hint.text])
  if (f.type === 'slow') suite.push([qui, `${mot.say ?? mot.text}.`])
  return { phrase, note: f.type === 'hint' ? f.hint.text : phrase, suite }
}

interface OptionsEcrire {
  mot: string
  /** Mot imposé par la phrase d'une histoire que Jérémie a acceptée (« soir », « place » sur les cartons de la fête) : il
   *  peut manquer aux dictées ; sans indices écrits par l'adulte, l'aide passe aux lettres. */
  impose?: boolean
  /** Qui dicte. */
  qui: string
  dire: Dire
  /** Écrit au-dessus des cases (jamais le mot) ; des morceaux : une phrase à trous. */
  titre?: string | (string | Node)[]
  /** Une phrase dite avant le mot, une fois (« Il manque un mot sur mon étiquette. »). */
  avant?: string
}

/** Fait écrire le mot ; rend comment il a été réussi, ou null si l'enfant a arrêté. */
export function ecrireMot(o: OptionsEcrire): Promise<Outcome | null> {
  const mot = o.impose ? motImpose(o.mot) : motAEcrire(o.mot)
  const lettres = chars(mot.text)
  let a = newAttempt()
  let reussi: Outcome | null = null
  let plus = false                                   // le panneau des signes rares
  return new Promise((rendre) => {
    const dicter = () => void p.dire([o.qui, `Écris : ${mot.say ?? mot.text}.`])
    const finir = (r: Outcome | null) => { removeEventListener('keydown', clavier); p.fermer(); rendre(r) }
    const p = ouvrirPanneau({ titre: o.titre ?? 'Écoute, puis écris le mot.', classe: 'ecrire', dire: o.dire, arreter: () => finir(null), reentendre: dicter })
    const cases = element('div', 'cases')
    const effacer = bouton('⌫ Effacer', () => { a = eraseLast(a); peindre() })
    const tout = bouton('Tout effacer', () => { a = eraseAll(a); peindre() })
    const aide = bouton('💡 Aide', () => { const r = askHelp(a, mot); a = r.attempt; repondre(r.feedback) }, 'aide')
    const valider = bouton('Valider', () => { if (reussi) return finir(reussi); const r = validate(a, mot); a = r.attempt; repondre(r.feedback) }, 'vert')
    const boutons = element('div', 'annexe-boutons')
    boutons.append(effacer, tout, aide, valider)
    const gauche = element('div', 'ecrire-gauche'), touches = element('div', AZERTY ? 'touches azerty' : 'touches')
    gauche.append(cases, boutons)
    p.corps.append(gauche, touches)

    function taper(c: string): void { if (reussi) return; a = typeChar(a, c); p.note(''); peindre() }
    function rangee(cs: string[], classe = ''): HTMLDivElement {
      const r = element('div', `rangee ${classe}`)
      for (const c of cs) {
        const b = bouton(c === ' ' ? 'espace' : c, () => taper(c), c === ' ' ? 'espace' : VOYELLES.has(c) ? 'voyelle' : '')
        b.dataset.lettre = c
        if (c === "'") b.setAttribute('aria-label', 'apostrophe')
        if (c === '-') b.setAttribute('aria-label', 'trait d’union')
        r.append(b)
      }
      return r
    }
    function monterTouches(): void {
      const derniere = rangee(LETTRES.at(-1)!)
      const b = bouton('â…', () => { plus = !plus; monterTouches() }, plus ? 'plus ouvert' : 'plus')
      b.setAttribute('aria-label', 'Autres signes')
      derniere.append(b)
      touches.replaceChildren(...(plus ? [rangee(AUTRES.slice(0, 5), 'accents'), rangee(AUTRES.slice(5), 'accents')] : [...LETTRES.slice(0, -1).map((r) => rangee(r))]), derniere, rangee([...ACCENTS, ...(lettres.includes(' ') ? [' '] : [])], 'accents'))
    }
    function peindre(): void {
      peindreCases(cases, a, mot, !!reussi)
      effacer.disabled = tout.disabled = !!reussi || a.input.length <= a.locked
      aide.hidden = !!reussi || !a.errors
      aide.disabled = !canAskHelp(a, mot)
      if (reussi) { valider.textContent = 'Continuer ▶'; effacer.hidden = tout.hidden = true; touches.classList.add('fini') }
    }
    function repondre(f: Feedback): void {
      const { phrase, note, suite } = aDire(f, mot, o.qui)
      if (f.type === 'success') { reussi = f.outcome; p.note(phrase) }
      else {
        if (f.type !== 'empty') trembler(cases)
        p.note(note)
      }
      peindre()
      void p.dire(...suite)
    }
    function clavier(e: KeyboardEvent): void {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const c = e.key === '’' ? "'" : e.key.toLowerCase()
      if (e.key === 'Backspace') { if (!effacer.disabled) effacer.click() }
      else if (e.key === 'Enter') valider.click()
      else if (TOUCHES.has(c) || (c === ' ' && lettres.includes(' '))) taper(c)
      else return
      e.preventDefault()
    }
    addEventListener('keydown', clavier)
    monterTouches()
    peindre()
    void p.dire(...(o.avant ? [[o.qui, o.avant] as [string, string]] : []), [o.qui, `Écris : ${mot.say ?? mot.text}.`])
  })
}
