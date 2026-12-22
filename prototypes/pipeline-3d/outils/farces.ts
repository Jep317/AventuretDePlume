// Le contrôle des farces, sans navigateur (lot F0 du chantier des farces, 22/12) : pour chaque fichier de décor qui
// déclare des farces (scene/*.decor.json, « farces »), monte le décor et vérifie
//   - que chaque farce a son animation, ses objets, et ne fait pas bouger un objet utile (UTILES de src/farces.ts) ;
//   - qu'aucune farce n'est à moins de 30 cm (ECART_UTILE) d'une cible utile : les sorties du décor, ce que les
//     fichiers de lieu du même décor font toucher (scene/*.lieu.json : zones et objets), les objets utiles du décor
//     (lettres, boîtes, poteau…), et les « utiles » que le décor déclare en plus (une trappe, une case).
// Sinon la farce « vole » le toucher de l'utile (piège du grenier, 21/12).
// Usage : npx tsx outils/farces.ts [scene/grenier.decor.json …] [--detail]   (sans fichier : tous les décors qui ont des
//         farces ; --detail : montre aussi les écarts tolérés, ceux dont la farce dit « pres » : la raison)
// Sort avec le code 1 si une farce n'est pas propre.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { Box3, Group, Vector3 } from 'three'
import { ajouter, lire, placer, sorties } from '../src/decor'
import { ANIMS, ECART_UTILE, lireFarces, monterFarces, UTILES } from '../src/farces'
import { ANIMS_PORT } from '../src/port-farces'
import type { DeclLieu } from '../src/navigation'
import { Tableau, type DefTableau, type Objet } from '../src/tableau'
import { disque, racine } from './ressources'

// Les animations propres à un lieu (elles sont dans le code de sa page) : leur nom suffit ici.
const PROPRES: Record<string, string[]> = { 'grenier.decor.json': ['araignee', 'toupie', 'cubes'], 'quai.decor.json': Object.keys(ANIMS_PORT),
  // la rivière (lot F3, src/riviere-farces.ts ; son « tomber » et son « filer » à elle passent avant les communs)
  'riviere-ouest.decor.json': ['tomber'], 'berge.decor.json': ['filer'], 'hutte.decor.json': ['culEnLair'],
  // la poste la nuit (lot F5, src/qg-farces.ts)
  'qg.decor.json': ['vaciller', 'retourner', 'emporter', 'claquer', 'fuite'] }

const lireJson = (p: string) => JSON.parse(readFileSync(racine(p), 'utf8'))
const cleDe = (lieu: string) => (lieu.startsWith('port.') ? 'quai' : lieu.slice(lieu.indexOf('.') + 1).replace('rue-de-mirabou', 'rue'))
const lieux = (): DeclLieu[] => [...readdirSync(racine('scene')).filter((f) => f.endsWith('.lieu.json')).map((f) => `scene/${f}`), ...readdirSync(racine('scene/tournee')).map((f) => `scene/tournee/${f}`)].map(lireJson)

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const fichiers = args.length ? args : readdirSync(racine('scene')).filter((f) => f.endsWith('.decor.json')).map((f) => `scene/${f}`).filter((f) => lireFarces(lireJson(f)).length)
let sale = 0
for (const f of fichiers) {
  const json = lireJson(f)
  const nom = f.split('/').pop()!.replace('.decor.json', '')
  const DECOR = lire(json)
  // Un lieu dont la scène a ses propres meubles (scene/<nom>.json : l'horloge et le panneau du ponton, le débarcadère de
  // la crique) : ils sont montés aussi (des objets y sont accrochés, et ce sont souvent les utiles).
  const scene = existsSync(racine(`scene/${nom}.json`)) ? (lireJson(`scene/${nom}.json`) as { meubles?: unknown[] }) : null
  const T = await Tableau.monter(ajouter({ nom, meubles: scene?.meubles ?? [], objets: [], personnages: [], jeu: 0.002 } as unknown as DefTableau, DECOR), disque)
  const poses = placer(T, DECOR)
  const g = new Group()
  for (const o of T.meubles.values()) if (!o.racine.parent) g.add(o.racine)
  g.updateMatrixWorld(true)
  const M = (id: string): Objet | undefined => T.meubles.get(id) ?? poses.find((p) => p.d.objet === id)?.o
  const decl = lireFarces(json)
  const fautes: string[] = []
  // Les animations : communes, ou propres au lieu (on les remplace ici par une anim vide).
  const vides = Object.fromEntries((PROPRES[`${nom}.decor.json`] ?? []).map((n) => [n, { duree: 1, image() {} }]))
  for (const d of decl) {
    if (!ANIMS[d.anim] && !vides[d.anim]) fautes.push(`« ${d.id} » : animation « ${d.anim} » inconnue`)
    if (UTILES.test(d.bouge ?? d.id)) fautes.push(`« ${d.id} » fait bouger un objet utile`)
    for (const i of d.objets ?? [d.bouge ?? d.id]) if (!M(i)) fautes.push(`« ${d.id} » : pas d'objet « ${i} » dans le décor`)
  }
  const farces = monterFarces(M, g, decl.filter((d) => ANIMS[d.anim] || vides[d.anim]), { anims: vides })
  const leurs = new Set(decl.flatMap((d) => [d.bouge ?? d.id, ...(d.objets ?? [])]))

  // Les cibles utiles, dans le repère du lieu.
  const utiles: { nom: string; boite: Box3 }[] = []
  const zone = (o: Objet, z: string, nomU: string) => {
    const zz = o.fiche.zones?.[z]
    if (!zz) return
    const c = new Vector3(...zz.centre), d = new Vector3(...zz.demi)
    utiles.push({ nom: nomU, boite: new Box3(c.clone().sub(d), c.clone().add(d)).applyMatrix4(o.racine.matrixWorld) })
  }
  const entier = (o: Objet, nomU: string) => { if (!leurs.has(o.id)) utiles.push({ nom: nomU, boite: new Box3().setFromObject(o.racine) }) }
  for (const s of sorties(json)) { const o = M(s.touche); if (o) (s.zone ? zone(o, s.zone, `sortie ${s.touche}#${s.zone}`) : entier(o, `sortie ${s.touche}`)) }
  for (const [id, o] of T.meubles) if (UTILES.test(id)) entier(o, id)
  for (const l of lieux().filter((l) => (l.decor ?? cleDe(l.lieu)) === nom)) {
    for (const t of l.touchables) {
      for (const z of t.zones ?? []) { const c = new Vector3(...z.centre), d = new Vector3(...z.taille).multiplyScalar(0.5); utiles.push({ nom: `${l.lieu} → ${t.vers}`, boite: new Box3(c.clone().sub(d), c.clone().add(d)) }) }
      for (const ob of t.objets ?? []) {
        if (ob.startsWith('perso:')) continue
        const [id, z] = ob.split('#'), o = M(id)
        if (o) (z ? zone(o, z, `${l.lieu} → ${t.vers} (${ob})`) : entier(o, `${l.lieu} → ${t.vers} (${ob})`))
      }
    }
  }
  for (const u of (json.utiles ?? []) as { nom: string; centre: [number, number, number]; taille: [number, number, number] }[]) {
    const c = new Vector3(...u.centre), d = new Vector3(...u.taille).multiplyScalar(0.5)
    utiles.push({ nom: u.nom, boite: new Box3(c.clone().sub(d), c.clone().add(d)) })
  }
  const toleres: string[] = []
  for (const [fa, u, d] of farces.tropPres(utiles)) {
    const x = `« ${fa} » à ${Math.round(d * 100)} cm de « ${u} » (il faut ${ECART_UTILE * 100} cm)`
    const dfa = decl.find((y) => y.id === fa)
    const pres = dfa?.pres
    // Posée sur une grande cible utile (« sol ») : son pied doit être dessus ; l'utile y prend le toucher d'abord.
    const sur = dfa?.sol && (u === dfa.sol || u.endsWith(`(${dfa.sol})`)) ? utiles.find((y) => y.nom === u) : undefined
    const pied = sur ? M(dfa!.bouge ?? dfa!.id)?.racine.getWorldPosition(new Vector3()) : undefined
    if (sur && pied && sur.boite.clone().expandByScalar(0.05).containsPoint(pied)) toleres.push(`${x} : posée sur « ${dfa!.sol} » (sol)`)
    else if (pres) toleres.push(`${x} : toléré, ${pres}`)
    else fautes.push(x)
  }
  console.log(`${f} : ${farces.noms.length} farces (${farces.noms.join(', ')}), ${utiles.length} cibles utiles — ${fautes.length ? 'À REPRENDRE' : 'propre'}${toleres.length ? ` (${toleres.length} écarts tolérés)` : ''}`)
  for (const x of fautes) console.log('   ✗ ' + x)
  if (process.argv.includes('--detail')) for (const x of toleres) console.log('   ~ ' + x)
  sale += fautes.length
}
process.exit(sale ? 1 : 0)
