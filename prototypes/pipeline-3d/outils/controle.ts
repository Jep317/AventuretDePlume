// Le contrôle d'un tableau, sans navigateur. Il fait deux choses.
//
//  A. CHOISIR LE PLAN du geste, si le tableau n'en a pas déjà un de rangé (src/juger.ts) : on
//     propose, le contrôle garde. Personne ne règle un angle à la main.
//
//  B. JUGER le tableau à 60 images par seconde, de deux façons, pour ne pas se raconter d'histoires :
//     1. LES VOLUMES, par le contrôle commun du banc d'essai (banc-essai/outils/controle.cjs) :
//        mêmes seuils, même lecture stricte, chiffres comparables à ceux des pistes du banc ;
//     2. LA PEAU, point par point (src/controle.ts).
//
// Usage : npx tsx outils/controle.ts [scene/pomme.json] [--ecrire] [--detail] [--plan] [--suivi] [--sortie dossier] [--fente nom]
//   --fente  : pour un meuble à plusieurs cases, la case visée (le compte rendu devient <nom>.controle.<fente>.json)
//   --ecrire : range le plan retenu et le compte rendu à côté du tableau (scene/<nom>.plan.json, .controle.json)
//   --plan   : cherche un plan même si un plan est déjà rangé
//   --suivi  : raconte chaque façon de faire essayée
// Sort avec le code 1 si le tableau n'est pas propre.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Controle } from '../src/controle'
import { choisir, juger, type Jugement, type Recherche } from '../src/juger'
import { DonnerGlisser } from '../src/donner'
import { SortirMontrer } from '../src/sortir'
import { Tenir } from '../src/tenir'
import { Tourner } from '../src/tourner'
import { Brandir } from '../src/brandir'
import { PorterPoser } from '../src/porter'
import { PLAN, PrendreMontrer, type Plan } from '../src/prise'
import { Releve, Tableau, type DefTableau } from '../src/tableau'
import { disque, racine } from './ressources'

export interface Bilan extends Omit<Jugement, 'bin' | 'releve'> {
  nom: string
  choix: PrendreMontrer['choix'] | DonnerGlisser['choix'] | SortirMontrer['choix'] | Tenir['choix'] | PorterPoser['choix'] | Tourner['choix'] | Brandir['choix']
  recherche: Recherche | null
  volumes: { figes: number; endroitsFiges: number; stricts: number; endroitsStricts: number }
  saut: number
  secondes: number
  propre: boolean
}
// Les plans qui ont déjà donné un tableau propre : la recherche les essaie d'abord, et s'enrichit toute seule.
const CONNUS = racine('scene/plans-connus.json')
const plansConnus = (): Plan[] => (existsSync(CONNUS) ? (JSON.parse(readFileSync(CONNUS, 'utf8')) as Plan[]) : [])
function retenir(plan: Plan): void {
  const l = plansConnus()
  if (l.some((p) => JSON.stringify(p) === JSON.stringify(plan))) return
  writeFileSync(CONNUS, '[\n' + [...l, plan].map((p) => ' ' + JSON.stringify(p)).join(',\n') + '\n]\n')
}
const cm = (x: number) => (x * 100).toFixed(1) + ' cm'

/** Monte un tableau, choisit ou relit son plan, le juge. `dire` : où écrire le compte rendu. */
export async function controler(def: DefTableau, o: { plan?: Plan; dir?: string; detail?: boolean; suivi?: boolean; dire?: (s: string) => void } = {}): Promise<Bilan> {
  const dire = o.dire ?? (() => {})
  const dir = o.dir ?? '/tmp/pipeline-3d/releve'
  mkdirSync(dir, { recursive: true })
  const t0 = performance.now()
  const T = await Tableau.monter(def, disque, true)
  const controle = new Controle(T, new Releve(T))
  const fait = def.geste?.fait
  const deux = fait === 'donner-glisser' || fait === 'sortir-montrer' || fait === 'tenir' || fait === 'porter-poser' || fait === 'tourner' || fait === 'brandir'
  // Ces gestes n'ont pas encore de plan à chercher : tout s'y déduit des fiches (voir src/donner.ts, src/sortir.ts, src/tenir.ts, src/porter.ts, src/tourner.ts, src/brandir.ts).
  const geste: PrendreMontrer | DonnerGlisser | SortirMontrer | Tenir | PorterPoser | Tourner | Brandir = fait === 'tourner' ? new Tourner(T) : fait === 'brandir' ? new Brandir(T) : fait === 'porter-poser' ? new PorterPoser(T) : fait === 'donner-glisser' ? new DonnerGlisser(T, {}, { toutes: T.meubles.get(def.geste!.dans ?? '')?.fiche.prises.filter((p) => p.genre === 'fente').map((p) => p.nom) }) : fait === 'sortir-montrer' ? new SortirMontrer(T) : fait === 'tenir' ? new Tenir(T) : new PrendreMontrer(T)
  let recherche: Recherche | null = null
  let plan = o.plan ?? (deux ? PLAN : undefined)
  if (!plan && geste instanceof PrendreMontrer) {
    recherche = choisir(geste, controle, o.suivi ? dire : undefined, plansConnus())
    plan = recherche.plan
    dire(recherche.trouve
      ? `Plan retenu après ${recherche.essayes} façons de faire essayées (${recherche.secondes} s) : ${JSON.stringify(plan)}`
      : `AUCUN plan propre après ${recherche.essayes} façons de faire essayées (${recherche.secondes} s). Le moins mauvais est joué : ${JSON.stringify(plan)}`)
  }
  plan ??= PLAN
  if (geste instanceof PrendreMontrer) geste.regler(plan)
  const j = juger(geste, controle)
  writeFileSync(`${dir}/releve.bin`, Buffer.from(j.bin.buffer))
  writeFileSync(`${dir}/releve.json`, JSON.stringify(j.releve))
  const ch = geste.choix
  dire(def.nom)
  dire(`Tableau rejoué : ${j.images} images, ${j.points} points de peau, ${controle.NV} volumes (${((performance.now() - t0) / 1000).toFixed(1)} s de calcul, sans navigateur).`)
  if (geste instanceof PrendreMontrer && geste.choix) dire(`Décidé par le geste : penché à ${Math.round(geste.choix.penche * 100)} %, bras déplié à ${Math.round(geste.choix.portee * 100)} %, doigts fermés à ${geste.choix.fermeture.doigts.map((g) => Math.round(g * 100)).join(', ')} %, pouce à ${Math.round(geste.choix.fermeture.pouce * 100)} %${plan.avance ? `, personnage ${plan.avance > 0 ? 'avancé' : 'reculé'} de ${cm(Math.abs(plan.avance))}` : ''}.`)
  else dire(`Décidé par le geste : ${JSON.stringify(ch)}`)
  dire('\n── 1. Les volumes, jugés par le contrôle commun du banc d\'essai ──')
  let sortie = ''
  try {
    sortie = execFileSync('node', [racine('../banc-essai/outils/controle.cjs'), dir, ...(o.detail ? ['--detail'] : [])], { encoding: 'utf8' })
  } catch (err) {
    sortie = (err as { stdout?: string }).stdout ?? String(err)
  }
  dire(sortie.trimEnd())
  dire('\n── 2. La peau, point par point (plus de 3 mm, même une seule image) ──')
  dire(`${j.traversees} traversées en ${j.endroits.length} endroits.`)
  for (const g of j.endroits.slice(0, o.detail ? 200 : 14)) dire(`  ${cm(g.max).padStart(8)}  ${g.duree.toFixed(2).padStart(5)} s  ${g.quoi}  (le pire à ${g.quand.toFixed(2)} s)`)
  if (j.pliures.length) dire(`Pliures entre parties voisines (mesurées, à juger à l'œil au-delà de 3 cm) : ${j.pliures.slice(0, 4).map((g) => `${g.quoi.replace('pliure ', '')} ${cm(g.max)}`).join(' ; ')}.`)
  dire(`Paume sur la prise : écart le plus grand ${cm(j.prise)}. Pied posé qui glisse : ${cm(j.glisse)}. Main ou pied hors de portée : ${cm(j.horsPortee)}. Poignet plié au plus de ${Math.round((j.poignet * 180) / Math.PI)}°.`)
  const rv = JSON.parse(readFileSync(`${dir}/rapport.json`, 'utf8'))
  // Le contrôle commun ne connaît pas les parties jointes par construction (la tête de Plume coiffe son
  // corps) : ce qu'il lit entre elles n'est pas compté ici, la peau les mesure comme des pliures.
  const partieDe = (id: string) => id.split('.').slice(0, 2).join('.')
  // Il lit aussi les membres aplatis (une aile) comme des boudins ronds : entre deux parties d'un même
  // corps dont l'une est aplatie, c'est la peau, qui connaît la vraie forme, qui juge.
  const plats = new Set(controle.releve.desc.filter((d) => d.plein).map((d) => d.id))
  const memeCorps = (t: { a: string; b: string }) => t.a.split('.')[0] === t.b.split('.')[0] && T.persos.has(t.a.split('.')[0])
  const jointe = (t: { a: string; b: string }) => controle.paireJointe.has(`${partieDe(t.a)}|${partieDe(t.b)}`) || (memeCorps(t) && (plats.has(t.a) || plats.has(t.b)))
  // Une main et l'objet qu'elle tient ou touche pour le prendre : le contrôle commun les lit par la paume en œuf, bien
  // plus grosse que les doigts d'une pince ; c'est la peau, point par point, qui juge si la main entre dans l'objet.
  // Même chose pour un membre aplati (l'aile) contre un objet : le contrôle commun le lit rond.
  const objets = new Set([...T.objets.keys()])
  const tenuOuPlat = (t: { a: string; b: string; enMain?: boolean }) => !!t.enMain || ((plats.has(t.a) || plats.has(t.b)) && (objets.has(t.a.split('.')[0]) || objets.has(t.b.split('.')[0])))
  const parLaPeau = ((rv.strict?.liste ?? []) as { a: string; b: string; enMain?: boolean }[]).filter((t) => !jointe(t) && tenuOuPlat(t)).length
  const strictes = ((rv.strict?.liste ?? []) as { a: string; b: string; enMain?: boolean }[]).filter((t) => !jointe(t) && !tenuOuPlat(t))
  const figees = ((rv.traversees?.liste ?? []) as { a: string; b: string }[]).filter((t) => !jointe(t))
  const ecartees = (rv.strict?.traversees ?? 0) - strictes.length - parLaPeau
  if (parLaPeau) dire(`${parLaPeau} lectures strictes des volumes entre une main et l'objet qu'elle tient ou touche, ou entre une aile et un objet, ne sont pas comptées : la peau les juge.`)
  if (controle.jointes.length || ecartees) dire(`Parties jointes par construction : ${controle.jointes.join(' ; ') || 'aucune'}.${ecartees ? ` ${ecartees} lectures strictes des volumes ne sont pas comptées (parties jointes, ou membre aplati que le contrôle commun lit rond) : la peau les juge.` : ''}`)
  const endroits = (l: { a: string; b: string }[]) => new Set(l.map((t) => [partieDe(t.a), partieDe(t.b)].sort().join('|'))).size
  const volumes = { figes: figees.length, endroitsFiges: endroits(figees), stricts: strictes.length, endroitsStricts: endroits(strictes) }
  const net = j.endroits.length === 0 && j.horsPortee < 0.001 && j.prise < 0.003 && !volumes.stricts
  dire(net ? '\nTableau PROPRE : rien ne se traverse dans ce qui est calculé.' : '\nTableau À REPRENDRE : des défauts restent.')
  if (net && recherche?.trouve) retenir(plan)
  const { bin: _b, releve: _r, ...reste } = j
  return { nom: def.nom, ...reste, choix: ch, recherche, volumes, saut: rv.saut?.d ?? 0, secondes: Math.round((performance.now() - t0) / 100) / 10, propre: net }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const opt = (n: string) => args.includes(n)
  const val = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined)
  const fichier = args.find((a) => a.endsWith('.json') && a !== val('--sortie') && a !== val('--fente')) ?? racine('scene/pomme.json')
  const fichierPlan = fichier.replace(/\.json$/, '.plan.json')
  const def = JSON.parse(readFileSync(fichier, 'utf8')) as DefTableau
  const fente = val('--fente')
  if (fente && def.geste) def.geste.fente = fente
  const range = existsSync(fichierPlan) && !opt('--plan') ? ({ ...PLAN, ...JSON.parse(readFileSync(fichierPlan, 'utf8')).plan } as Plan) : undefined
  const bilan = await controler(def, { plan: range, dir: val('--sortie'), detail: opt('--detail'), suivi: opt('--suivi'), dire: (s) => console.log(s) })
  if (opt('--ecrire')) {
    if ('plan' in bilan.choix) writeFileSync(fichierPlan, JSON.stringify({ plan: bilan.choix.plan, choisiPar: bilan.recherche ? 'le contrôle' : 'plan déjà rangé', propre: bilan.propre }, null, 1) + '\n')
    writeFileSync(fichier.replace(/\.json$/, fente ? `.controle.${fente}.json` : '.controle.json'), JSON.stringify(bilan, null, 1) + '\n')
  }
  process.exit(bilan.propre ? 0 : 1)
}
