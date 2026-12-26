// Jeu annexe 15, la chanson de Pépin (forêt des Murmures ; lot JA8). Quatre couplets : il manque le dernier mot, on choisit
// un mot qui rime. Sur les quatre proposés, DEUX riment et les deux sont bons : la chanson est celle de l'enfant. Un mot qui
// ne rime pas fait grincer la flûte. Aides (Rime) : écouter les deux mots l'un après l'autre ; puis un mot qui ne rime pas
// s'en va, puis l'autre. À la fin, Pépin joue tout, les paroles s'écrivent vers après vers.
// Ce qui reste : les mots (`paroles()`, pour la fête finale) ; l'air se fredonne au village (src/ambiance-lieux.ts).
// QUAND : dès que Plume a rencontré Pépin (chapitre du mystère, lot JE5), même si l'on ne sait pas encore qui écrit en violet.
// Un seul endroit le dit : PEPIN_RENCONTRE, lu par src/montagne-annexes.ts. Pour l'essayer seule : `#annexe=chanson`.
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { montrerBoutons } from './boutons'
import { BOUTONS, BRAVO, COUPLETS, duo, MERCI, NOTES, ON_CHANTE, PLUS_TARD, PROPOSER, REGLE, REPROPOSER, RIME, secondVers, TITRE } from './chanson.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'
import { proposer } from './proposer'
import { DELAIS, relancer } from './relance'

export const JEU = 'chanson'
/** Le fait du moteur que pose la rencontre (`poser-le-poeme`, src/adventure/histoire/mystere.ts). */
export const PEPIN_RENCONTRE = 'pepin.rencontre'
export interface Hote {
  dire: Dire
  taire(): void
  /** Plume s'approche de Pépin, l'image les montre. */
  approcher(): Promise<void>
  /** Les deux en haut de l'image, au-dessus du panneau des mots (vrai), ou en plein milieu. */
  cadrer(mots: boolean): void
  /** La flûte grince. */
  fausseNote(): void
  /** Pépin joue sa chanson entière (vrai), ou repose sa flûte. */
  jouer(oui: boolean): void
  revenir(): Promise<void>
}

const estParoles = (t: Trace): t is string[] => Array.isArray(t) && t.length === COUPLETS.length && t.every((m, k) => typeof m === 'string' && COUPLETS[k].riment.includes(m))
/** Les quatre mots choisis, ou null tant que la chanson n'est pas finie. */
export const paroles = (): string[] | null => annexes.trace(JEU, estParoles)
/** Toute la chanson, vers par vers (la fête la chantera). */
export const versDe = (mots: readonly string[]): string[] => COUPLETS.flatMap((c, k) => [c.vers[0], secondVers(k, mots[k])])

/** Un couplet et ses aides. */
export class Rime {
  erreurs = 0
  readonly partis = new Set<string>()
  constructor(readonly k: number) {}
  essayer(mot: string): 'juste' | 'faux' | 'ecoute' | 'moins' {
    const c = COUPLETS[this.k]
    if (c.riment.includes(mot)) return 'juste'
    this.erreurs++
    if (this.erreurs === 1) return 'faux'
    if (this.erreurs === 2) return 'ecoute'
    this.partis.add(mot)          // celui qu'on vient d'essayer : il ne rime pas, il s'en va
    return 'moins'
  }
}

/** Un couplet : rend le mot choisi, ou null si l'enfant a arrêté. */
function choisir(k: number, h: Hote): Promise<string | null> {
  const c = COUPLETS[k], r = new Rime(k)
  let tenu: string | null = null, fini = false
  return new Promise((rendre) => {
    const finir = (m: string | null) => { p.fermer(); rendre(m) }
    const p = ouvrirPanneau({ titre: TITRE, classe: 'chanson', dire: h.dire, arreter: () => { if (!fini) finir(null) } })
    const feuille = element('div', 'chanson-vers'), second = element('p'), trou = element('span', 'trou')
    second.append(c.vers[1] + ' ', trou)
    feuille.append(element('p', '', c.vers[0]), second)
    const rang = element('div', 'annexe-boutons'), bas = element('div', 'annexe-boutons')
    const mots = c.mots.map((m) => { const b = bouton(m, () => { if (fini) return; tenu = m; p.note(''); peindre() }, 'chanson-mot'); b.dataset.mot = m; rang.append(b); return b })
    const ecouter = bouton(BOUTONS.ecouter, () => { if (tenu) void p.dire(['pepin', duo(k, tenu)]) })
    const chanter = bouton(BOUTONS.chanter, () => void repondre(), 'vert')
    ecouter.classList.add('chanson-ecouter')
    bas.append(ecouter, chanter)
    p.corps.append(feuille, rang, bas)
    function peindre(): void {
      trou.textContent = tenu ? `${tenu}.` : ''
      trou.classList.toggle('mot-ecrit', fini)
      mots.forEach((b) => { b.classList.toggle('choisi', b.dataset.mot === tenu); b.disabled = r.partis.has(b.dataset.mot!) || (fini && b.dataset.mot !== tenu) })
      ecouter.hidden = r.erreurs < 2 || fini
      ecouter.disabled = chanter.disabled = !tenu || fini
    }
    async function repondre(): Promise<void> {
      if (!tenu || fini) return
      const mot = tenu, v = r.essayer(mot)
      if (v === 'juste') {
        fini = true
        peindre()
        await p.dire(['pepin', secondVers(k, mot)], [RIME[k].qui, RIME[k].texte])
        return finir(mot)
      }
      h.fausseNote()
      trembler(feuille)
      if (v === 'moins') tenu = null
      const suite = v === 'faux' ? [NOTES.faux] : v === 'ecoute' ? [NOTES.ecoute] : [NOTES.moins]
      p.note(suite.join(' '))
      peindre()
      void p.dire(...suite.map((t): [string, string] => ['pepin', t]))
    }
    peindre()
    if (!annexes.vu('chanson.regle')) void p.dire([REGLE.qui, REGLE.texte])
    annexes.voir('chanson.regle')
  })
}

/** Pépin joue tout : les paroles s'écrivent en bas de l'image, vers après vers ; il les chantonne. */
async function chanter(mots: string[], h: Hote): Promise<void> {
  const feuille = element('div', 'chanson-paroles')
  document.body.append(feuille)
  h.jouer(true)
  await new Promise((ok) => setTimeout(ok, 1500))
  for (const [i, v] of versDe(mots).entries()) {
    if (i % 2 === 0) feuille.replaceChildren()
    feuille.append(element('p', '', v))
    await h.dire('pepin', v)
    if (i % 2) await new Promise((ok) => setTimeout(ok, 900))
  }
  h.jouer(false)
  feuille.remove()
}

/** Joue le jeu ; vrai si la chanson est finie. */
export async function jouerChanson(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const deja = annexes.vu(`propose.${JEU}`)
  const arreter = async () => { await dire(PLUS_TARD); await h.revenir(); return false }
  if (!(await proposer({ jeu: JEU, qui: 'pepin', repliques: (deja ? REPROPOSER : PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher(), oui: BOUTONS.oui, non: BOUTONS.non }))) return arreter()
  for (;;) {
    const mots: string[] = []
    h.cadrer(true)
    while (mots.length < COUPLETS.length) {
      const m = await choisir(mots.length, h)
      if (m === null) return arreter()
      mots.push(m)
    }
    annexes.noter(JEU, mots)
    h.cadrer(false)
    await dire(ON_CHANTE)
    await chanter(mots, h)
    await dire(BRAVO)
    await gagnerTimbre(JEU, h.dire)
    let c: string | null
    do {
      const choix = montrerBoutons([{ id: 'chanson-encore', texte: BOUTONS.encore }, { id: 'chanson-changer', texte: BOUTONS.changer }, { id: 'chanson-fini', texte: BOUTONS.fini }])
      relancer(choix, [{ apres: DELAIS[0], dire: async () => { await dire(REPROPOSER[0]) } }], () => false)
      c = await choix
      if (c === 'chanson-encore') await chanter(mots, h)
    } while (c === 'chanson-encore')
    if (c !== 'chanson-changer') break
  }
  await dire(MERCI)
  await h.revenir()
  return true
}
