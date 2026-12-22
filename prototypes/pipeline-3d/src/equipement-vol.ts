// Un équipement de vol sur le dos (commun, 22/12) : de petites ailes, ou un sac à fusée. Il s'accroche à l'ancre « dos »
// que l'atelier écrit dans la fiche de chaque personnage : n'importe quel animal de l'aventure peut le porter, sans pièce
// taillée pour lui. Il s'anime d'après le vol en cours (vie.ts, PoseVol) ; c'est l'envolée commune (envolee.ts) qui le déplace.
import { ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import type { Personnage } from './personnage'
import type { EquipementVol, PoseVol, Vivant } from './vie'

const HAUT = new Vector3(0, 1, 0)
export type Equipement = 'ailes' | 'fusee'
const mat = (color: string, roughness = 0.8) => new MeshStandardMaterial({ color, roughness })

/** Une aile de tissu, tendue vers +x : trois festons. */
function aile(): ExtrudeGeometry {
  const s = new Shape()
  s.moveTo(0, 0.05)
  s.quadraticCurveTo(0.2, 0.26, 0.44, 0.2)
  s.quadraticCurveTo(0.38, 0.08, 0.31, 0.02)
  s.quadraticCurveTo(0.27, 0.05, 0.22, -0.05)
  s.quadraticCurveTo(0.15, 0.0, 0.11, -0.09)
  s.quadraticCurveTo(0.04, -0.06, 0, -0.05)
  return new ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 10 })
}

/** Équipe un personnage (au repos, posé dans la scène). Rend de quoi le retirer. */
export function equiper(b: Personnage, vie: Vivant, genre: Equipement): () => void {
  const corps = b.fiche.ancres.corps, dos = b.fiche.ancres.dos
  if (!dos?.centre || !corps?.rayons || !corps.centre) throw new Error(`${b.fiche.nom} n'a pas d'ancre « dos ».`)
  const e = b.fiche.taille / 0.9          // à la taille de celui qui le porte (Plume : 1)
  const g = new Group()
  g.scale.setScalar(e)
  g.position.set(dos.centre[0], dos.centre[1], dos.centre[2])
  // La sangle qui fait le tour du corps, dans le repère du personnage.
  const sangle = new Mesh(new TorusGeometry(1, 0.05, 8, 40), mat('#8A5A34'))
  sangle.rotation.x = Math.PI / 2
  sangle.scale.set(corps.rayons[0] * 1.02, corps.rayons[2] * 1.02, 0.35)
  sangle.position.set(corps.centre[0], corps.centre[1], corps.centre[2])
  let image: (vol: PoseVol | null, t: number) => void
  if (genre === 'ailes') {
    const geo = aile(), tissu = mat('#F6C65B'), ailes = [1, -1].map((c) => {
      const p = new Group(), m = new Mesh(geo, tissu)
      p.scale.x = c
      p.position.set(0.03 * c, 0.02, -0.035)
      p.add(m)
      g.add(p)
      return { p, c }
    })
    const noeud = new Mesh(new SphereGeometry(0.045, 14, 10), mat('#C8553D'))
    noeud.position.z = -0.03
    g.add(noeud)
    image = (vol, t) => {
      // Au sol, repliées vers l'arrière, elles respirent ; en l'air, elles battent (grandes ouvertes quand il plane).
      const k = vol?.ailes ?? 0
      const bat = vol?.phase == null ? 0.15 : 0.6 * Math.sin(vol.phase * 26)
      for (const { p, c } of ailes) p.rotation.set(0, c * (1.05 - 0.8 * k + 0.05 * Math.sin(t * 2)), c * k * bat)
    }
  } else {
    const metal = mat('#C8553D', 0.45), gris = mat('#6E747C', 0.5)
    const feux = [1, -1].map((c) => {
      const r = new Mesh(new CylinderGeometry(0.052, 0.052, 0.2, 18), metal)
      const nez = new Mesh(new ConeGeometry(0.052, 0.07, 18), mat('#F6C65B', 0.5))
      const tuyere = new Mesh(new CylinderGeometry(0.028, 0.045, 0.045, 16), gris)
      const feu = new Mesh(new ConeGeometry(0.036, 0.2, 14).rotateX(Math.PI).translate(0, -0.1, 0), new MeshBasicMaterial({ color: '#FFB03A', transparent: true, opacity: 0.85, depthWrite: false }))
      const coeur = new Mesh(new ConeGeometry(0.018, 0.12, 12).rotateX(Math.PI).translate(0, -0.06, 0), new MeshBasicMaterial({ color: '#FFF3C4', transparent: true, opacity: 0.95, depthWrite: false }))
      r.position.set(0.062 * c, 0, -0.06)
      nez.position.y = 0.135; tuyere.position.y = -0.12; feu.position.y = -0.14; coeur.position.y = -0.14
      r.add(nez, tuyere, feu, coeur)
      g.add(r)
      return [feu, coeur]
    }).flat()
    image = (vol, t) => {
      const k = vol ? Math.max(vol.ailes, vol.air) : 0
      for (const f of feux) { f.visible = k > 0.02; f.scale.set(1, k * (1 + 1.2 * (vol?.coup ?? 0)) * (0.85 + 0.2 * Math.sin(t * 47) + 0.1 * Math.sin(t * 71)), 1) }
    }
  }
  for (const x of [g, sangle]) x.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = !((o as Mesh).material as MeshBasicMaterial).isMeshBasicMaterial })
  // Accroché au buste, à sa place de repos : la bibliothèque remet le corps au repos juste avant.
  b.mouvoir(0)
  b.racine.updateMatrixWorld(true)
  const os = b.os[dos.os]
  for (const x of [g, sangle]) { b.racine.add(x); x.updateMatrixWorld(true); os.attach(x) }
  const eq: EquipementVol = { image }
  image(null, 0)
  vie.equipement = eq
  return () => { g.removeFromParent(); sangle.removeFromParent(); if (vie.equipement === eq) vie.equipement = null }
}

const portes = new WeakMap<Vivant, EquipementVol>()
/**
 * Les ailes de papillon ou le réacteur du vestiaire (src/vestiaire.ts), s'il les porte en ce moment : ils servent aussi à
 * voler, et s'animent par leurs propres os (aileL / aileR, flammeL / flammeR). Retirés, ils ne servent plus.
 */
export function equipementPorte(b: Personnage, vie: Vivant): void {
  const genre = b.pieces.has('butterfly') ? 'butterfly' : b.pieces.has('jetpack') ? 'jetpack' : null
  const avant = portes.get(vie)
  if (!genre) { if (avant && vie.equipement === avant) vie.equipement = null; portes.delete(vie); return }
  if (vie.equipement) return
  const eq: EquipementVol = {
    image(vol, t) {
      if (!b.pieces.has(genre)) return
      const k = vol?.ailes ?? 0
      for (const [cote, c] of [['L', 1], ['R', -1]] as const) {
        if (genre === 'butterfly') b.ajouter('aile' + cote, HAUT, c * (k * (vol?.phase == null ? 0.1 : 0.55 * Math.sin(vol.phase * 26)) + 0.04 * Math.sin(t * 2)))
        else b.os['flamme' + cote]?.scale.set(1, 1 + k * (0.9 + 1.1 * (vol?.coup ?? 0) + 0.25 * Math.sin(t * 47)), 1)
      }
    },
  }
  portes.set(vie, eq)
  vie.equipement = eq
}
