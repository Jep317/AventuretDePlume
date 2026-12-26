// Le contrôle des TRAJETS dans la poste, sans navigateur : ce que le contrôle d'un tableau (outils/controle.ts) ne
// rejoue pas. Les personnages qui passent la porte et vivent dans la pièce, image par image (60 par seconde), avec le
// même code que les pages :
//   1. Plume entre par la porte en sautillant jusqu'à sa place (src/tri.ts, entrer) ;
//   2. elle repart par le chemin de la porte, puis revient (src/navigation.ts : depart, arrivee ; scene/poste.lieu.json) ;
//   3. Margot entre en volant, reste en l'air, lâche son mot et repart (src/passage-margot.ts) ;
//   4. Plume va ramasser le mot de Margot sur le plancher (src/tournee.ts, allerVers), puis sort de là par la porte ;
//   5. à sa place, Plume salue, se réjouit, s'accroupit (ce que les pages lui font faire entre deux gestes jugés), tournée
//      vers nous comme les pages le font (tri.ts et tournee.ts, feter : de profil, son aile droite entrait dans le casier).
//      LACET=-0.9 rejoue l'ancien défaut (de profil, vers Barnabé).
// La peau, point par point, contre les meubles et le décor (src/controle.ts). Barnabé est assis, Margot hors du
// tableau quand elle n'est pas en scène. Le sol, les pliures et les parties d'un même corps ne sont pas comptés ici
// (le contrôle de chaque tableau s'en charge) : seulement ce qui se cogne au décor, aux meubles, aux autres.
// Usage : npx tsx outils/trajets.ts [--detail]   Sort avec le code 1 s'il reste une traversée.
import { Object3D, PerspectiveCamera, Vector3 } from 'three'
import { Controle, quiComptent, Suites } from '../src/controle'
import { ajouter as ajouterDecor, lire as lireDecor, placer as placerDecor } from '../src/decor'
import { arrivee, depart, jalonner, type DeclLieu } from '../src/navigation'
import { PassageMargot } from '../src/passage-margot'
import { Releve, Tableau, type DefTableau } from '../src/tableau'
import { Sautiller, VIF, Vivant, vivre } from '../src/vie'
import { readFileSync } from 'node:fs'
import { disque, racine } from './ressources'
const lire = (p: string): unknown => JSON.parse(readFileSync(racine(p), 'utf8'))

const detail = process.argv.includes('--detail')
// --seulement entree,margot,mot,gestes : ne rejouer que ces étapes (pour aller vite pendant une retouche).
const seul = process.argv.includes('--seulement') ? process.argv[process.argv.indexOf('--seulement') + 1].split(',') : null
const veut = (e: string) => !seul || seul.includes(e)
const tri = lire('scene/tri.json') as DefTableau
const DECOR = lireDecor(lire('scene/poste.decor.json'))
const LIEU = lire('scene/poste.lieu.json') as DeclLieu
const def = ajouterDecor({ ...tri, objets: [], personnages: [...tri.personnages, { id: 'margot', modele: 'margot', en: [3.4, 0] }] }, DECOR)
delete def.geste
const T = await Tableau.monter(def, disque, true)
placerDecor(T, DECOR)
const controle = new Controle(T, new Releve(T))
const plume = T.persos.get('plume')!, barnabe = T.persos.get('barnabe')!, margot = T.persos.get('margot')!
const viePlume = new Vivant(plume, { graine: 5 })
const vieBarnabe = new Vivant(barnabe, { graine: 17 })
// Une vue de la poste, pour le bord de l'image que Margot vise en repartant (derrière le mur : une fois la porte passée).
const camera = new PerspectiveCamera(35, 16 / 9, 0.05, 200)
camera.position.set(0, 1.4, 3.4)
camera.lookAt(0.3, 0.6, 0)
const passage = new PassageMargot(margot, camera)
const P0 = tri.personnages.find((p) => p.id === 'plume')!
const place = new Vector3(P0.en![0], 0, P0.en![1])
const lacetPlace = P0.lacet ?? 0
const tete = (b: typeof plume) => b.versMonde(b.position('head'))

const DT = 1 / 60
let t = 0
const suites = new Suites()
let f = 0
// Ne compte que ce qui se cogne à un meuble, au décor, ou à un autre personnage.
const autres = (q: string) => { const c = q.split(' × ')[1]?.replace(/ \(.*$/, '') ?? ''; return T.meubles.has(c.split('.')[0]) || T.meubles.has(c) || /^(plume|barnabe|margot)\./.test(c) }
/** Une image : Barnabé vit assis, puis le contrôle relit la peau. */
function juger(etape: string): void {
  vieBarnabe.image(DT)
  vivre(barnabe, vieBarnabe, { t, regard: tete(plume) })
  const d = quiComptent(controle.image()).filter((x) => autres(x.quoi)).map((x) => ({ quoi: `${etape} : ${x.quoi}`, d: x.d }))
  suites.noter(f++, d)
  t += DT
}
/** Plume sautille par ces points (comme les pages : position, accroupi, lacet du chemin). */
function sautiller(points: Vector3[], etape: string, forme?: typeof VIF, pause?: number): void {
  const s = new Sautiller(points, forme, pause)
  for (let u = 0; ; u += DT) {
    const a = s.a(u)
    plume.racine.position.copy(a.pos)
    plume.racine.rotation.y = a.lacet
    viePlume.image(DT)
    vivre(plume, viePlume, { t, plus: a.accroupi > 0.001 ? [{ nom: 'accroupir', u: a.accroupi }] : [], regard: tete(barnabe) })
    juger(etape)
    if (a.fini) break
  }
}
/** Plume à sa place, tournée de `lacet`, le temps de `duree` secondes (un geste peut y être joué). */
function rester(duree: number, etape: string, lacet = lacetPlace, regard?: Vector3): void {
  plume.racine.position.copy(place)
  plume.racine.rotation.y = lacet
  for (let u = 0; u < duree; u += DT) {
    viePlume.image(DT)
    vivre(plume, viePlume, { t, regard: regard ?? tete(barnabe) })
    juger(etape)
  }
}

// 1. L'entrée (src/tri.ts, entrer).
if (veut('entree')) sautiller([new Vector3(2.25, 0, 0.02), new Vector3(1.85, 0, 0.04), new Vector3(1.6, 0, 0.05)], 'entrée, jusqu\'au seuil')
if (veut('entree')) sautiller([new Vector3(1.6, 0, 0.05), new Vector3(1.05, 0, 0.05), new Vector3(0.7, 0, 0.03), place.clone()], 'entrée, du seuil à Barnabé')
// 2. Margot passe (Plume à sa place, qui la regarde).
plume.racine.position.copy(place)
const voler = async (p: Promise<void>, etape: string) => {
  let fini = false
  void p.then(() => (fini = true))
  while (!fini) {
    passage.image(DT, t, tete(plume), 0)
    viePlume.image(DT)
    plume.racine.rotation.y = lacetPlace
    vivre(plume, viePlume, { t, regard: margot.racine.visible ? tete(margot) : tete(barnabe) })
    juger(etape)
    await Promise.resolve()
  }
}
const mot = new Object3D()
if (veut('margot') || veut('mot')) {
  await voler(passage.entrer(), 'Margot entre')
  for (let u = 0; u < 1.5; u += DT) { passage.image(DT, t, tete(plume), 0.4); juger('Margot parle') }
  await voler(passage.repartir(mot), 'Margot repart')
  for (let u = 0; u < 1.2; u += DT) passage.image(DT, t, tete(plume), 0)
}
margot.racine.position.set(9, 0, 9)
// 3. Le mot ramassé (allerVers, recul 0,3), puis la sortie par la porte, de là ; et le retour à sa place.
const m = mot.position.clone().setY(0)
const but = m.clone().add(place.clone().sub(m).setY(0).normalize().multiplyScalar(0.3))
if (veut('mot')) {
  sautiller(jalonner([place.clone(), but], 0.36), 'vers le mot', VIF, 0.03)
  void viePlume.jouer('accroupir')
  for (let u = 0; u < 0.8; u += DT) { viePlume.image(DT); vivre(plume, viePlume, { t, regard: m }); juger('ramasser le mot') }
  const porte = LIEU.touchables.find((x) => x.vers === 'village.place')!
  sautiller(depart(porte, but, 0.36), 'sortie', VIF, 0.03)
  sautiller(arrivee(LIEU, 'village.place', 1.6, 0.36), 'retour', VIF, 0.03)
}
// 4. Les gestes de Plume à sa place, tournée vers nous (feter).
for (const g of veut('gestes') ? ['saluer', 'joie', 'accroupir'] : []) {
  if (!plume.duree(g)) continue
  void viePlume.jouer(g)
  rester(plume.duree(g) + 0.2, g, process.env.LACET ? Number(process.env.LACET) : -0.1)
}

const bilan = suites.bilan(60)
console.log(`Trajets dans la poste : ${f} images (${(f / 60).toFixed(1)} s), ${controle.points} points de peau, ${controle.NV} volumes.`)
if (!bilan.length) console.log('Aucune traversée : propre.')
for (const b of bilan) console.log(`  ${b.quoi} : ${(b.max * 100).toFixed(1)} cm, ${b.duree.toFixed(2)} s, à ${b.quand.toFixed(2)} s${detail ? ` (${b.fois} fois)` : ''}`)
process.exit(bilan.length ? 1 : 0)
