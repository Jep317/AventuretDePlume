import { forceMoment } from './actions'
import { ARRIVAGE, evalCondition, newGame } from './etat'
import { QUI_CASE } from './types'
import type { Condition, Contexte, Effet, FaitDef, Histoire, Moment, Valeur, VersionTexte, VueDef } from './types'

/**
 * Le vérificateur lit toutes les fiches et refuse une fiche fausse.
 * - `erreurs` : la fiche est fausse, la mise en ligne est bloquée ;
 * - `manques` : un texte reste à écrire (il n'est jamais inventé pendant le développement).
 */
export interface Probleme {
  ou: string
  quoi: string
}

export interface Rapport {
  erreurs: Probleme[]
  manques: Probleme[]
}

/** Ce que le jeu connaît en dehors de l'histoire. */
export interface Jeu {
  compagnons: string[]
  vestiaire: string[]
  /**
   * Quand `h` n'est que le début livré d'une histoire : l'histoire entière.
   * Le monde est déjà décrit en entier ; ce que la suite écrira (un fait, un
   * événement) n'est pas une erreur du début.
   */
  entiere?: Histoire
}

const ID = /^[a-z0-9]+([.-][a-z0-9]+)*$/
const loose = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase()

function allowed(def: { valeurs: Valeur[] | 'nombre' | 'oui-non' }, v: Valeur): boolean {
  if (def.valeurs === 'nombre') return typeof v === 'number'
  if (def.valeurs === 'oui-non') return typeof v === 'boolean'
  return def.valeurs.includes(v)
}

export function verify(h: Histoire, jeu: Jeu): Rapport {
  const erreurs: Probleme[] = []
  const manques: Probleme[] = []
  const err = (ou: string, quoi: string) => erreurs.push({ ou, quoi })

  // ─── Identifiants ───
  const sets = {
    faits: new Map<string, FaitDef>(),
    vues: new Map<string, VueDef>(),
    lieux: new Set<string>(),
    elements: new Set<string>(),
    personnages: new Set<string>(),
    objets: new Map<string, boolean>(),
    capacites: new Set<string>(),
    recompenses: new Set<string>(),
    moments: new Map<string, Moment>(),
    defis: new Set<string>(),
    reperes: new Set<string>(),
    connaissances: new Set<string>(),
  }
  const declare = (kind: string, id: string, seen: { has(k: string): boolean }) => {
    if (!ID.test(id)) err(`${kind} ${id}`, 'identifiant invalide (minuscules sans accent, chiffres, points et tirets)')
    if (seen.has(id)) err(`${kind} ${id}`, 'identifiant en double')
  }
  for (const f of h.faits) { declare('fait', f.id, sets.faits); sets.faits.set(f.id, f) }
  for (const v of h.vues) { declare('vue', v.id, sets.vues); if (sets.faits.has(v.id)) err(`vue ${v.id}`, 'porte le nom d\u2019un fait'); sets.vues.set(v.id, v) }
  for (const l of h.lieux) { declare('lieu', l.id, sets.lieux); sets.lieux.add(l.id) }
  for (const e of h.elements) { declare('element', e.id, sets.elements); sets.elements.add(e.id) }
  for (const p of h.personnages) { declare('personnage', p.id, sets.personnages); sets.personnages.add(p.id) }
  for (const o of h.objets) { declare('objet', o.id, sets.objets); sets.objets.set(o.id, o.encombrant) }
  for (const c of h.capacites) { declare('capacite', c.id, sets.capacites); sets.capacites.add(c.id) }
  for (const r of h.recompenses) { declare('recompense', r.id, sets.recompenses); sets.recompenses.add(r.id) }
  for (const m of h.moments) { declare('moment', m.id, sets.moments); sets.moments.set(m.id, m) }
  for (const d of h.defis) { declare('defi', d.id, sets.defis); sets.defis.add(d.id) }
  for (const r of h.temps.reperes) { declare('repere', r.id, sets.reperes); sets.reperes.add(r.id) }
  for (const c of h.connaissances) { declare('connaissance', c, sets.connaissances); sets.connaissances.add(c) }

  // ─── Le temps ───
  const moments = h.temps.moments
  if (!moments.length || new Set(moments).size !== moments.length) err('temps', 'moments de la journée vides ou en double')
  for (const m of moments) if (!h.temps.boutons[m]) err('temps', `pas de bouton d\u2019attente pour « ${m} »`)
  if (!h.temps.boutonDormir) err('temps', 'pas de bouton pour dormir')
  if (!h.temps.jours.length) err('temps', 'pas de noms de jours')
  for (const r of h.temps.reperes) {
    if (!moments.includes(r.moment)) err(`repere ${r.id}`, `moment inconnu : ${r.moment}`)
    if (!r.bouton) err(`repere ${r.id}`, 'pas de bouton d\u2019attente')
  }
  if (!sets.lieux.has(h.depart.lieu)) err('depart', `lieu inconnu : ${h.depart.lieu}`)
  if (!moments.includes(h.depart.moment)) err('depart', `moment inconnu : ${h.depart.moment}`)
  const isTime = (cible: string) => sets.reperes.has(cible) || moments.includes(cible)
  /** Les défis de l'histoire entière : un objet ou un arrivage du monde peut porter un texte d'une tranche suivante. */
  const allDefis = new Map((jeu.entiere ?? h).defis.map((d) => [d.id, d]))

  // ─── Ce que les effets produisent (pour vérifier ce que les conditions citent) ───
  const emitters = new Map<string, Set<string>>() // événement → moments qui l'écrivent
  const emitTranche = new Map<string, number>()
  const learnTranche = new Map<string, number>()
  const written = new Map<string, Set<Valeur>>() // fait → valeurs écrites par un effet
  const added = new Set<string>()
  const given = new Set<string>()
  const lower = (map: Map<string, number>, k: string, t: number) => map.set(k, Math.min(map.get(k) ?? Infinity, t))
  const arrivages = (jeu.entiere ?? h).arrivages ?? []
  const distributeurs = new Set<string>()
  const collect = (m: Moment, effets: Effet[] | undefined, viaArrivage = false) => {
    for (const e of effets ?? []) {
      if ('si' in e) { collect(m, e.alors, viaArrivage); collect(m, e.sinon, viaArrivage) }
      else if ('evenement' in e) { emitters.set(e.evenement, (emitters.get(e.evenement) ?? new Set()).add(m.id)); lower(emitTranche, e.evenement, m.tranche) }
      else if ('apprendre' in e) lower(learnTranche, e.apprendre, m.tranche)
      else if ('mettre' in e) written.set(e.mettre, (written.get(e.mettre) ?? new Set()).add(e.a))
      else if ('ajouter' in e) added.add(e.ajouter)
      else if ('donner' in e) given.add(e.donner)
      else if ('distribuer' in e && !viaArrivage) {
        // Le moment qui distribue écrit l'événement d'arrivée, et tout ce que les arrivages changent.
        emitters.set(ARRIVAGE, (emitters.get(ARRIVAGE) ?? new Set()).add(m.id))
        lower(emitTranche, ARRIVAGE, m.tranche)
        distributeurs.add(m.id)
        for (const a of arrivages) collect(m, a.effets, true)
      }
    }
  }
  for (const m of (jeu.entiere ?? h).moments) for (const p of m.pas) {
    if (p.t === 'effets') collect(m, p.effets)
    if (p.t === 'geste') for (const o of p.issues) collect(m, o.effets)
    if (p.t === 'choix') for (const o of p.options) collect(m, o.effets)
  }

  // ─── Conditions ───
  const checkValue = (ou: string, id: string, def: { valeurs: Valeur[] | 'nombre' | 'oui-non' } | undefined, c: { vaut?: Valeur; parmi?: Valeur[] }) => {
    if (!def) return
    for (const v of c.parmi ?? (c.vaut === undefined ? [] : [c.vaut])) if (!allowed(def, v)) err(ou, `valeur impossible pour ${id} : ${String(v)}`)
    if (c.vaut === undefined && !c.parmi && def.valeurs !== 'oui-non' && def.valeurs !== 'nombre') err(ou, `${id} : il faut dire quelle valeur est attendue`)
  }
  const checkCondition = (ou: string, c: Condition, tranche?: number) => {
    if ('tous' in c) return c.tous.forEach((x) => checkCondition(ou, x, tranche))
    if ('un' in c) return c.un.forEach((x) => checkCondition(ou, x, tranche))
    if ('non' in c) return checkCondition(ou, c.non, undefined) // « pas encore » peut citer la suite de l'histoire
    if ('fait' in c) {
      const def = sets.faits.get(c.fait)
      if (!def) return err(ou, `fait inconnu : ${c.fait}`)
      if ((c.min !== undefined || c.max !== undefined) && def.valeurs !== 'nombre') err(ou, `${c.fait} n\u2019est pas un nombre`)
      if (c.min === undefined && c.max === undefined) checkValue(ou, c.fait, def, c)
      // Une valeur attendue doit pouvoir arriver : écrite par un effet, ou valeur de départ.
      for (const v of c.parmi ?? [c.vaut === undefined ? true : c.vaut]) {
        if (def.valeurs === 'nombre' || def.provisoire || c.min !== undefined || c.max !== undefined) continue
        if (v !== def.depart && !written.get(c.fait)?.has(v)) err(ou, `${c.fait} ne prend jamais la valeur ${String(v)}`)
      }
      return
    }
    if ('aDure' in c) {
      const def = sets.faits.get(c.aDure)
      if (!def) return err(ou, `fait inconnu : ${c.aDure}`)
      return checkValue(ou, c.aDure, def, c)
    }
    if ('egaux' in c) return c.egaux.forEach((f) => { if (!sets.faits.has(f)) err(ou, `fait inconnu : ${f}`) })
    if ('vue' in c) {
      const def = sets.vues.get(c.vue)
      if (!def) return err(ou, `vue inconnue : ${c.vue}`)
      return checkValue(ou, c.vue, def, c)
    }
    if ('evenement' in c) {
      if (!emitters.has(c.evenement)) return err(ou, `événement jamais écrit : ${c.evenement}`)
      if (tranche !== undefined && (emitTranche.get(c.evenement) ?? 0) > tranche) err(ou, `dépend de l\u2019événement ${c.evenement}, qui n\u2019arrive qu\u2019à une tranche suivante`)
      return
    }
    if ('joue' in c) {
      const m = sets.moments.get(c.joue)
      if (!m) return err(ou, `moment inconnu : ${c.joue}`)
      if (tranche !== undefined && m.tranche > tranche) err(ou, `dépend du moment ${c.joue}, d\u2019une tranche suivante`)
      return
    }
    if ('sait' in c) {
      if (!sets.connaissances.has(c.sait)) return err(ou, `connaissance inconnue : ${c.sait}`)
      if (!learnTranche.has(c.sait)) return err(ou, `connaissance jamais apprise : ${c.sait}`)
      if (tranche !== undefined && (learnTranche.get(c.sait) ?? 0) > tranche) err(ou, `dépend de ${c.sait}, appris à une tranche suivante`)
      return
    }
    if ('possede' in c) {
      if (!sets.objets.has(c.possede)) return err(ou, `objet inconnu : ${c.possede}`)
      if (sets.objets.get(c.possede)) err(ou, `${c.possede} est encombrant : il se porte, il ne va pas dans la sacoche`)
      if (!given.has(c.possede)) err(ou, `objet jamais donné : ${c.possede}`)
      return
    }
    if ('porte' in c) {
      if (!sets.objets.has(c.porte)) return err(ou, `objet inconnu : ${c.porte}`)
      if (!sets.objets.get(c.porte)) err(ou, `${c.porte} n\u2019est pas encombrant : il va dans la sacoche`)
      return
    }
    if ('mainsLibres' in c) return
    if ('capacite' in c) { if (!sets.capacites.has(c.capacite)) err(ou, `capacité inconnue : ${c.capacite}`); return }
    if ('avec' in c) { if (!sets.personnages.has(c.avec)) err(ou, `personnage inconnu : ${c.avec}`); return }
    if ('present' in c) {
      const p = h.personnages.find((x) => x.id === c.present)
      if (!p) err(ou, `personnage inconnu : ${c.present}`)
      else if (!Object.values(p.ou ?? {}).some((l) => l)) err(ou, `${c.present} n\u2019est jamais dans un lieu fixe`)
      return
    }
    if ('lieu' in c) { if (!sets.lieux.has(c.lieu)) err(ou, `lieu inconnu : ${c.lieu}`); return }
    if ('moment' in c) { for (const m of c.moment) if (!moments.includes(m)) err(ou, `moment de la journée inconnu : ${m}`); return }
    if ('repere' in c) { if (!sets.reperes.has(c.repere)) err(ou, `repère inconnu : ${c.repere}`); return }
    if ('jour' in c) { for (const j of c.jour) if (!h.temps.jours.includes(j)) err(ou, `nom de jour inconnu : ${j}`); return }
    if ('arrivage' in c) { if (!arrivages.length) err(ou, 'attend un arrivage, mais l\u2019histoire n\u2019en a aucun'); return }
  }

  // ─── Effets ───
  const checkEffects = (ou: string, effets: Effet[] | undefined, tranche: number, sceneOnly = false) => {
    for (const e of effets ?? []) {
      if ('si' in e) { checkCondition(ou, e.si, tranche); checkEffects(ou, e.alors, tranche, sceneOnly); checkEffects(ou, e.sinon, tranche, sceneOnly); continue }
      if (sceneOnly && !('evenement' in e)) err(ou, 'une scène montre, elle ne change rien au monde')
      if ('mettre' in e) {
        const def = sets.faits.get(e.mettre)
        if (!def) { err(ou, `fait inconnu : ${e.mettre}`); continue }
        if (!allowed(def, e.a)) err(ou, `valeur impossible pour ${e.mettre} : ${String(e.a)}`)
        if (def.definitif && !def.definitif.includes(e.a)) err(ou, `${e.mettre} = ${String(e.a)} pourrait défaire ce qui ne se défait jamais`)
      } else if ('ajouter' in e) {
        const def = sets.faits.get(e.ajouter)
        if (!def) err(ou, `fait inconnu : ${e.ajouter}`)
        else if (def.valeurs !== 'nombre') err(ou, `${e.ajouter} n\u2019est pas un nombre`)
      } else if ('evenement' in e) {
        if (!ID.test(e.evenement)) err(ou, `identifiant d\u2019événement invalide : ${e.evenement}`)
      } else if ('apprendre' in e) {
        if (!sets.connaissances.has(e.apprendre)) err(ou, `connaissance inconnue : ${e.apprendre}`)
      } else if ('donner' in e || 'retirer' in e) {
        const id = 'donner' in e ? e.donner : e.retirer
        if (!sets.objets.has(id)) err(ou, `objet inconnu : ${id}`)
        else if (sets.objets.get(id)) err(ou, `${id} est encombrant : il se prend dans les ailes`)
      } else if ('prendre' in e || 'poser' in e) {
        const id = 'prendre' in e ? e.prendre : e.poser
        if (!sets.objets.has(id)) err(ou, `objet inconnu : ${id}`)
        else if (!sets.objets.get(id)) err(ou, `${id} n\u2019est pas encombrant : il se donne`)
      } else if ('recompense' in e) {
        if (!sets.recompenses.has(e.recompense)) err(ou, `récompense inconnue : ${e.recompense}`)
      } else if ('aller' in e) {
        if (!sets.lieux.has(e.aller)) err(ou, `lieu inconnu : ${e.aller}`)
      } else if ('accompagne' in e) {
        if (e.accompagne !== null && !sets.personnages.has(e.accompagne)) err(ou, `personnage inconnu : ${e.accompagne}`)
      } else if ('attendre' in e) {
        if (!isTime(e.attendre)) err(ou, `attente inconnue : ${e.attendre}`)
      } else if ('distribuer' in e) {
        if (!Number.isInteger(e.distribuer) || e.distribuer < 1) err(ou, `on distribue au moins un arrivage (ici ${e.distribuer})`)
        if (!arrivages.length) err(ou, 'distribue des arrivages, mais l\u2019histoire n\u2019en a aucun')
      } else if ('figer' in e) {
        if (!allDefis.has(e.figer)) err(ou, `défi inconnu : ${e.figer}`)
      }
    }
  }

  // ─── Faits et vues ───
  for (const f of h.faits) {
    if (!allowed(f, f.depart)) err(`fait ${f.id}`, `valeur de départ impossible : ${String(f.depart)}`)
    for (const v of f.definitif ?? []) if (!allowed(f, v)) err(`fait ${f.id}`, `valeur définitive impossible : ${String(v)}`)
  }
  const viewDeps = (c: Condition, out: string[]) => {
    if ('tous' in c) c.tous.forEach((x) => viewDeps(x, out))
    else if ('un' in c) c.un.forEach((x) => viewDeps(x, out))
    else if ('non' in c) viewDeps(c.non, out)
    else if ('vue' in c) out.push(c.vue)
    return out
  }
  for (const v of h.vues) {
    const ou = `vue ${v.id}`
    if (!allowed(v, v.defaut)) err(ou, `valeur par défaut impossible : ${String(v.defaut)}`)
    for (const r of v.regles) {
      if (!allowed(v, r.vaut)) err(ou, `valeur impossible : ${String(r.vaut)}`)
      checkCondition(ou, r.si)
    }
  }
  const looping = (id: string, pile: string[]): boolean => {
    if (pile.includes(id)) return true
    const def = sets.vues.get(id)
    return !!def && def.regles.some((r) => viewDeps(r.si, []).some((d) => looping(d, [...pile, id])))
  }
  const loops = h.vues.filter((v) => looping(v.id, []))
  for (const v of loops) err(`vue ${v.id}`, 'se calcule à partir d\u2019elle-même')

  // ─── Lieux, éléments, personnages, capacités, récompenses ───
  const lieuTranche = new Map(h.lieux.map((l) => [l.id, l.tranche]))
  for (const l of h.lieux) {
    for (const s of l.sorties) {
      const ou = `lieu ${l.id} → ${s.vers}`
      if (!sets.lieux.has(s.vers)) { err(ou, 'sortie vers un lieu inconnu'); continue }
      if (s.si) checkCondition(ou, s.si)
      const retour = h.lieux.find((x) => x.id === s.vers)?.sorties.some((x) => x.vers === l.id)
      if (!retour && !s.sensUnique) err(ou, 'pas de sortie de retour : l\u2019enfant pourrait rester coincé')
    }
  }
  const seen = new Set([h.depart.lieu])
  const queue = [h.depart.lieu]
  while (queue.length) {
    const id = queue.shift()
    for (const s of h.lieux.find((l) => l.id === id)?.sorties ?? []) if (!seen.has(s.vers)) { seen.add(s.vers); queue.push(s.vers) }
  }
  for (const l of h.lieux) if (!seen.has(l.id) && sets.lieux.has(h.depart.lieu)) err(`lieu ${l.id}`, 'aucun chemin n\u2019y mène depuis le départ')
  for (const e of h.elements) {
    const ou = `element ${e.id}`
    if (!sets.lieux.has(e.lieu)) err(ou, `lieu inconnu : ${e.lieu}`)
    if (!e.etats.length) { err(ou, 'aucun état visible'); continue }
    if (new Set(e.etats.map((s) => s.id)).size !== e.etats.length) err(ou, 'état visible en double')
    e.etats.forEach((s, i) => {
      const last = i === e.etats.length - 1
      if (last && s.si) err(ou, 'le dernier état visible ne doit pas avoir de condition (il y a toujours quelque chose à montrer)')
      if (!last && !s.si) err(ou, `l\u2019état ${s.id} cache les suivants`)
      if (s.si) checkCondition(ou, s.si)
    })
    // Les cases : un nom chacune, et une étiquette (sinon elle reste à écrire, personne ne l'invente).
    const cases = e.cases ?? []
    if (new Set(cases.map((c) => c.id)).size !== cases.length) err(ou, 'deux cases portent le même nom')
    for (const c of cases) {
      if (!ID.test(c.id)) err(ou, `nom de case invalide : ${c.id}`)
      if (c.etiquette === undefined) manques.push({ ou: `${ou}, case ${c.id}`, quoi: 'étiquette de la case' })
    }
    if (cases.length && !e.ecriture) err(ou, 'il faut dire comment les étiquettes des cases sont écrites')
  }
  for (const p of h.personnages) for (const [m, l] of Object.entries(p.ou ?? {})) {
    if (!moments.includes(m)) err(`personnage ${p.id}`, `moment de la journée inconnu : ${m}`)
    if (l !== null && !sets.lieux.has(l)) err(`personnage ${p.id}`, `lieu inconnu : ${l}`)
  }
  for (const c of h.capacites) for (const s of c.donnePar) {
    const ou = `capacite ${c.id}`
    if ('compagnon' in s && !jeu.compagnons.includes(s.compagnon)) err(ou, `compagnon inconnu du jeu : ${s.compagnon}`)
    if ('porte' in s && !jeu.vestiaire.includes(s.porte)) err(ou, `objet inconnu du vestiaire : ${s.porte}`)
    if ('outil' in s && !jeu.vestiaire.includes(s.outil) && !sets.objets.has(s.outil)) err(ou, `outil inconnu : ${s.outil}`)
    if ('avec' in s && !sets.personnages.has(s.avec)) err(ou, `personnage inconnu : ${s.avec}`)
  }
  if (h.portage.avec && !sets.capacites.has(h.portage.avec.capacite)) err('portage', `capacité inconnue : ${h.portage.avec.capacite}`)
  for (const r of h.recompenses) {
    if (!r.uneFois && !(r.parJourReel && r.parJourReel > 0)) err(`recompense ${r.id}`, 'ni donnée une seule fois, ni plafonnée par jour')
    for (const o of r.objets ?? []) if (!jeu.vestiaire.includes(o) && !sets.objets.has(o)) err(`recompense ${r.id}`, `objet inconnu : ${o}`)
  }
  for (const m of h.melanges) if (!ID.test(m.id)) err(`melange ${m.id}`, 'identifiant invalide')
  for (const o of h.objets) if (o.defi !== undefined && !allDefis.has(o.defi)) err(`objet ${o.id}`, `défi inconnu : ${o.defi}`)

  // ─── Arrivages ───
  const nomsArrivages = new Set<string>()
  const distribue = (effets: Effet[]): boolean => effets.some((e) => 'distribuer' in e || ('si' in e && (distribue(e.alors) || distribue(e.sinon ?? []))))
  for (const a of h.arrivages ?? []) {
    const ou = `arrivage ${a.id}`
    declare('arrivage', a.id, nomsArrivages)
    nomsArrivages.add(a.id)
    if (a.si) checkCondition(ou, a.si)
    if (distribue(a.effets)) err(ou, 'un arrivage ne distribue pas d\u2019autres arrivages')
    checkEffects(ou, a.effets, Number.MAX_SAFE_INTEGER)
  }
  if (arrivages.length && !distributeurs.size) err('arrivages', 'aucun moment ne les distribue')

  // ─── Moments ───
  const usedDefis = new Set<string>()
  /** Défis « à remettre à un personnage » qu'un geste permet bien de remettre au bon. */
  const remis = new Set<string>()
  const said: { ou: string; texte: string }[] = []
  for (const m of h.moments) {
    const ou = `moment ${m.id}`
    const lieux = m.lieu === undefined ? [] : Array.isArray(m.lieu) ? m.lieu : [m.lieu]
    for (const l of lieux) {
      if (!sets.lieux.has(l)) err(ou, `lieu inconnu : ${l}`)
      else if ((lieuTranche.get(l) ?? 0) > m.tranche) err(ou, `se passe dans ${l}, un lieu d\u2019une tranche suivante`)
    }
    if (m.si) checkCondition(ou, m.si, m.tranche)
    if (m.quand) for (const cible of 'repere' in m.quand ? [m.quand.repere] : m.quand.moment) if (!isTime(cible)) err(ou, `attente inconnue : ${cible}`)
    let lastInteractive = -1
    m.pas.forEach((p, i) => { if (p.t === 'geste' || p.t === 'choix' || p.t === 'defi') lastInteractive = i })
    let parceQue = false
    m.pas.forEach((p, i) => {
      if (p.t === 'a-ecrire') manques.push({ ou: `${ou} (tranche ${m.tranche})`, quoi: p.quoi })
      if ((p.t === 'dit' || p.t === 'temps' || p.t === 'defi' || p.t === 'geste') && p.si) checkCondition(ou, p.si, m.tranche)
      if (p.t === 'dit') {
        if (!sets.personnages.has(p.qui)) err(ou, `personnage inconnu : ${p.qui}`)
        if (p.parceQue) parceQue = true
        said.push({ ou, texte: p.texte })
      }
      if (p.t === 'defi' || (p.t === 'geste' && p.defi)) {
        const d = h.defis.find((x) => x.id === p.defi)
        if (d && d.tranche > m.tranche) err(ou, `utilise le défi ${p.defi}, d\u2019une tranche suivante`)
      }
      if (p.t === 'defi') {
        if (!sets.defis.has(p.defi)) err(ou, `défi inconnu : ${p.defi}`)
        usedDefis.add(p.defi)
      }
      if (p.t === 'effets') {
        if (i < lastInteractive) err(ou, 'un effet arrive avant un geste : si l\u2019enfant s\u2019arrête là, il serait appliqué deux fois')
        checkEffects(ou, p.effets, m.tranche, m.scene)
      }
      if (p.t === 'geste' || p.t === 'choix') {
        if (m.auto) err(ou, 'un moment automatique ne demande ni geste ni choix')
        const options = p.t === 'geste' ? p.issues : p.options
        if (new Set(options.map((o) => o.id)).size !== options.length) err(ou, 'deux issues portent le même nom')
        if (!options.some((o) => !('aide' in o && o.aide))) {
          // Un geste que rien ne fait avancer est un refus (pas la bonne personne, pas le bon endroit) :
          // le moment s'arrête là sans rien changer, et se rejoue autant qu'on veut.
          const autre = m.pas.some((q, j) => j !== i && (q.t === 'geste' || q.t === 'choix' || q.t === 'defi' || q.t === 'effets'))
          if (p.t === 'choix') err(ou, 'aucune option ne fait avancer')
          else if (m.fois !== 'repetable' || autre || i !== m.pas.length - 1) err(ou, 'aucune issue ne fait avancer : un refus est le dernier pas d\u2019un moment répétable, qui ne fait rien d\u2019autre')
        }
        for (const o of options) {
          if (o.si) checkCondition(ou, o.si, m.tranche)
          if (o.effets?.length && i < lastInteractive) err(ou, `l\u2019issue ${o.id} change le monde avant la fin du moment`)
          checkEffects(ou, o.effets, m.tranche, m.scene)
          if ('aEcrire' in o && o.aEcrire) manques.push({ ou: `${ou} (tranche ${m.tranche})`, quoi: o.aEcrire })
          if ('dit' in o && o.dit) {
            // QUI_CASE : le personnage de la case visée ; seulement pour un geste vers des cases.
            const parCase = o.dit.qui === QUI_CASE && p.t === 'geste' && !!h.elements.find((e) => e.id === p.sur)?.cases?.length
            if (!parCase && !sets.personnages.has(o.dit.qui)) err(ou, `personnage inconnu : ${o.dit.qui}`)
            said.push({ ou, texte: o.dit.texte })
          }
        }
      }
      if (p.t === 'geste') {
        // Ce que l'enfant touche doit être sous ses yeux, dans chaque lieu où le moment se joue.
        const element = h.elements.find((e) => e.id === p.sur)
        const personne = h.personnages.find((x) => x.id === p.sur)
        if (!element && !personne) err(ou, `élément ou personnage inconnu : ${p.sur}`)
        if (element && !lieux.length) err(ou, `le geste vise ${p.sur}, mais le moment n\u2019a pas de lieu`)
        for (const l of lieux) {
          if (element && element.lieu !== l) err(ou, `le geste vise ${p.sur}, qui n\u2019est pas dans ${l}`)
          if (!element && personne?.ou && !Object.values(personne.ou).includes(l)) err(ou, `le geste vise ${p.sur}, qui ne vient jamais dans ${l}`)
        }
        if (p.objet && !sets.objets.has(p.objet)) err(ou, `objet inconnu : ${p.objet}`)
        for (const o of p.issues) if (o.aide && o.effets?.length) err(ou, `l\u2019issue ${o.id} demande une aide : elle ne change rien au monde (jamais de punition)`)
        if (p.defi) {
          const d = h.defis.find((x) => x.id === p.defi)
          if (!d) err(ou, `défi inconnu : ${p.defi}`)
          usedDefis.add(p.defi)
          // Le geste et son défi disent la même chose : mêmes réponses, même bonne réponse.
          const a = d?.attendu
          if (a?.type === 'un') {
            const ids = p.issues.map((o) => o.id)
            if (ids.length !== a.parmi.length || a.parmi.some((x) => !ids.includes(x))) err(ou, `les issues du geste ne sont pas les réponses du défi ${p.defi}`)
            const bonnes = p.issues.filter((o) => !o.aide).map((o) => o.id)
            if (bonnes.length !== 1 || bonnes[0] !== a.bon) err(ou, `l\u2019issue qui fait avancer n\u2019est pas la bonne réponse du défi ${p.defi}`)
          }
          if (a?.type === 'personnage') {
            // La réponse se donne en choisissant à qui remettre : seul le bon personnage fait avancer, les autres refusent.
            if (!personne) err(ou, `le défi ${p.defi} se répond en remettant à un personnage, pas à ${p.sur}`)
            const avancent = p.issues.filter((o) => !o.aide).length
            if (p.sur === a.valeur && avancent !== 1) err(ou, `remettre à ${p.sur} est la bonne réponse du défi ${p.defi} : il faut une issue qui fait avancer`)
            if (p.sur !== a.valeur && avancent > 0) err(ou, `${p.sur} n\u2019est pas la bonne réponse du défi ${p.defi} : il ne peut que refuser`)
            if (p.sur === a.valeur) remis.add(p.defi)
          }
          if (a?.type === 'par-objet' && p.objet && !(p.objet in a.reponses)) err(ou, `le défi ${p.defi} n\u2019a pas de réponse pour ${p.objet}`)
          if (a?.type === 'par-objet' && p.objet && p.objet in a.reponses) {
            // L'enfant répond en visant une case : la bonne case existe, et le geste a une issue pour la bonne et une pour les autres.
            if (!element?.cases?.some((c) => c.id === a.reponses[p.objet as string])) err(ou, `la bonne réponse (${a.reponses[p.objet]}) n\u2019est pas une case de ${p.sur}`)
            if (p.issues.filter((o) => !o.aide).length !== 1 || !p.issues.some((o) => o.aide)) err(ou, 'il faut une issue pour la bonne case et une issue d\u2019aide pour les autres')
            // L'écriture de la consigne et celle des cases ne sont jamais les mêmes : sinon il suffit de comparer deux dessins.
            if (element?.ecriture && d && element.ecriture === d.consigne && d.consigne !== 'dite') err(ou, `la consigne et les cases de ${p.sur} sont écrites de la même façon : l\u2019enfant pourrait comparer sans lire`)
          }
        }
      }
    })
    // Un moment qui se lance tout seul ne demande rien à l'enfant : au plus une lecture accompagnée, sans piège.
    for (const p of m.pas) {
      if (!m.auto || p.t !== 'defi') continue
      if (h.defis.find((d) => d.id === p.defi)?.attendu.type !== 'accompagne') err(ou, `un moment automatique ne porte pas de défi à réussir (${p.defi})`)
    }
    if (m.scene && !parceQue) err(ou, 'une conséquence montrée doit porter sa phrase « parce que »')
  }

  // ─── Défis ───
  const saidLoose = said.map((s) => ({ ou: s.ou, texte: loose(s.texte) }))
  for (const d of h.defis) {
    const ou = `defi ${d.id}`
    if (!usedDefis.has(d.id)) err(ou, 'aucun moment ne l\u2019utilise')
    if (d.reponse === 'etiquette-imprimerie' && d.consigne === 'imprimerie') err(ou, 'la réponse porte la même écriture que la consigne')
    if (d.reponse === 'etiquette-attachee' && d.consigne === 'attachee') err(ou, 'la réponse porte la même écriture que la consigne')
    const a = d.attendu
    if (a.type === 'choisir' && (a.bons.some((b) => !a.parmi.includes(b)) || a.combien > a.parmi.filter((x) => a.bons.includes(x)).length)) err(ou, 'les bons éléments ne sont pas tous dans le tas')
    if (a.type === 'un' && !a.parmi.includes(a.bon)) err(ou, 'la bonne réponse n\u2019est pas proposée')
    if (a.type === 'a-ecrire') manques.push({ ou: `${ou} (tranche ${d.tranche})`, quoi: a.quoi })
    if (a.type === 'personnage') {
      if (!sets.personnages.has(a.valeur)) err(ou, `personnage inconnu : ${a.valeur}`)
      else if (!remis.has(d.id)) err(ou, `aucun geste ne permet de remettre à ${a.valeur}`)
    }
    if (a.type === 'ecrire-mot-dicte' && a.parmi && !a.parmi.some((x) => x.trim())) err(ou, 'aucun mot à dicter')
    // Un mot dicté n'a pas de texte à lire : la consigne est dite.
    if (a.type === 'ecrire-mot-dicte' && d.consigne === 'dite') continue
    for (const palier of ['P1', 'P3', 'P5'] as const) {
      const v: VersionTexte | undefined = d.versions[palier]
      const tag = `${ou} ${palier} (tranche ${d.tranche})`
      if (!v) { manques.push({ ou: tag, quoi: 'version à écrire' }); continue }
      if (v.aEcrire) manques.push({ ou: tag, quoi: v.aEcrire })
      const textes = [...(v.texte ? [v.texte] : []), ...Object.values(v.parObjet ?? {})]
      if (!textes.length && !v.aEcrire) err(tag, 'ni texte, ni mention « à écrire »')
      if (v.texte) for (const mot of d.constantes ?? []) if (!loose(v.texte).includes(loose(mot))) err(tag, `ne dit pas « ${mot} » : les trois versions doivent dire les mêmes faits`)
      if (a.type === 'par-objet') for (const o of Object.keys(v.parObjet ?? {})) if (!(o in a.reponses)) err(tag, `texte pour un objet sans réponse : ${o}`)
      // La voix ne lit jamais un texte de défi.
      for (const t of textes) for (const s of saidLoose) if (loose(t).length > 8 && s.texte.includes(loose(t))) err(tag, `texte de défi dit à voix haute dans ${s.ou}`)
    }
    if (a.type === 'par-objet') for (const o of Object.keys(a.reponses)) if (!sets.objets.has(o)) err(ou, `objet inconnu : ${o}`)
  }

  // ─── Garanties ───
  const ctx: Contexte = { compagnon: jeu.compagnons[0] ?? '', portes: [], outils: [] }
  for (const g of h.garanties) {
    const ou = `garantie « ${g.libelle} »`
    if (!sets.moments.has(g.moment)) { err(ou, `moment inconnu : ${g.moment}`); continue }
    if (g.type === 'seul-auteur') {
      const auteurs = [...(emitters.get(g.evenement) ?? [])]
      if (auteurs.length !== 1 || auteurs[0] !== g.moment) err(ou, `${g.evenement} est écrit par : ${auteurs.join(', ') || 'personne'}`)
    } else if (!erreurs.length) {
      checkCondition(ou, g.alors)
      // Les fiches sont saines jusqu'ici : on peut les faire tourner.
      if (!erreurs.length && !evalCondition(h, forceMoment(h, newGame(h, ctx.compagnon, 1), ctx, g.moment), ctx, g.alors)) err(ou, `n\u2019est pas tenue après ${g.moment}`)
    }
  }

  return { erreurs, manques }
}
