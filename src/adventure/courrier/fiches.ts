import { ARRIVAGE } from '../noyau/etat'
import type { Emotion } from '../noyau/emotions'
import type { Arrivage, Condition, Defi, Ecriture, Histoire, Issue, Moment, Objet } from '../noyau/types'
import { waitingMail, type ColisDuJour, type EnvoiDuJour, type LettreDuJour, type Tournee } from '../socle/courrier'
import type { DicteeDuJeu } from '../socle/dictables'

/**
 * Le courrier du jour, traduit en fiches que le moteur sait jouer.
 *
 * Le moteur ne connaît que des fiches. Ce fichier fabrique, pour chaque
 * courrier, ce qu'il lui faut (un objet, un défi, des moments, un arrivage) et
 * rend l'histoire agrandie. Trois sortes de courrier :
 * - la LETTRE À PORTER : l'enfant la lit, comprend à qui elle est destinée, et
 *   la remet à ce personnage là où il se trouve ; les autres la refusent, et
 *   elle revient dans la sacoche ;
 * - le PETIT MOT : il demande d'aller quelque part (parfois un jour ou à un
 *   moment précis) et d'y toucher quelque chose ;
 * - le COLIS : au bureau, un mot de ses dictées est dicté, l'enfant l'écrit
 *   sur l'étiquette.
 *
 * Aucun texte n'est inventé ici : le texte d'une lettre vient de celui qui
 * l'a écrite, et tout ce qu'un personnage dirait est marqué « à écrire ».
 */
export type Courrier =
  | { sorte: 'a-porter'; lettre: LettreDuJour; /** Le personnage à qui la remettre. */ pour: string; ecriture?: Ecriture }
  | {
      sorte: 'petit-mot'
      lettre: LettreDuJour
      /** Le lieu où le mot demande d'aller. */
      ou: string
      /** Ce que l'enfant y touche : un élément du décor ou un personnage. */
      sur: string
      /** Les moments de la journée où cela se fait (absent : n'importe quand). */
      quand?: string[]
      /** Le jour de la semaine que dit le mot (absent : n'importe quel jour). Le mot arrive alors la veille. */
      jour?: string
      /** D'autres choses à toucher, ailleurs ou au même endroit, où il ne se passe rien : sans elles, il suffirait de toucher ce qui s'allume. */
      leurres?: string[]
      ecriture?: Ecriture
    }
  | { sorte: 'colis'; colis: ColisDuJour }

/** Le bureau d'où part le courrier : où il est donné, par qui, et combien par jour. */
export interface Bureau {
  lieu: string
  /** Le personnage qui donne le courrier et qui dicte le mot des colis. */
  ancre: string
  parJour: number
  tranche: number
  /** Les mots qui disent un jour n'arrivent qu'à partir de ce jour de l'histoire (absent : dès le premier) : ils passent devant les autres, et prendraient la première journée. */
  motsDatesDes?: number
  /** Le courrier ne commence qu'à partir de là (absent : dès le début). */
  si?: Condition
}

/** Le courrier est donné une fois par jour de l'histoire ; ce qui est fait d'un courrier l'est une fois pour toutes. */
export const DISTRIBUE = 'courrier.distribue'
export const FAIT = 'courrier.fait'
export const DU_JOUR = 'courrier.du-jour'

export const envoiOf = (c: Courrier): EnvoiDuJour => (c.sorte === 'colis' ? c.colis : c.lettre)
export const mailId = (c: Courrier) => envoiOf(c).id
/** Le nom, dans les fiches, de l'objet et du défi d'un courrier. */
export const mailKey = (id: string) => `courrier.${id}`

const all = (cs: Condition[]): Condition | undefined => (cs.length === 0 ? undefined : cs.length === 1 ? cs[0] : { tous: cs })
const done = (id: string) => ({ evenement: FAIT, avec: { courrier: id } })

/** Les lieux fixes d'un personnage, parmi ceux déjà livrés. */
function placesOf(h: Histoire, personnage: string, tranche: number): string[] {
  const ou = h.personnages.find((p) => p.id === personnage)?.ou ?? {}
  const livres = new Set(h.lieux.filter((l) => l.tranche <= tranche).map((l) => l.id))
  return [...new Set(Object.values(ou).filter((l): l is string => l !== null && livres.has(l)))]
}

/** Là où se trouve ce que l'enfant touche : le lieu d'un élément, ou les lieux d'un personnage (qui doit alors être présent). */
function whereIs(h: Histoire, cible: string, tranche: number): { lieux: string[]; si: Condition[] } {
  const element = h.elements.find((e) => e.id === cible)
  if (element) return { lieux: [element.lieu], si: [] }
  return { lieux: placesOf(h, cible, tranche), si: [{ present: cible }] }
}

const letterDefi = (id: string, tranche: number, lettre: LettreDuJour, ecriture: Ecriture | undefined, but: string, attendu: Defi['attendu']): Defi => ({
  id: mailKey(id),
  tranche,
  but,
  attendu,
  consigne: ecriture ?? 'attachee',
  reponse: 'geste',
  // Une lettre n'a qu'un texte : il est écrit pour les dictées dont elle fait relire les mots.
  versions: { P1: { texte: lettre.texte }, P3: { texte: lettre.texte }, P5: { texte: lettre.texte } },
})

const letterObject = (id: string, nom: string, usage: string): Objet => ({ id: mailKey(id), nom, encombrant: false, usage, defi: mailKey(id) })

/** À l'arrivée, la lettre va dans la sacoche et son texte est gardé en toutes lettres : une lettre reçue ne change plus. */
const letterArrival = (id: string, si?: Condition): Arrivage => ({ id, ...(si ? { si } : {}), effets: [{ donner: mailKey(id) }, { figer: mailKey(id) }] })

/** Ce qu'un personnage dit : ce qui manque ici reste « à écrire » dans les fiches. */
export interface Replique { qui: string; texte: string; emotion?: Emotion }
export interface Repliques {
  /** En donnant le courrier du jour : avant qu'il aille dans la sacoche, puis après (la consigne). */
  duJour?: { avant: Replique[]; apres: Replique[] }
  /** Le colis : annoncé en donnant le courrier (`la`), et ce que dit le bureau une fois l'étiquette écrite (`fait`, chacune son tour). */
  colis?: { la: Replique; fait: Replique[] }
  /** Par lettre à porter : ce que dit celui qui la reçoit. */
  merci?: Record<string, Replique>
  /** Par personnage : ce qu'il dit d'une lettre qui n'est pas pour lui. */
  refus?: Record<string, Replique>
  /** Par petit mot : ce qui se dit quand c'est fait. */
  fait?: Record<string, Replique>
  /** Un petit mot en main, une chose touchée où il ne se passe rien (une personne, elle, dit son `refus`). */
  rienIci?: Replique
  /** Le bon endroit (ou la bonne personne, ailleurs), mais pas au moment que dit le mot : par petit mot, et sinon. */
  tropTot?: { mots?: Record<string, Replique>; sinon?: Replique }
}

export interface FichesDuCourrier {
  objets: Objet[]
  defis: Defi[]
  moments: Moment[]
  arrivages: Arrivage[]
  connaissances: string[]
}

/** Les fiches du courrier, à ajouter à une histoire. `dictees` : les dictées du jeu, pour les mots des colis. */
export function mailCards(h: Histoire, courrier: readonly Courrier[], bureau: Bureau, dictees: readonly DicteeDuJeu[], repliques: Repliques = {}): FichesDuCourrier {
  const T = bureau.tranche
  const nom = (id: string) => h.personnages.find((p) => p.id === id)?.nom ?? id
  const out: FichesDuCourrier = { objets: [], defis: [], moments: [], arrivages: [], connaissances: [] }
  if (!courrier.length) return out

  const colis = courrier.filter((c) => c.sorte === 'colis').map(mailId), aLire = courrier.filter((c) => c.sorte !== 'colis').map(mailId)
  // Ce qui se dit des lettres ne vaut que s'il en est arrivé ; ce qui se dit du colis, seulement le jour où il arrive.
  const uneLettre: Condition | undefined = repliques.colis && colis.length && aLire.length ? { un: aLire.map((id) => ({ possede: mailKey(id) })) } : undefined
  // (Le journal ne porte l'arrivée qu'une fois le moment fini : sue et pas encore écrite, elle est de cet instant.)
  const unColis: Condition = { un: colis.map((id) => ({ tous: [{ sait: mailKey(id) }, { non: { evenement: ARRIVAGE, avec: { quoi: id } } }] })) }

  // Le courrier du jour : une fois par jour de l'histoire, tant qu'il en reste à recevoir.
  out.moments.push({
    id: DU_JOUR,
    tranche: T,
    lieu: bureau.lieu,
    fois: 'repetable',
    ancre: bureau.ancre,
    si: { tous: [...(bureau.si ? [bureau.si] : []), { arrivage: true }, { evenement: DISTRIBUE, aujourdhui: true, max: 0 }] },
    pas: [
      ...(repliques.duJour ? repliques.duJour.avant.map((r) => ({ t: 'dit' as const, ...r })) : [{ t: 'a-ecrire' as const, quoi: `ce qu’on voit et ce que dit ${nom(bureau.ancre)} en donnant le courrier du jour` }]),
      { t: 'effets', effets: [{ distribuer: bureau.parJour }, { evenement: DISTRIBUE }] },
      ...(repliques.duJour?.apres ?? []).map((r) => ({ t: 'dit' as const, ...r, consigne: true, ...(uneLettre ? { si: uneLettre } : {}) })),
      ...(repliques.colis && colis.length ? [{ t: 'dit' as const, ...repliques.colis.la, si: unColis }] : []),
    ],
  })

  for (const c of courrier) {
    const id = mailId(c)
    const cle = mailKey(id)
    if (c.sorte === 'a-porter') {
      out.objets.push(letterObject(id, 'une lettre à porter', 'à remettre à celui à qui elle est écrite'))
      out.defis.push(letterDefi(id, T, c.lettre, c.ecriture, 'comprendre en lisant à qui la lettre est destinée, puis la lui remettre', { type: 'personnage', valeur: c.pour }))
      out.arrivages.push(letterArrival(id))
      out.moments.push({
        id: `porter.${id}`,
        tranche: T,
        lieu: placesOf(h, c.pour, T),
        fois: 'une',
        si: { tous: [{ possede: cle }, { present: c.pour }] },
        pas: [
          { t: 'geste', geste: 'glisser', sur: c.pour, objet: cle, defi: cle, issues: [{ id: 'remise', effets: [{ retirer: cle }, { evenement: FAIT, avec: { courrier: id } }] }] },
          repliques.merci?.[id] ? { t: 'dit', ...repliques.merci[id] } : { t: 'a-ecrire', quoi: `ce que fait et dit ${nom(c.pour)} en recevant la lettre ${id}` },
        ],
      })
      // Les autres habitants la refusent : rien ne change, la lettre reste dans la sacoche.
      for (const autre of h.personnages) {
        const lieux = placesOf(h, autre.id, T)
        if (autre.id === c.pour || !lieux.length) continue
        const refus: Issue = { id: 'pas-pour-moi', aide: true, ...(repliques.refus?.[autre.id] ? { dit: repliques.refus[autre.id] } : { aEcrire: `ce que dit ${autre.nom} quand une lettre n’est pas pour lui (la lettre revient dans la sacoche)` }) }
        out.moments.push({
          id: `refuser.${id}.${autre.id}`,
          tranche: T,
          lieu: lieux,
          fois: 'repetable',
          si: { tous: [{ possede: cle }, { present: autre.id }] },
          pas: [{ t: 'geste', geste: 'glisser', sur: autre.id, objet: cle, defi: cle, issues: [refus] }],
        })
      }
    } else if (c.sorte === 'petit-mot') {
      out.objets.push(letterObject(id, 'un petit mot', 'il demande d’aller quelque part'))
      out.defis.push(letterDefi(id, T, c.lettre, c.ecriture, 'comprendre en lisant où aller, et quand, puis y toucher ce que dit le mot', { type: 'lieu', valeur: [c.ou] }))
      // Un mot qui dit un jour arrive la veille : l'enfant n'a qu'une nuit à attendre.
      const jours = h.temps.jours
      const veille = c.jour !== undefined && jours.includes(c.jour) ? jours[(jours.indexOf(c.jour) - 1 + jours.length) % jours.length] : undefined
      out.arrivages.push(letterArrival(id, veille ? all([{ jour: [veille] }, ...(bureau.motsDatesDes ? [{ jourMin: bureau.motsDatesDes }] : [])]) : undefined))
      const cible = whereIs(h, c.sur, T)
      const bonMoment = all([...(c.jour !== undefined ? [{ jour: [c.jour] }] : []), ...(c.quand ? [{ moment: c.quand }] : [])])
      const fait: Issue = { id: 'fait', ...(bonMoment ? { si: bonMoment } : {}), effets: [{ retirer: cle }, { evenement: FAIT, avec: { courrier: id } }] }
      // Au bon endroit mais pas au bon moment : rien ne se passe, le mot reste dans la sacoche.
      const ditTropTot = repliques.tropTot?.mots?.[id] ?? repliques.tropTot?.sinon
      const texteTropTot = ditTropTot ? { dit: ditTropTot } : { aEcrire: 'ce que dit Plume quand c’est le bon endroit mais pas le bon moment' }
      const tropTot: Issue[] = bonMoment ? [{ id: 'pas-maintenant', aide: true, si: { non: bonMoment }, ...texteTropTot }] : []
      out.moments.push({
        id: `suivre.${id}`,
        tranche: T,
        lieu: [c.ou],
        fois: 'une',
        si: all([{ possede: cle }, ...cible.si]),
        pas: [
          { t: 'geste', geste: 'toucher', sur: c.sur, defi: cle, issues: [fait, ...tropTot] },
          repliques.fait?.[id] ? { t: 'dit', ...repliques.fait[id] } : { t: 'a-ecrire', quoi: `ce qui se passe quand Plume fait ce que demande le petit mot ${id}` },
        ],
      })
      // Quelqu'un que le mot fait trouver ailleurs à une autre heure : là où il est maintenant, il répond aussi.
      const ailleurs = bonMoment && !h.elements.some((e) => e.id === c.sur) ? cible.lieux.filter((l) => l !== c.ou) : []
      if (ailleurs.length) out.moments.push({
        id: `chercher.${id}.${c.sur}`,
        tranche: T,
        lieu: ailleurs,
        fois: 'repetable',
        si: all([{ possede: cle }, ...cible.si]),
        pas: [{ t: 'geste', geste: 'toucher', sur: c.sur, defi: cle, issues: [{ id: 'pas-ici', aide: true, ...texteTropTot }] }],
      })
      for (const leurre of c.leurres ?? []) {
        const la = whereIs(h, leurre, T)
        const dit = repliques.refus?.[leurre] ?? repliques.rienIci
        out.moments.push({
          id: `chercher.${id}.${leurre}`,
          tranche: T,
          lieu: la.lieux,
          fois: 'repetable',
          si: all([{ possede: cle }, ...la.si]),
          pas: [{ t: 'geste', geste: 'toucher', sur: leurre, defi: cle, issues: [{ id: 'rien-ici', aide: true, ...(dit ? { dit } : { aEcrire: 'ce que dit Plume quand ce n’est pas le bon endroit' }) }] }],
        })
      }
    } else {
      const textes = c.colis.mots.flatMap((m) => dictees.find((d) => d.id === m.dictee)?.words.find((w) => w.id === m.mot)?.text.trim() ?? [])
      out.defis.push({
        id: cle,
        tranche: T,
        but: `écrire sur l’étiquette du colis le mot dicté par ${nom(bureau.ancre)} (un mot des dictées du colis, le moins sûr d’abord)`,
        attendu: { type: 'ecrire-mot-dicte', parmi: textes },
        consigne: 'dite',
        reponse: 'ecrite',
        facultatif: true,
        versions: {},
      })
      // Le colis reste au bureau : rien ne va dans la sacoche, son arrivée est notée au journal.
      if (repliques.colis) out.connaissances.push(cle)
      out.arrivages.push({ id, effets: repliques.colis ? [{ apprendre: cle }] : [] })
      out.moments.push({
        id: `etiqueter.${id}`,
        tranche: T,
        lieu: bureau.lieu,
        fois: 'une',
        ancre: bureau.ancre,
        si: { tous: [{ evenement: ARRIVAGE, avec: { quoi: id } }, { non: done(id) }] },
        pas: [
          { t: 'defi', defi: cle },
          // (Fait dès que l'étiquette est écrite : la réplique vient après.)
          { t: 'effets', effets: [{ evenement: FAIT, avec: { courrier: id } }] },
          repliques.colis ? { t: 'dit', ...repliques.colis.fait[colis.indexOf(id) % repliques.colis.fait.length] } : { t: 'a-ecrire', quoi: `ce que devient le colis ${id} une fois l’étiquette écrite` },
        ],
      })
    }
  }
  return out
}

/** L'histoire avec son courrier : les fiches du courrier s'ajoutent, rien n'est retiré. */
export function withMail(h: Histoire, courrier: readonly Courrier[], bureau: Bureau, dictees: readonly DicteeDuJeu[], repliques: Repliques = {}): Histoire {
  const f = mailCards(h, courrier, bureau, dictees, repliques)
  return { ...h, objets: [...h.objets, ...f.objets], defis: [...h.defis, ...f.defis], moments: [...h.moments, ...f.moments], arrivages: [...(h.arrivages ?? []), ...f.arrivages], connaissances: [...h.connaissances, ...f.connaissances] }
}

/**
 * Le courrier qui attend cet enfant, dans l'ordre où il arrivera : ouvert par
 * ses étoiles, les mots les moins sûrs d'abord. C'est ce que l'écran passe au
 * moteur (`Contexte.arrivages`) ; le moteur retire lui-même ce qui est déjà arrivé.
 */
export const waitingIds = (courrier: readonly Courrier[], t: Tournee): string[] => waitingMail(courrier.map(envoiOf), t).map((e) => e.id)

/** Ce qu'il reste à faire d'un courrier déjà arrivé, d'après le journal d'une partie. */
export function mailStatus(courrier: readonly Courrier[], journal: { evenements: { id: string; avec?: Record<string, string> }[] }[]): { arrives: string[]; faits: string[] } {
  const ids = new Set(courrier.map(mailId))
  const arrives: string[] = []
  const faits: string[] = []
  for (const e of journal) for (const ev of e.evenements) {
    if (ev.id === ARRIVAGE && ev.avec?.quoi && ids.has(ev.avec.quoi)) arrives.push(ev.avec.quoi)
    if (ev.id === FAIT && ev.avec?.courrier && ids.has(ev.avec.courrier)) faits.push(ev.avec.courrier)
  }
  return { arrives, faits }
}

export interface ProblemeCourrier {
  ou: string
  quoi: string
}

/**
 * Ce qu'un courrier demande doit être possible dans l'histoire telle qu'elle
 * est livrée : le destinataire a un lieu, le petit mot envoie dans un lieu qui
 * existe, ce qu'il fait toucher s'y trouve, au moment qu'il dit. Le
 * vérificateur du moteur contrôle ensuite les fiches fabriquées.
 */
export function mailProblems(h: Histoire, courrier: readonly Courrier[], bureau: Bureau): ProblemeCourrier[] {
  const out: ProblemeCourrier[] = []
  const livre = (lieu: string) => h.lieux.some((l) => l.id === lieu && l.tranche <= bureau.tranche)
  if (!livre(bureau.lieu)) out.push({ ou: 'bureau', quoi: `lieu inconnu ou pas encore livré : ${bureau.lieu}` })
  if (!placesOf(h, bureau.ancre, bureau.tranche).includes(bureau.lieu)) out.push({ ou: 'bureau', quoi: `${bureau.ancre} ne se tient jamais dans ${bureau.lieu}` })
  if (!Number.isInteger(bureau.parJour) || bureau.parJour < 1) out.push({ ou: 'bureau', quoi: 'il faut au moins un courrier par jour' })
  const vus = new Set<string>()
  for (const c of courrier) {
    const id = mailId(c)
    const ou = `courrier ${id}`
    if (vus.has(id)) out.push({ ou, quoi: 'identifiant déjà pris' })
    vus.add(id)
    if (c.sorte === 'a-porter') {
      if (!h.personnages.some((p) => p.id === c.pour)) out.push({ ou, quoi: `destinataire inconnu : ${c.pour}` })
      else if (!placesOf(h, c.pour, bureau.tranche).length) out.push({ ou, quoi: `${c.pour} n’a pas de lieu où le trouver (dans ce qui est livré)` })
    } else if (c.sorte === 'petit-mot') {
      if (!livre(c.ou)) out.push({ ou, quoi: `lieu inconnu ou pas encore livré : ${c.ou}` })
      if (c.jour !== undefined && !h.temps.jours.includes(c.jour)) out.push({ ou, quoi: `jour inconnu : ${c.jour}` })
      for (const m of c.quand ?? []) if (!h.temps.moments.includes(m)) out.push({ ou, quoi: `moment de la journée inconnu : ${m}` })
      for (const [quoi, cible] of [['ce qu’il fait toucher', c.sur], ...(c.leurres ?? []).map((l) => ['le leurre', l])]) {
        const element = h.elements.find((e) => e.id === cible)
        const personne = h.personnages.find((p) => p.id === cible)
        if (!element && !personne) out.push({ ou, quoi: `${quoi} est inconnu : ${cible}` })
        else if (personne && !placesOf(h, cible, bureau.tranche).length) out.push({ ou, quoi: `${cible} n’a pas de lieu où le trouver` })
      }
      const element = h.elements.find((e) => e.id === c.sur)
      const personne = h.personnages.find((p) => p.id === c.sur)
      if (element && element.lieu !== c.ou) out.push({ ou, quoi: `${c.sur} n’est pas dans ${c.ou}` })
      if (!element && personne) {
        const moments = c.quand ?? h.temps.moments
        if (!moments.some((m) => personne.ou?.[m] === c.ou)) out.push({ ou, quoi: `${c.sur} n’est jamais dans ${c.ou} au moment que dit le mot` })
      }
      if ((c.leurres ?? []).includes(c.sur)) out.push({ ou, quoi: 'la bonne réponse est aussi dans les leurres' })
    } else if (!c.colis.mots.length) out.push({ ou, quoi: 'aucun mot à dicter' })
  }
  return out
}
