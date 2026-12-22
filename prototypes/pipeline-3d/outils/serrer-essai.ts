// L'essai du cadrage au téléphone (src/serrer.ts), sans navigateur : npx tsx outils/serrer-essai.ts
import { PerspectiveCamera, Vector3 } from 'three'
import { serrer } from '../src/serrer'

let rate = 0
const dire = (ok: boolean, quoi: string) => { console.log(ok ? 'OK  ' : 'RATÉ', quoi); if (!ok) rate++ }
const base = { fov: 55, aspect: 915 / 412, pieds: new Vector3(2.4, 0, 0.4), taille: 0.95, but: 0.2 }
const oeilDe = (v: number[]) => { const c = new PerspectiveCamera(base.fov, base.aspect, 0.1, 200); c.position.fromArray(v); c.lookAt(v[3], v[4], v[5]); c.updateMatrixWorld(); return c }
const haut = (v: number[]) => { const c = oeilDe(v); return (base.pieds.clone().setY(base.taille).project(c).y - base.pieds.clone().project(c).y) / 2 }
const dans = (v: number[], p: Vector3) => { const q = p.clone().project(oeilDe(v)); return Math.abs(q.x) <= 0.93 && Math.abs(q.y) <= 0.93 }
const large = [-2.5, 6.2, 13.5, -2.5, 0.2, -1.6]

const seule = serrer({ ...base, vue: large, points: [] })!
dire(!!seule && Math.abs(haut(seule) - 0.2) < 0.03, `Plume seule : ${Math.round(haut(large) * 100)} % → ${Math.round(haut(seule) * 100)} % de la hauteur`)
const pts = [new Vector3(-4, 0, 0.8), new Vector3(8, 0.8, -2), new Vector3(-1.3, 1, -2.3)]
const avec = serrer({ ...base, vue: large, points: pts })!
dire(haut(avec) > haut(large) && [...pts, base.pieds].every((p) => dans(avec, p)), `avec trois cibles écartées : ${Math.round(haut(avec) * 100)} %, tout reste dans l'image`)
dire(serrer({ ...base, vue: avec, points: pts }) === null, 'resserrer deux fois ne bouge plus')
dire(serrer({ ...base, vue: [2.4, 1, 3, 2.4, 0.5, 0], points: [] }) === null, 'déjà près : rien ne bouge')
dire(serrer({ ...base, vue: [2.4, 1, -3, 2.4, 0.5, -9], points: [] }) === null, 'Plume hors de la vue demandée : rien ne bouge')
const loin = serrer({ ...base, vue: large, points: [new Vector3(400, 0, 0)] })!
dire(Math.abs(haut(loin) - haut(seule)) < 0.01, 'une chose déjà hors de la vue ne retient pas la caméra')
const bas = serrer({ ...base, vue: large, points: [], couvert: 0.33 })!
dire(base.pieds.clone().project(oeilDe(bas)).y > -0.34, 'des boutons en bas : les pieds de Plume restent au-dessus')
process.exit(rate ? 1 : 0)
