// L'onglet « Collisions » de la page de relecture : les relevés du pas fin (collisions.cjs, films.py), rangés par tableau.
//
// Une collision = un personnage, ce dans quoi il entre, un endroit d'un lieu. La même, vue par plusieurs robots ou dans
// plusieurs tableaux, n'est listée qu'une fois : au premier tableau de l'histoire, avec « aussi dans… ». Son repère (`id`)
// ne change pas d'un contrôle à l'autre : registre.json le retient, et le tri de Jérémie (base de la page, collection
// `collisions`) s'y accroche.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

/** Vue à l'écran, à partir de ces profondeurs (m) : dans un décor (GROSSE, src/solides.ts), dans quelqu'un (TRAVERSE, src/ecart.ts). */
const DANS_DECOR = 0.015
/** Au même endroit : à moins de cela (m). */
const PRES = 0.8
/** Un tableau est dit contrôlé à partir de tant de secondes de jeu. */
const CONTROLE = 3

/** Un contact aussi bref (s) et aussi léger (m) ne se voit pas en jouant : il n'est pas listé (24/12 : 68 sur 430). */
const FUGACE = { duree: 0.3, max: 0.05 }
/** D'une scène à l'autre, le lieu change un instant avant la page (ou après) : la page dit alors le tableau. */
const ENTRE_DEUX: [RegExp, string][] = [
  [/^montagne-luge /, 'crete'], [/^montagne-observatoire /, 'observatoire'], [/^montagne-foret /, 'foret'], [/^montagne-alpage /, 'alpage'],
  [/^montagne-halte /, 'deux-chemins'], [/^ponton |^qg port/, 'veille-port'], [/^qg riviere/, 'veille-riviere'],
]

type Ref = [string, number, number]
interface Etat { page: string; lieu: string; etape: string; moment: string }
interface Brute { voie: string; heros: string; qui: string; dans: string; genre: string; os: string; max: number; duree: number; ou: number[]; etat: Etat; quand: number; film?: string }
interface Connue { id: string; lieu: string; qui: string; dans: string; ou: number[]; vue: string; titre: string; case: string }
export interface Outils {
  cases: { id: string }[]
  /** Ce relevé se joue-t-il dans cette case ? */
  seJoue: (c: never, r: { page: string; lieu: string; voie: string; etape: string }, large?: boolean) => boolean
  heros: string[]
  nom: (id: string) => string
  oiseau: (id: string) => boolean
  lisible: (id: string) => string
  poser: (paquet: string, fichier: string) => Ref
}

/** Les oiseaux ont une aile là où les autres ont une main (l'espèce vient des fiches). */
let ailes: (qui: string) => boolean = () => false
function membre(qui: string, os: string): string {
  if (/finger|thumb|hand/i.test(os)) return ailes(qui) ? 'le bout de l’aile' : 'la main'
  if (/arm|shoulder|clav|wing/i.test(os)) return ailes(qui) ? 'l’aile' : 'le bras'
  if (/tail/i.test(os)) return 'la queue'
  if (/foot|toe/i.test(os)) return 'le pied'
  if (/thigh|shin|leg/i.test(os)) return 'la jambe'
  if (/head|jaw|ear|eye|lid|brow|cheek|beak|neck/i.test(os)) return 'la tête'
  return 'le corps'
}
/** Une correction simple à proposer : ce n'est qu'une piste, le fil qui corrige regarde la scène. */
function piste(b: Brute): string {
  const m = membre(b.qui, b.os), pose = b.duree > 1.5
  if (b.genre === 'perso') return pose ? 'Écarter l’un des deux d’un pas.' : 'Faire passer l’un des deux un peu plus loin.'
  if (m === 'la queue') return 'Ranger la queue sur le côté.'
  if (/aile|main|bras/.test(m)) return pose ? `Reculer d’un petit pas, ou garder ${ailes(b.qui) ? 'les ailes repliées' : 'les bras le long du corps'} à cet endroit.` : `Garder ${ailes(b.qui) ? 'les ailes repliées' : 'les bras près du corps'} au passage.`
  if (/pied|jambe/.test(m)) return pose ? 'Déplacer un peu l’endroit où l’on s’arrête.' : 'Lever le pied plus haut, ou contourner.'
  return pose ? 'Déplacer un peu l’endroit où l’on s’arrête.' : 'Faire passer le chemin plus loin.'
}

export function collisions(dossier: string, voies: string[][], o: Outils): Record<string, unknown> {
  ailes = o.oiseau
  const brutes: Brute[] = [], temps: Record<string, { s: number; t: number }> = {}
  const CASES = o.cases as { id: string }[]
  /** La case d'un relevé : page, lieu et étape ; à défaut, sans regarder l'étape. */
  const caseDe = (voie: string, e: Etat) => { const r = { page: e.page, lieu: e.lieu, etape: e.etape, voie }; return (CASES.find((c) => o.seJoue(c as never, r)) ?? CASES.find((c) => o.seJoue(c as never, r, true)))?.id ?? ENTRE_DEUX.find(([p]) => p.test(`${e.page} ${e.lieu}`))?.[1] ?? voisine.get(`${voie} ${e.page}`) }
  /** À défaut encore : le tableau où cette voie passe le plus de temps dans la même page. */
  const voisine = new Map<string, string>()
  const sansCase = new Set<string>()
  for (const [voie, , h] of voies) {
    const la = path.join(dossier, voie)
    if (!existsSync(la)) continue
    const releves = readdirSync(la).filter((x) => x.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(la, f), 'utf8')))
    const duree = new Map<string, number>()
    for (const r of releves) for (const { etat, secondes } of Object.values(r.lieux) as { etat: Etat; secondes: number }[]) {
      const c = caseDe(voie, etat), k = `${voie} ${etat.page}`
      if (c && secondes > (duree.get(k) ?? 0)) { duree.set(k, secondes); voisine.set(k, c) }
    }
    for (const r of releves) {
      for (const { etat, secondes } of Object.values(r.lieux) as { etat: Etat; secondes: number }[]) {
        const c = caseDe(voie, etat)
        if (!c) { if (secondes > CONTROLE) sansCase.add(`${etat.page} ${etat.lieu} ${etat.etape}`); continue }
        const x = (temps[c] ??= { s: 0, t: 0 })
        x.s += secondes; x.t = Math.max(x.t, r.id)
      }
      const film = (p?: string) => (p && existsSync(path.join(la, 'films', p + '-v.webp')) ? path.join(la, 'films', p) : undefined)
      const commun = { voie, heros: h || 'plume', quand: r.id }
      for (const t of r.traversees) if (t.maxEcran >= DANS_DECOR && !LEGER.test(t.dans) && !(t.porte && /finger|thumb|hand|arm/i.test(t.os))) brutes.push({ ...commun, qui: t.qui, dans: t.dans, genre: t.genre, os: t.os, max: t.maxEcran, duree: t.duree, ou: t.ou, etat: t.etat, film: film(t.photo) })
      for (const p of r.proximites) if (p.maxEcran) brutes.push({ ...commun, qui: p.a, dans: p.b, genre: 'perso', os: p.os, max: p.maxEcran, duree: p.aLEcran * 0.25, ou: p.ou, etat: p.etat, film: film(p.photo) })
    }
  }
  // Une mascotte joue le rôle de Plume : même tableau, même défaut.
  const plume = (x: string) => (o.heros.includes(x) ? 'plume' : x)
  for (const b of brutes) { b.qui = plume(b.qui); b.dans = plume(b.dans); if (b.genre === 'perso' && (b.dans === 'plume' || (b.qui !== 'plume' && b.dans < b.qui))) [b.qui, b.dans] = [b.dans, b.qui] }

  const fixe = (g: string) => g === 'decor' || g === 'page' || g === 'perso'
  const groupes: { cle: string; l: Brute[] }[] = []
  for (const b of brutes.sort((x, y) => y.max - x.max)) {
    const cle = `${b.etat.lieu || b.etat.page}|${b.qui}|${b.dans}`
    const g = groupes.find((x) => x.cle === cle && (!fixe(b.genre) || Math.hypot(...x.l[0].ou.map((v, i) => v - b.ou[i])) < PRES))
    if (g) g.l.push(b); else groupes.push({ cle, l: [b] })
  }

  const fichier = path.join(dossier, 'registre.json'), registre: Connue[] = existsSync(fichier) ? JSON.parse(readFileSync(fichier, 'utf8')) : []
  let fugaces = 0
  const films = new Map<string, number>()
  const pris = new Set<string>(), rang = new Map(CASES.map((c, i) => [c.id, i])), liste: Record<string, unknown>[] = []
  for (const { cle, l } of groupes) {
    const pire = l[0], [lieu] = cle.split('|')
    if (CACHETTE(pire.qui, pire.dans)) continue
    if (pire.max < FUGACE.max && l.every((b) => b.duree <= FUGACE.duree)) { fugaces++; continue }
    const cases = [...new Set(l.map((b) => caseDe(b.voie, b.etat)).filter((c): c is string => !!c))].sort((a, b) => rang.get(a)! - rang.get(b)!)
    if (!cases.length) { sansCase.add(`${pire.etat.page} ${pire.etat.lieu} ${pire.etat.etape}`); continue }
    const dit = pire.genre === 'perso' ? o.nom(pire.dans) : chose(pire.dans, o.lisible)
    const titre = pire.genre === 'perso' ? `${o.nom(pire.qui)} et ${dit}` : `${o.nom(pire.qui)}, ${membre(pire.qui, pire.os)} dans : ${dit}`
    let k = registre.filter((x) => !pris.has(x.id) && x.lieu === lieu && x.qui === pire.qui && x.dans === pire.dans).map((x) => ({ x, d: Math.hypot(...x.ou.map((v, i) => v - pire.ou[i])) })).filter(({ d }) => !fixe(pire.genre) || d < PRES).sort((a, b) => a.d - b.d)[0]?.x
    if (!k) registre.push((k = { id: 'c' + createHash('md5').update(`${cle}|${pire.ou}`).digest('hex').slice(0, 9), lieu, qui: pire.qui, dans: pire.dans, ou: pire.ou, vue: '', titre: '', case: '' }))
    Object.assign(k, { vue: new Date(Math.max(...l.map((b) => b.quand))).toISOString(), titre, case: cases[0] })
    pris.add(k.id)
    const f = l.find((b) => b.film)
    // Huit films par fichier, ceux qui se montrent ensemble (page.html : Plume ou les autres ; les plus grosses d'abord).
    const mien = pire.qui === 'plume' || pire.dans === 'plume', tas = `${cases[0]}-${mien ? 'plume' : 'autres'}`
    const n = f ? (films.get(tas) ?? 0) : 0, fichierFilm = `films/${tas}-${Math.floor(n / 8) + 1}.webp`
    if (f) films.set(tas, n + 1)
    liste.push({
      id: k.id, c: cases[0], ...(cases.length > 1 ? { aussi: cases.slice(1) } : {}), n: titre, cm: Math.round(pire.max * 1000) / 10, s: Math.round(Math.max(...l.map((b) => b.duree)) * 10) / 10, p: piste(pire), ...(mien ? { m: 1 } : {}),
      // Vue seulement avec une autre mascotte : c'est avec elle qu'il faut la rejouer.
      ...(l.some((b) => b.heros === 'plume') ? {} : { h: pire.heros }),
      r: `${pire.qui} (${pire.os}) dans ${pire.dans}, ${pire.etat.page} ${pire.etat.lieu} ${pire.etat.moment || pire.etat.etape}, en [${pire.ou.join(' ; ')}], voie ${pire.voie}`,
      ...(f ? { v: o.poser(fichierFilm, f.film + '-v.webp'), d: o.poser(fichierFilm, f.film + '-d.webp') } : {}),
    })
  }
  writeFileSync(fichier, JSON.stringify(registre, null, 1))
  if (fugaces) console.log(`${fugaces} contacts trop brefs et trop légers pour se voir, non listés`)
  if (sansCase.size) console.log('collisions, relevés sans tableau :\n  ' + [...sansCase].slice(0, 30).join('\n  '))
  const vus = Object.fromEntries(Object.entries(temps).filter(([, x]) => x.s >= CONTROLE).map(([c, x]) => [c, { s: Math.round(x.s), t: x.t }]))
  console.log(`${liste.length} collisions vues, ${liste.filter((x) => x.v).length} filmées, ${Object.keys(vus).length} tableaux contrôlés sur ${CASES.length}`)
  return { l: liste, vus, parties: registre.filter((x) => !pris.has(x.id)).map(({ id, titre, case: c, vue }) => ({ id, n: titre, c, t: vue })) }
}

/** Le nom d'une chose du décor : « quai_reverbere (decor24) » → « réverbère ». Celles que leur nom de code dit mal : la table. */
const CHOSES: Record<string, string> = { jardin: 'muret du jardin', terre: 'la terre du trou', trou: 'le bord du trou', 'forme de la page': 'une chose posée là', quai: 'le plancher du quai',
  'riviere.rive-ouest': 'la berge', 'riviere.grenier': 'le grenier du moulin', 'rive-est': 'le quai de la rive est', mirabou: 'le quai du village', 'de-bois': 'le quai de bois', jetee: 'la jetée',
  'montagne.sommet': 'le sol du sommet', hutte_rive: 'la hutte des castors', poste: 'un meuble de la poste', chambre: 'un meuble de la chambre', dehors: 'le décor de dehors', dedans: 'la boulangerie, à l’intérieur',
  pietons: 'le pont des piétons', repare: 'le pont réparé', don: 'la lampe', edredon: 'l’édredon', mecanisme: 'le mécanisme', bequille: 'la béquille', lunette: 'la longue-vue', rechange: 'la pièce de rechange',
  bouche: 'la bouche de la grotte', 'rang.en-bas': 'la rangée du bas', 'rang.entre': 'la rangée du milieu', 'rang.dessus': 'la rangée du dessus', 'roue.douze-dents': 'la roue à douze dents', voie_ferree: 'la voie du train',
  'fait.poutre': 'la poutre posée', 'attache.corde': 'la corde attachée', 'poutre.augustin': 'la poutre d’Augustin', jeux_siege: 'le siège des jeux', place_grande_table: 'la grande table', bois_flotte: 'le bois flotté', debarcadere: 'le débarcadère', ratelier: 'le râtelier', nenuphars: 'les nénuphars', debris: 'des débris', porte: 'la porte', 'porte.battant': 'la porte', 'moineau.1.d': 'un moineau' }
function chose(id: string, lisible: (x: string) => string): string {
  const net = id.replace(/ \(decor\d*\)$/, '').replace(/^g:/, ''), boite = /^boite\.(\w+)$/.exec(net), facade = /^facade\.(\w+)$/.exec(net)
  if (boite) return `boîte aux lettres (${lisible(boite[1])})`
  if (facade) return `façade (${lisible(facade[1]).toLowerCase()})`
  const court = net.replace(/^(quai|rue|place|port|village|scene|decor|plage)[_.-](?=.)/, '').replace(/^modele\./, '').replace(/[_.-]?\d+$/, '')
  return CHOSES[net] ?? CHOSES[court] ?? lisible(court).toLowerCase()
}
/** Voulu, et rien ne s'en voit : le dedans d'une cachette (Jérémie, 24/12 : « collision intérieure pas grave »). */
const CACHETTE = (qui: string, dans: string) => qui === 'plume' && dans === 'grand_sac'
/** Ce qui vole ou flotte autour des gens : le frôler n'est pas une collision. */
const LEGER = /^(papillon|libellule|luciole|feuille|bulle|flocon|plume-au-vent)/
