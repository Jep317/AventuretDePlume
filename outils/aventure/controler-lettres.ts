import { writeFile } from 'node:fs/promises'
import { MOTS_D_ACTION } from '../../src/adventure/histoire/mots'
import { readingOf, verifyMail, type LettreDuJour, type MotLu } from '../../src/adventure/socle/courrier'
import { parseSplit, plain, spelled, type Decoupage } from '../../src/adventure/socle/ecritures'
import { buildSocle } from '../../src/adventure/socle/socle'
import { SOURCES } from '../../src/adventure/socle/sources'
import { DEFAULT_DICTEES } from '../../src/data/dictees'

/**
 * Le fichier des lettres en préparation (il n'est pas lu par le jeu).
 * - `petitsMots` : les mots appris en entier (les, est, un…) ;
 * - `lexique` : les mots nouveaux des lettres, découpés à la main (mêmes écritures que le socle) ;
 * - `lettres` : les lettres, avec en plus ce qu'elles demandent (libre, pour la relecture).
 */
export interface Brouillon {
  petitsMots: string[]
  lexique: Record<string, Decoupage>
  lettres: (LettreDuJour & { genre?: string; de?: string; fait?: string })[]
}

export interface Releve {
  id: string
  problemes: string[]
  /** Quand les dictées de la lettre, et toutes celles d'avant, ont deux étoiles. */
  seul: string[]
  avecAide: { mot: string; manquent: string[] }[]
  petitsMots: string[]
  sansDecoupage: string[]
}

export async function controler(b: Brouillon, o: { json?: string }): Promise<number> {
  const dictees = SOURCES.filter((s) => s.type !== 'lecture').map((s) => s.id)
  const lexique: Record<string, Decoupage> = { ...Object.assign({}, ...SOURCES.map((s) => s.mots)), ...MOTS_D_ACTION, ...b.lexique }
  let fautes = 0
  // Les découpages ajoutés redonnent bien leur mot, avec des écritures qui existent.
  for (const [mot, d] of Object.entries(b.lexique)) {
    try {
      parseSplit(d)
      if (spelled(d) !== plain(mot)) throw new Error(`le découpage donne « ${spelled(d)} »`)
    } catch (e) {
      fautes++
      console.log(`LEXIQUE ${mot} : ${(e as Error).message}`)
    }
  }
  const structure = verifyMail(b.lettres, DEFAULT_DICTEES)
  const releves: Releve[] = []
  for (const l of b.lettres) {
    const dernier = Math.max(...l.dictees.map((d) => dictees.indexOf(d)))
    const etoiles = Object.fromEntries(dictees.slice(0, dernier + 1).map((d) => [d, 2]))
    const lus = readingOf(l.texte, lexique, buildSocle({ etoiles }), b.petitsMots)
    const de = (x: MotLu['lecture']) => lus.filter((m) => m.lecture === x)
    const r: Releve = {
      id: l.id,
      problemes: structure.filter((p) => p.ou === `lettre ${l.id}`).map((p) => p.quoi),
      seul: de('seul').map((m) => m.mot),
      avecAide: de('avec-aide').map((m) => ({ mot: m.mot, manquent: m.manquent })),
      petitsMots: de('petit-mot').map((m) => m.mot),
      sansDecoupage: de('sans-decoupage').map((m) => m.mot),
    }
    releves.push(r)
    fautes += r.problemes.length + r.sansDecoupage.length
    console.log(`\n${l.id} (${l.dictees.join(' + ')})  « ${l.texte} »`)
    for (const p of r.problemes) console.log(`  PROBLÈME : ${p}`)
    console.log(`  seul : ${r.seul.join(', ') || 'rien'}`)
    if (r.avecAide.length) console.log(`  avec Plume : ${r.avecAide.map((m) => `${m.mot} (${m.manquent.join(', ')})`).join(' ; ')}`)
    console.log(`  petits mots : ${r.petitsMots.join(', ') || 'aucun'}`)
    if (r.sansDecoupage.length) console.log(`  SANS DÉCOUPAGE : ${r.sansDecoupage.join(', ')}`)
  }
  console.log(`\n${b.lettres.length} lettres, ${fautes} point${fautes > 1 ? 's' : ''} à régler.`)
  if (o.json) await writeFile(o.json, JSON.stringify(releves, null, 1))
  return fautes ? 1 : 0
}
