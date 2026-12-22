// Jeu annexe 7, les étoiles d'Anatole (observatoire, le soir ; lot JA2). Anatole dit un mot ; les étoiles portent des
// lettres ; l'enfant les relie dans l'ordre du mot, et la constellation se dessine. Chaque mot réussi reste dans le ciel
// (la trace : la liste des mots), et brille ensuite dans les soirs et les nuits du jeu (src/constellations.ts).
// Relier, c'est écrire : la correction et les aides sont celles de l'entraînement (src/ecrire.ts, sans rien y changer) ;
// seules les lettres du mot et trois pièges sont dans le ciel. Aucune étoile n'est désignée avant qu'une aide
// ne l'ait donnée. Les textes : etoiles.textes.ts ; les figures : etoiles.figures.ts ; les gestes : la page (Hote).
import { askHelp, canAskHelp, eraseAll, eraseLast, newAttempt, typeChar, validate, type Feedback } from '../../../src/engine/training'
import { annexes } from './annexes'
import { gagnerTimbre } from './album'
import { montrerBoutons } from './boutons'
import { aDire, motAEcrire, peindreCases } from './ecrire'
import { estCiel, FIGURES, figureDe, HAUT, LARGE, placesPieges, TRACE_CIEL, type Figure } from './etoiles.figures'
import { BOUTONS, dicter, ENCORE, MERCI, PARAIT, PLUS_TARD, PROPOSER, REGLE, REPROPOSER } from './etoiles.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'
import { proposer } from './proposer'

export const JEU = 'etoiles'
/** Les constellations déjà trouvées, dans l'ordre. */
export const ciel = (): string[] => annexes.trace(TRACE_CIEL, estCiel) ?? []

export interface Hote {
  dire: Dire
  taire(): void
  /** Plume rejoint Anatole, l'image les montre. */
  approcher(): Promise<void>
  /** La nuit tombe, l'image se lève vers le ciel. */
  lever(): Promise<void>
  /** Le ciel montre ces constellations ; `neuve` vient d'être trouvée. */
  montrer(mots: string[], neuve: string | null): Promise<void>
  /** L'image redescend sur la terrasse. */
  revenir(): Promise<void>
}

/** Le prochain mot : le premier qui manque au ciel ; quand tout est trouvé, on les refait dans l'ordre. */
export function prochain(faits: string[], fois: number): Figure {
  return FIGURES.find((f) => !faits.includes(f.mot)) ?? FIGURES[fois % FIGURES.length]
}

interface Etoile { lettre: string; en: [number, number]; bouton: HTMLButtonElement }
const SVG = 'http://www.w3.org/2000/svg'
const svg = (nom: string, attributs: Record<string, string>) => { const e = document.createElementNS(SVG, nom); for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, v); return e }

/** Fait relier les étoiles du mot ; vrai quand la constellation est dessinée, faux si l'enfant a arrêté. */
export function relier(f: Figure, h: Pick<Hote, 'dire'>): Promise<boolean> {
  const mot = motAEcrire(f.mot), lettres = [...f.mot]
  let a = newAttempt()
  let chaine: number[] = []                          // les étoiles reliées, dans l'ordre (chaine[i] porte a.input[i])
  let reussi = false
  return new Promise((rendre) => {
    const consigne: [string, string] = ['anatole', dicter(f.mot)]
    const finir = (r: boolean) => { p.fermer(); rendre(r) }
    const p = ouvrirPanneau({ titre: 'Écoute le mot, puis relie ses lettres.', classe: 'etoiles', dire: h.dire, arreter: () => finir(false), reentendre: () => void p.dire(consigne) })
    const champ = element('div', 'ciel-champ'), cases = element('div', 'cases'), boutons = element('div', 'annexe-boutons')
    const image = svg('svg', { viewBox: `0 0 ${LARGE} ${HAUT}` })
    const dessin = svg('g', { class: 'ciel-dessin' }), ligne = svg('polyline', { class: 'ciel-ligne' })
    for (const t of f.traits) dessin.append(svg('path', { d: t, pathLength: '1' }))
    image.append(dessin, ligne)
    champ.append(image)
    const etoiles: Etoile[] = [...lettres.map((l, i) => [l, f.points[i]] as const), ...placesPieges(f).map((en, i) => [f.pieges[i], en] as const)].map(([lettre, en], k) => {
      const b = bouton('', () => toucher(k), 'ciel-etoile')
      b.append(element('span', '', lettre))
      b.style.left = `${(en[0] / LARGE) * 100}%`
      b.style.top = `${(en[1] / HAUT) * 100}%`
      b.dataset.lettre = lettre
      b.setAttribute('aria-label', `Étoile ${lettre}`)
      return { lettre, en, bouton: b }
    })
    // Dans la page, les étoiles sont rangées de gauche à droite : l'ordre du mot ne s'y lit pas.
    champ.append(...[...etoiles].sort((x, y) => x.en[0] - y.en[0]).map((e) => e.bouton))
    const effacer = bouton('⌫ Effacer', () => { a = eraseLast(a); peindre() })
    const tout = bouton('Tout effacer', () => { a = eraseAll(a); peindre() })
    const aide = bouton('💡 Aide', () => { const r = askHelp(a, mot); a = r.attempt; repondre(r.feedback) }, 'aide')
    const valider = bouton('Valider', () => { if (reussi) return finir(true); const r = validate(a, mot); a = r.attempt; repondre(r.feedback) }, 'vert')
    boutons.append(effacer, tout, aide, valider)
    const pied = element('div', 'ciel-pied')
    pied.append(cases, boutons)
    p.corps.append(champ, pied)

    function toucher(k: number): void {
      if (reussi) return
      p.note('')
      const i = chaine.indexOf(k)
      // Retoucher la dernière étoile la délie ; une étoile déjà prise au milieu ne fait rien.
      if (i >= 0) { if (i === chaine.length - 1) a = eraseLast(a); else return } else { a = typeChar(a, etoiles[k].lettre); chaine.push(k) }
      peindre()
    }
    /** La chaîne suit ce qui est écrit : une aide peut avoir retiré ou ajouté des lettres. */
    function accorder(): void {
      const vieille = chaine
      chaine = []
      a.input.forEach((l, i) => {
        const garde = vieille[i]
        const libre = (k: number) => etoiles[k]?.lettre === l && !chaine.includes(k)
        const k = garde !== undefined && libre(garde) ? garde : i < lettres.length && libre(i) ? i : etoiles.findIndex((_, j) => libre(j))
        if (k >= 0) chaine.push(k)
      })
    }
    function peindre(): void {
      if (reussi) chaine = lettres.map((_, i) => i)
      else accorder()
      ligne.setAttribute('points', chaine.map((k) => etoiles[k].en.join(',')).join(' '))
      etoiles.forEach((e, k) => {
        e.bouton.classList.toggle('prise', chaine.includes(k))
        e.bouton.classList.toggle('sure', chaine.indexOf(k) >= 0 && (reussi || chaine.indexOf(k) < a.locked))
      })
      peindreCases(cases, a, mot, reussi)
      effacer.disabled = tout.disabled = a.input.length <= a.locked
      aide.hidden = reussi || !a.errors
      aide.disabled = !canAskHelp(a, mot)
      if (reussi) { p.boite.classList.add('reussie'); effacer.hidden = tout.hidden = true; valider.textContent = 'Continuer ▶' }
    }
    function repondre(r: Feedback): void {
      const { note, suite } = aDire(r, mot, 'anatole')
      if (r.type === 'success') { reussi = true; const x = PARAIT[f.mot]; p.note(x.texte); peindre(); return void p.dire([x.qui, x.texte]) }
      if (r.type !== 'empty') trembler(cases)
      p.note(note)
      peindre()
      void p.dire(...suite)
    }
    peindre()
    void p.dire(...(annexes.vu('etoiles.regle') ? [] : [[REGLE.qui, REGLE.texte] as [string, string]]), consigne)
    annexes.voir('etoiles.regle')
  })
}

/** Joue le jeu ; vrai si au moins une constellation a été trouvée. */
export async function jouerEtoiles(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const deja = ciel().length
  if (!(await proposer({ jeu: JEU, qui: 'anatole', repliques: (deja ? REPROPOSER : PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) {
    await dire(PLUS_TARD)
    return false
  }
  await h.lever()
  let trouvees = 0
  for (;;) {
    const f = prochain(ciel(), trouvees)
    // Pendant qu'on relie, le ciel derrière est vide de figures : celle qu'on cherche ne se lit pas ailleurs.
    await h.montrer([], null)
    if (!(await relier(f, h))) break
    trouvees++
    const mots = [...ciel().filter((m) => m !== f.mot), f.mot].filter((m) => !!figureDe(m))
    annexes.noter(TRACE_CIEL, mots)
    await h.montrer(mots, f.mot)
    void dire(ENCORE)
    const r = await montrerBoutons([{ id: 'etoiles-encore', texte: BOUTONS.encore }, { id: 'etoiles-fini', texte: BOUTONS.fini }])
    h.taire()
    if (r !== 'etoiles-encore') break
  }
  await h.montrer(ciel(), null)
  await dire(trouvees ? MERCI : PLUS_TARD)
  await h.revenir()
  if (trouvees) await gagnerTimbre(JEU, h.dire)
  return trouvees > 0
}
