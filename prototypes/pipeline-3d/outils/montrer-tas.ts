// Le contrôle de B4 à la poste (« le pire, c'est ça ») : Barnabé, assis, plâtré, montre de la main droite les
// lettres en vrac sur le casier (pose « montrerR » tournée vers elles par montrerVers, src/vie.ts), et les regarde.
// Joué image par image sans navigateur, comme dans la page (src/tri.ts) : la pose s'installe, est tenue, s'en va.
// On compare à la même scène sans le geste (ce qui s'y traverse déjà n'est pas dû au geste).
// Usage : npx tsx outils/montrer-tas.ts   (sort avec le code 1 si le geste ajoute une traversée)
import { Box3, Vector3, type Object3D } from 'three'
import { Controle, quiComptent, Suites } from '../src/controle'
import { Releve, Tableau, type DefTableau } from '../src/tableau'
import { montrerVers, Vivant } from '../src/vie'
import { disque, racine } from './ressources'
import { readFileSync } from 'node:fs'

const def = JSON.parse(readFileSync(racine('scene/sacoche.json'), 'utf8')) as DefTableau
def.nom = 'À la poste : Barnabé montre les lettres en vrac (B4)'
delete def.geste
for (let i = 0; i < 3; i++) def.objets.push({ id: 'tas' + i, objet: 'lettre', sur: 'casier', en: [0, 0] })
const T = await Tableau.monter(def, disque, true)
const casier = T.meubles.get('casier')!
// Le tas, posé comme dans la page (src/tri.ts, const tas).
const b3 = new Box3().setFromObject(casier.racine)
casier.racine.updateMatrixWorld(true)
b3.applyMatrix4(casier.racine.matrixWorld.clone().invert())
const tas: Object3D[] = []
for (const [i, [x, z, r]] of ([[-0.05, -0.035, 0.25], [0.0, -0.045, -0.35], [-0.03, -0.03, 0.9]] as const).entries()) {
  const o = T.objets.get('tas' + i)!.racine
  casier.racine.attach(o)
  o.position.set(b3.min.x + (b3.max.x - b3.min.x) * 0.5 + x, b3.max.y + 0.0045 * i, b3.min.z + (b3.max.z - b3.min.z) * 0.5 + z)
  o.rotation.set(0, r, 0)
  tas.push(o)
}
// sans le tas qui touche le casier par construction : posé dessus
const barnabe = T.persos.get('barnabe')!
const plume = T.persos.get('plume')!
T.objets.get('sacoche')!.racine.visible = true
const controle = new Controle(T, new Releve(T))
const milieu = () => tas[0].getWorldPosition(new Vector3())
const tete = (b: typeof barnabe) => b.versMonde(b.position('head'))
const FPS = 60
const DOSE = 0.75

function jouer(avecGeste: boolean): { quoi: string; max: number; quand: number }[] {
  const vie = new Vivant(barnabe, { graine: 17 })
  const s = new Suites()
  const N = 4 * FPS
  for (let f = 0; f <= N; f++) {
    const t = f / FPS
    if (avecGeste) vie.tenir('montrerR', t < 3 ? DOSE : 0)   // tenue 3 s, puis retombe
    vie.image(1 / FPS)
    barnabe.mouvoir(t, vie.couches())
    barnabe.poserPieds()
    const cl = barnabe.duMonde(avecGeste && t < 3 ? milieu() : tete(plume))
    barnabe.regarder(cl, 0.8, barnabe.fiche.cou.lacet, barnabe.fiche.cou.haut, barnabe.fiche.cou.bas)
    barnabe.exprimer({ triste: 0.6 })
    barnabe.yeux(cl, 1)
    barnabe.pendre()
    barnabe.racine.updateMatrixWorld(true)
    if (avecGeste) montrerVers(barnabe, 'R', milieu(), vie.dose('montrerR') / DOSE)
    plume.mouvoir(t)
    plume.poserPieds()
    plume.pendre()
    plume.racine.updateMatrixWorld(true)
    s.noter(f, quiComptent(controle.image()))
  }
  return s.bilan(FPS).map((g) => ({ quoi: g.quoi, max: g.max, quand: g.quand }))
}
const cm = (x: number) => (x * 100).toFixed(1) + ' cm'
const avant = jouer(false)
const apres = jouer(true)
const dire = (l: typeof avant) => l.map((e) => `  ${cm(e.max).padStart(8)}  ${e.quoi}  (à ${e.quand.toFixed(2)} s)`).join('\n') || '  rien'
console.log(def.nom)
console.log(`Sans le geste :\n${dire(avant)}`)
console.log(`Avec le geste :\n${dire(apres)}`)
const neufs = apres.filter((e) => !avant.some((a) => a.quoi === e.quoi))
console.log(neufs.length ? `\nÀ REPRENDRE : ${neufs.length} traversée(s) dues au geste.` : '\nPROPRE : le geste n\'ajoute aucune traversée.')
process.exit(neufs.length ? 1 : 0)
