// Jeu annexe 3, la machine à inventions de Noisette et Moka (forêt des Murmures ; lot JA8). Trois rouleaux de mots écrivent
// une phrase, le levier la fabrique : l'objet sort et fait ce qu'elle dit. Deux façons de jouer :
//   - inventer : rien n'est faux ;
//   - lire une commande : trois lignes, une par rouleau, l'objet n'est jamais nommé. Une mauvaise phrase sort quand même son
//     objet (c'est drôle), et l'on relit. Aides (Essai) : relire ; ce qui va bien ne bouge plus et une question porte sur une
//     ligne ; Plume tourne un rouleau, ou enlève des mots du dernier ; le dernier geste reste à l'enfant.
// La préférée part au village et y vit (src/invention-place.ts). Les textes : machine.textes.ts ; les gestes : la page (Hote).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { montrerBoutons } from './boutons'
import { AU_REVOIR, BOUTONS, CA_MARCHE, COMMANDES, INSTALLER, JUSTE, LIBRE, LIS_COMMANDE, LUE, NOTES, PLUS_DE_COMMANDE, PLUS_TARD, PROPOSER, QUE_FAIRE, REGLE, REPROPOSER, ROULEAUX, SORTIES, TITRES, type Commande, type Phrase } from './machine.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'
import { proposer } from './proposer'
import { DELAIS, relancer } from './relance'

export const JEU = 'machine'
export interface Hote {
  dire: Dire
  taire(): void
  /** Les écureuils appellent, de leur cabane ; l'image les montre. */
  appeler(): Promise<void>
  /** On passe sur la terrasse, devant la machine. */
  entrer(): Promise<void>
  tourner(rouleau: number, morceau: number): void
  fabriquer(p: Phrase): Promise<void>
  regarder(pres: boolean): Promise<void>
  /** Retour sur le sentier (`dedans` : on était sur la terrasse). */
  sortir(dedans: boolean): Promise<void>
}

// ─── Ce qui reste (le registre) ──────────────────────────────────────────────────────────────────────────────────
const estPhrase = (t: unknown): t is Phrase => Array.isArray(t) && t.length === 3 && t.every((k, r) => Number.isInteger(k) && k >= 0 && k < ROULEAUX[r].length)
/** Combien d'inventions, les commandes réussies, la préférée (vide : aucune). */
type Rangee = { faites: number; commandes: string[]; preferee: number[] }
const estTraceMachine = (t: Trace): t is Rangee => {
  const o = t as Record<string, unknown>
  return !!t && typeof t === 'object' && !Array.isArray(t) && typeof o.faites === 'number' && Array.isArray(o.commandes) && o.commandes.every((c) => typeof c === 'string') && Array.isArray(o.preferee)
}
const lire = (): Rangee => annexes.trace(JEU, estTraceMachine) ?? { faites: 0, commandes: [], preferee: [] }
/** L'invention qui vit au village, ou null (la fête s'en servira aussi). */
export const preferee = (): Phrase | null => { const p = lire().preferee; return estPhrase(p) ? p : null }

// ─── Une commande, et ses aides ──────────────────────────────────────────────────────────────────────────────────
export type Reponse = { type: 'juste' } | { type: 'autre' } | { type: 'question' | 'tourne' | 'moins'; rouleau: number }
export class Essai {
  erreurs = 0
  /** Les rouleaux justes, qui ne bougent plus (à partir de la deuxième erreur). */
  readonly sures = new Set<number>()
  /** Les morceaux qui restent sur chaque rouleau. */
  readonly restent: number[][]
  constructor(readonly bonne: Phrase, public phrase: Phrase) { this.restent = ROULEAUX.map((l) => l.map((_, i) => i)) }
  /** Le morceau d'après (ou d'avant) sur un rouleau. */
  tourner(r: number, sens: 1 | -1): number {
    if (this.sures.has(r)) return this.phrase[r]
    const l = this.restent[r], i = l.indexOf(this.phrase[r])
    return (this.phrase[r] = l[(i + sens + l.length) % l.length])
  }
  get faux(): number[] { return this.bonne.flatMap((b, r) => (this.phrase[r] === b ? [] : [r])) }
  tirer(): Reponse {
    const f = this.faux
    if (!f.length) return { type: 'juste' }
    this.erreurs++
    if (this.erreurs === 1) return { type: 'autre' }
    this.figer()
    if (this.erreurs === 2) return { type: 'question', rouleau: f[0] }
    if (f.length > 1) { this.phrase[f[0]] = this.bonne[f[0]]; this.figer(); return { type: 'tourne', rouleau: f[0] } }
    // Le dernier rouleau : il perd deux mots faux à chaque fois ; il en reste toujours au moins deux.
    const r = f[0], faux = this.restent[r].filter((k) => k !== this.bonne[r] && k !== this.phrase[r])
    if (!faux.length) return { type: 'question', rouleau: r }
    this.restent[r] = this.restent[r].filter((k) => !faux.slice(0, 2).includes(k))
    return { type: 'moins', rouleau: r }
  }
  private figer(): void { this.bonne.forEach((b, r) => { if (this.phrase[r] === b) this.sures.add(r) }) }
}

// ─── Le panneau : trois rouleaux et le levier ────────────────────────────────────────────────────────────────────
/** Un départ qui n'est jamais la bonne phrase, ni la même que la dernière fois. */
export const depart = (n: number, bonne?: Phrase): Phrase => [0, 1, 2].map((r) => { const l = ROULEAUX[r].length, k = (n * (r + 2) + r * 2 + 1) % l; return bonne && k === bonne[r] ? (k + 1) % l : k }) as Phrase

/** L'enfant écrit une phrase et tire le levier ; rend ce qui est sorti, ou null s'il a arrêté. Pour une commande, il recommence
 *  jusqu'à la bonne. */
function composer(h: Hote, n: number, c?: Commande): Promise<Phrase | null> {
  const e = new Essai(c?.bonne ?? [0, 0, 0], depart(n, c?.bonne))
  let occupe = false
  return new Promise((rendre) => {
    const finir = (x: Phrase | null) => { p.fermer(); rendre(x) }
    const p = ouvrirPanneau({ titre: c ? TITRES.commande : TITRES.libre, classe: 'machine', dire: h.dire, arreter: () => { if (!occupe) finir(null) } })
    if (c) {
      const billet = element('div', 'machine-commande')
      c.lignes.forEach((l) => billet.append(element('p', '', l)))
      billet.append(element('p', 'signature', c.de))
      p.corps.append(billet)
    }
    const rang = element('div', 'machine-rouleaux')
    const mots = ROULEAUX.map((_, r) => {
      const boite = element('div', 'machine-rouleau')
      boite.dataset.rouleau = String(r)
      const fleche = (signe: string, sens: 1 | -1, nom: string) => { const b = bouton(signe, () => tourner(r, sens), 'machine-fleche'); b.setAttribute('aria-label', nom); return b }
      const mot = element('p', 'machine-mot')
      boite.append(fleche('▲', -1, 'Mot d’avant'), mot, fleche('▼', 1, 'Mot d’après'))
      rang.append(boite)
      return mot
    })
    const levier = bouton(BOUTONS.levier, () => void tirer(), 'vert machine-levier')
    rang.append(levier)
    p.corps.append(rang)
    function peindre(): void {
      mots.forEach((m, r) => {
        const sure = !!c && e.sures.has(r)
        m.textContent = ROULEAUX[r][e.phrase[r]].texte + (r === 2 ? '.' : '')
        m.parentElement!.classList.toggle('sure', sure)
        m.parentElement!.querySelectorAll('button').forEach((b) => (b.disabled = occupe || sure))
      })
      levier.disabled = occupe
    }
    function tourner(r: number, sens: 1 | -1): void {
      if (occupe) return
      h.tourner(r, e.tourner(r, sens))
      p.note('')
      peindre()
    }
    async function tirer(): Promise<void> {
      occupe = true
      p.note('')
      peindre()
      const x = [...e.phrase] as Phrase
      // Le levier est tiré : les écureuils lisent ce qui est écrit.
      void p.dire(...x.map((k, r): [string, string] => [LUE[r][k].qui, LUE[r][k].texte]))
      await h.fabriquer(x)
      const t = lire()
      annexes.noter(JEU, { ...t, faites: t.faites + 1 })
      const rep: Reponse = c ? e.tirer() : { type: 'juste' }
      if (rep.type === 'juste') { await attendreLecture(); return finir(x) }
      occupe = false
      trembler(rang)
      const suite = rep.type === 'autre' ? [NOTES.autre]
        : rep.type === 'tourne' ? [NOTES.tourne]
          : rep.type === 'moins' ? [NOTES.moins] : [...(e.sures.size && e.erreurs === 2 ? [NOTES.garde] : []), NOTES.question[rep.rouleau]]
      if (rep.type === 'tourne') h.tourner(rep.rouleau, e.phrase[rep.rouleau])
      p.note(suite.join(' '))
      peindre()
      void p.dire(...suite.map((s): [string, string] => ['plume', s]))
    }
    // La phrase juste se finit avant que le panneau se ferme (il se tairait).
    const attendreLecture = () => new Promise<void>((ok) => setTimeout(ok, 500))
    e.phrase.forEach((k, r) => h.tourner(r, k))
    peindre()
    if (c) void p.dire([LIS_COMMANDE.qui, LIS_COMMANDE.texte])
    else if (!annexes.vu('machine.regle')) void p.dire([REGLE.qui, REGLE.texte], [LIBRE.qui, LIBRE.texte])
    annexes.voir('machine.regle')
  })
}

/** Joue le jeu ; vrai si l'enfant est venu devant la machine. */
export async function jouerMachine(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const deja = annexes.vu(`propose.${JEU}`)
  if (!(await proposer({ jeu: JEU, qui: 'noisette', repliques: (deja ? REPROPOSER : PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.appeler(), oui: BOUTONS.oui, non: BOUTONS.non }))) {
    await dire(PLUS_TARD)
    await h.sortir(false)
    return false
  }
  await h.entrer()
  let derniere: Phrase | null = null, sorties = 0
  const inventer = async (): Promise<void> => {
    const premiere = !lire().faites
    const p = await composer(h, lire().faites)
    await h.regarder(!!p)
    if (!p) return
    derniere = p
    if (premiere) for (const r of CA_MARCHE) await dire(r)
    else await dire(SORTIES[sorties++ % SORTIES.length])
  }
  const commander = async (): Promise<void> => {
    const c = COMMANDES.find((x) => !lire().commandes.includes(x.id)) ?? COMMANDES[(annexes.lire().reussis[JEU] ?? 0) % COMMANDES.length]
    await h.regarder(false)
    const p = await composer(h, lire().faites, c)
    if (!p) return
    derniere = p
    await h.regarder(true)
    const t = lire(), neuve = !t.commandes.includes(c.id)
    if (neuve) annexes.noter(JEU, { ...t, commandes: [...t.commandes, c.id] })
    await dire(JUSTE[sorties++ % JUSTE.length])
    if (neuve && t.commandes.length + 1 === COMMANDES.length) await dire(PLUS_DE_COMMANDE)
    await gagnerTimbre(JEU, h.dire)
  }
  if (!lire().faites) await inventer()
  let dite = false
  for (;;) {
    const neuve = derniere && String(derniere) !== String(preferee() ?? '')
    const choix = montrerBoutons([
      { id: 'machine-commande', texte: BOUTONS.commande }, { id: 'machine-inventer', texte: BOUTONS.inventer },
      ...(neuve ? [{ id: 'machine-installer', texte: BOUTONS.installer }] : []), { id: 'machine-fini', texte: BOUTONS.fini },
    ])
    let parle = !dite
    const question = async () => { await dire(QUE_FAIRE) }
    if (!dite) { dite = true; void question().finally(() => { parle = false }) }
    relancer(choix, [{ apres: DELAIS[0], dire: question }], () => parle)
    const c = await choix
    if (parle) h.taire()
    if (c === 'machine-inventer') { await h.regarder(false); await inventer() }
    else if (c === 'machine-commande') await commander()
    else if (c === 'machine-installer') {
      annexes.noter(JEU, { ...lire(), preferee: [...derniere!] })
      await dire(INSTALLER)
    } else break
  }
  await dire(AU_REVOIR)
  await h.sortir(true)
  return true
}
