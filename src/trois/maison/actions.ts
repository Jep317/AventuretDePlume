import { Color, Group, Vector3, type Mesh, type MeshStandardMaterial, type Object3D } from 'three'
import type { CompanionId } from '../../data/companions'
import type { Acteur, Numero } from '../acteur'
import { ARC } from '../effets'
import { CONTRE, N, danser } from '../numeros'
import { F, Modele, hasard, type V3 } from '../modeler'
import { cloche, elastique, pas, plateau, ressort, saut, type Pose } from '../pose'
import { cry } from '../../audio/sfx'
import { BUISSON, COFFRE, POTAGER } from './decor'
import { LIEUX, type NomLieu } from './lieux'
import { ARBRE, BASSIN, CANAPE, ETAGE, FAUTEUIL, FEU, LIT } from './meubles'
import { O, PLAT, bulle } from './objets'
import type { Habitant, Theatre, Vue } from './theatre'

/** Les cachettes : où il se met, ce qui dépasse, et où toucher. */
export const CACHETTES: Record<string, { p: V3; ry: number; accroupi: number; rz?: number; touche: V3; dehors: V3 }> = {
  sofa: { p: [CANAPE.x - 0.35, 0.12, -1.02], ry: 0, accroupi: 0, touche: [CANAPE.x - 0.2, 0.6, -0.6], dehors: [-2.0, 0, 0.6] },
  armchair: { p: [FAUTEUIL.x - 0.08, ETAGE + 0.42, -1.06], ry: 0, accroupi: 0.2, touche: [FAUTEUIL.x, ETAGE + 0.75, -0.7], dehors: [-1.2, ETAGE, 0.45] },
  tree: { p: [ARBRE.x - 0.42, 0, ARBRE.z - 0.55], ry: 0.1, accroupi: 0, rz: 0.28, touche: [ARBRE.x - 0.1, 0.7, ARBRE.z], dehors: [ARBRE.x + 0.1, 0, 1.5] },
  chest: { p: [COFFRE.x, ETAGE - 0.12, COFFRE.z], ry: 0, accroupi: 0.6, touche: [COFFRE.x, ETAGE + 0.45, COFFRE.z], dehors: [2.5, ETAGE, 0.45] },
  bush: { p: [BUISSON.x - 0.1, 0.12, BUISSON.z - 0.62], ry: 0, accroupi: 0, touche: [BUISSON.x, 0.5, BUISSON.z], dehors: [BUISSON.x - 0.4, 0, 1.3] },
  bed: { p: [LIT.x - 0.02, ETAGE + LIT.h - 0.14, LIT.z + 0.05], ry: 0, accroupi: 0, rz: Math.PI / 2, touche: [LIT.x + 0.1, ETAGE + 0.6, LIT.z], dehors: [-1.3, ETAGE, 0.42] },
}

type Pos = (p: Pose, t: number, a: Acteur) => void
const num = (duree: number, pose: Pos, moments?: Numero['moments']): Numero => ({ duree, pose, moments })
/** Un point près de lui (il est tourné vers nous). */
const pres = (a: Acteur, x: number, y: number, z: number) => a.racine.position.clone().add(new Vector3(x, y, z))
const TOUR = Math.PI * 2
/** Entre ses deux mains, un peu devant : la balle tourne avec lui. */
function entreMains(a: Acteur, out: Vector3): void {
  const c = a.os('chest')
  a.os('handL', out).add(a.os('handR')).multiplyScalar(0.5)
  out.add(out.clone().sub(c).setLength(0.1))
}

/** Teinte tout le corps (suie, piment, farine), et revient à sa couleur. */
const teintes = new WeakMap<MeshStandardMaterial, Color>()
function teinter(a: Acteur, c: string, k: number): void {
  a.b.racine.traverse((o) => {
    const m = (o as Mesh).material as MeshStandardMaterial | undefined
    if (!m?.color) return
    let c0 = teintes.get(m)
    if (!c0) teintes.set(m, (c0 = m.color.clone()))
    m.color.copy(c0).lerp(new Color(c), k)
  })
}

/** Le corps blanc de farine (la couleur seule ne suffit pas : on l'éclaircit aussi). */
const lueurs = new WeakMap<MeshStandardMaterial, { c: Color; k: number }>()
function enfariner(a: Acteur, oui: boolean): void {
  teinter(a, '#ffffff', oui ? 0.72 : 0)
  a.b.racine.traverse((o) => {
    const m = (o as Mesh).material as MeshStandardMaterial | undefined
    if (!m?.emissive) return
    const l0 = lueurs.get(m) ?? { c: m.emissive.clone(), k: m.emissiveIntensity }
    lueurs.set(m, l0)
    m.emissive.copy(oui ? new Color('#ffffff') : l0.c)
    m.emissiveIntensity = oui ? 0.32 : l0.k
  })
}
function oiseau(): Group {
  const m = new Modele()
  m.add(F.boule(0.1, 18), '#6fb8e8', { s: [1, 0.95, 1.2], haut: '#a5d8f5' }).add(F.boule(0.075, 16), '#6fb8e8', { p: [0, 0.1, 0.07], haut: '#a5d8f5' })
  m.add(F.boule(0.07, 14), '#fff6e0', { p: [0, -0.02, 0.055], s: [0.95, 0.95, 1] }).add(F.cone(0.022, 0.05, 10), '#f39c4a', { p: [0, 0.095, 0.16], r: [1.57, 0, 0] })
  m.paire((s) => m.add(F.boule(0.014, 8), '#222', { p: [s * 0.036, 0.12, 0.13] }).add(F.boule(0.07, 12), '#4b96cc', { p: [s * 0.09, 0.01, -0.02], s: [0.3, 0.7, 1.2] }))
  return m.add(F.boite(0.07, 0.02, 0.14, 0.008), '#4b96cc', { p: [0, 0, -0.16], r: [0.3, 0, 0] }).fini()
}
function moustache(): Group {
  const m = new Modele()
  m.paire((s) => m.add(F.tuyau([[0, 0, 0], [s * 0.05, 0.012, 0], [s * 0.1, 0.0, -0.02], [s * 0.125, 0.035, -0.03]], 0.021, 12), '#6b3d24', { m: 'brillant' }))
  return m.fini()
}

/** Toutes les petites scènes de la maison. Une seule à la fois (`libre`). */
export class Jeux {
  libre = true
  constructor(private readonly T: Theatre) {}

  private hab(id: CompanionId): Habitant {
    return this.T.habitants.get(id)!
  }
  /** Joue une scène ; quoi qu'il arrive, on range tout et chacun retourne à son activité. */
  private async scene(ids: CompanionId[], f: () => Promise<void>, revenir = true): Promise<boolean> {
    if (!this.libre) return false
    this.libre = false
    const avant = ids.map((i) => [i, this.hab(i).nom] as const)
    try {
      await f()
    } finally {
      this.menage()
      for (const [i, l] of avant) {
        const a = this.hab(i).a
        teinter(a, '#ffffff', 0)
        a.parle = false
        a.racine.scale.setScalar(1)
        if (revenir && l) this.T.installer(i, l)
      }
      this.libre = true
    }
    return true
  }
  private objets: Object3D[] = []
  private pose<O extends Object3D>(o: O, p: Vector3): O {
    this.objets.push(o)
    return this.T.objet(o, p)
  }
  private menage(): void {
    for (const o of this.objets) o.removeFromParent()
    this.objets = []
  }

  /** Il quitte son activité d'un bond et vient au-devant de la pièce ; on se rapproche. */
  private async avancer(id: CompanionId, ou?: V3, l = 2.5, h = 1.95): Promise<Acteur> {
    const { T } = this
    const H = this.hab(id), L = H.lieu!
    T.quitter(id)
    H.lieu = null
    const s = new Vector3(...(ou ?? L.scene))
    T.approcher([s.x, s.y + 0.72, s.z], l, h, 0.07)
    await T.bondir(H.a, s, { haut: ou || L.vue === 'jardin' || L.vue === 'arbre' ? 0.5 : 0.35 })
    if (ou) T.vue = 'jardin'
    T.son('pop')
    H.a.jouer(num(0.4, (p, t) => { p.q = -0.24 * cloche(t, 0, 0.16) + 0.08 * ressort(t, 0.14, 22, 8) }))
    await T.attendre(0.35)
    return H.a
  }
  private async rentrer(id: CompanionId, nom: NomLieu): Promise<void> {
    const L = LIEUX[nom], a = this.hab(id).a
    const but = nom === 'swing' ? this.T.decor.balancoire.localToWorld(new Vector3(...L.p)) : new Vector3(...L.p)
    a.arreter()
    await this.T.bondir(a, but, { ry: L.ry })
    this.T.installer(id, nom)
  }
  private solo(id: CompanionId, f: (a: Acteur) => Promise<void>, ou?: V3): Promise<boolean> {
    const nom = this.hab(id).nom!
    return this.scene([id], async () => {
      const vue = this.T.vue
      const a = await this.avancer(id, ou)
      await f(a)
      this.menage()
      if (ou) this.T.voir(vue)
      await this.rentrer(id, nom)
    })
  }

  // ─── Le câlin ──────────────────────────────────────────────────────────────
  calin(id: CompanionId): Promise<boolean> {
    const { T } = this
    return this.solo(id, async (a) => {
      await T.attendre(0.35)
      const v = T.vitre(a)
      CONTRE.z = v.z
      CONTRE.y = v.y
      a.jouer({ ...N.calin, moments: [...N.calin.moments, [0.62, () => T.son('vent')], [0.97, () => { T.son('splat'); T.secouer(0.05) }], [1.6, () => T.son('scratch')], [3.1, () => T.son('pop')]].sort((x, y) => (x[0] as number) - (y[0] as number)) as Numero['moments'] })
      await T.attendre(N.calin.duree + 0.1)
    })
  }

  // ─── Le repas : bouche géante, joues pleines, ventre rond, et… ─────────────
  nourrir(id: CompanionId): Promise<boolean> {
    const { T } = this
    return this.solo(id, async (a) => {
      const o = this.pose(PLAT[id](), pres(a, 0.95, 0.9, 0.5))
      T.son('monte')
      const bouche = () => a.gueule().add(new Vector3(0, 0, 0.02))
      const rot: Record<CompanionId, () => void> = {
        owl: () => T.effets.jeter('plume', a.gueule(), { n: 9, v: [0, 0.5, 0.9] }),
        dragon: () => { T.son('feu'); T.effets.jeter('flamme', a.gueule(), { n: 24, v: [0, 0.15, 1.5], taille: 0.2, vie: 0.7 }); T.effets.jeter('suie', a.gueule(), { n: 8 }) },
        robot: () => { T.son('bip'); T.effets.jeter('bulle', a.gueule(), { n: 16, v: [0, 0.5, 0.6], large: 0.5 }) },
        dino: () => { T.secouer(0.09); T.effets.jeter('fumee', a.gueule(), { n: 12, v: [0, 0.1, 1.2] }) },
        fox: () => T.effets.jeter('fumee', a.gueule(), { n: 8, v: [0, 0.1, 0.9] }),
        robin: () => T.effets.jeter('note', a.gueule(), { n: 6, v: [0, 0.5, 0.5] }),
        rabbit: () => T.effets.jeter('fumee', a.gueule(), { n: 8, v: [0, 0.1, 0.9] }),
        unicorn: () => { T.effets.jeter('confetti', a.gueule(), { n: 40, v: [0, 0.8, 1.2] }); T.effets.jeter('brillant', a.gueule(), { n: 12 }) },
      }
      a.jouer(num(6.2, (p, t) => {
        // il le voit : la langue pend, il trépigne
        const envie = plateau(t, 0, 0.2, 0.95, 1.1)
        p.y = 0.05 * Math.abs(Math.sin(t * 14)) * envie
        p.bras({ avant: 0.9, pli: 1.2 }, envie)
        p.queue.y = 0.6 * Math.sin(t * 18) * envie
        // la bouche géante
        const ouvre = plateau(t, 0.95, 1.2, 1.62, 1.68)
        p.tete.x = -0.3 * ouvre
        p.bouche = 1 * ouvre + 0.4 * envie
        p.grosseTete = 0.2 * ouvre
        p.bras({ cote: 1.4 }, ouvre)
        p.q = 0.12 * ouvre - 0.2 * cloche(t, 1.64, 1.85)
        // il mâche, les joues énormes
        const m = plateau(t, 1.66, 1.8, 3.1, 3.25)
        const c = Math.sin(t * 15)
        p.grosseTete += (0.34 + 0.07 * c) * m
        p.tete.z = 0.13 * Math.sin(t * 7.5) * m
        p.bouche += 0.28 * Math.max(0, c) * m
        p.oreilles = 0.25 * c * m
        p.q += 0.05 * c * m
        // il avale : ça descend, le ventre se tend
        const g = cloche(t, 3.2, 3.6)
        p.q += 0.2 * g
        p.tete.x += -0.25 * g
        p.yeux = g + 0.75 * m
        const ventre = pas(t, 3.45, 3.7) * (1 - pas(t, 4.55, 4.75))
        p.large = 0.3 * ventre + 0.1 * ressort(t, 3.65, 20, 5)
        p.bras({ avant: 0.7, pli: 1.1 }, plateau(t, 3.6, 3.8, 4.3, 4.45))
        p.rz = 0.07 * Math.sin(t * 8) * ventre
        // … ça remonte …
        const r = cloche(t, 4.4, 5.05)
        p.bouche += r
        p.q += 0.14 * r
        p.tete.x += -0.12 * r
        p.x = 0.02 * Math.sin(t * 90) * r
        const oups = plateau(t, 5.1, 5.2, 5.75, 6)
        p.R.avant += 1.3 * oups
        p.R.pli += 1.9 * oups
        p.oreilles += 0.4 * r - 0.2 * oups
        p.humeur = t < 1.7 ? { surpris: 0.3, content: 0.7 } : oups > 0.1 ? { surpris: 0.9 } : { content: 1 }
        p.regard = t < 1.7 ? new Vector3(0.45 * (1 - pas(t, 0.9, 1.4)), 0.95, 0.9) : null
      }, [
        [1.66, () => { T.son('croc'); T.secouer(0.03) }],
        ...[1.9, 2.15, 2.4, 2.65, 2.9].map((x) => [x, () => { T.son('croc'); T.effets.jeter('miette', a.gueule(), { n: 5 }) }] as [number, () => void]),
        [3.25, () => T.son('glou')],
        [4.42, () => { T.son('rot'); rot[id]() }],
        [5.2, () => T.son('pop')],
      ]))
      // le plat flotte, le nargue, puis file dans la bouche
      await T.animer(0.95, (u, t) => {
        o.position.copy(pres(a, 0.95 - 0.5 * elastique(u, 0, 0.8), 0.95 + 0.04 * Math.sin(t * 8), 0.5))
        o.scale.setScalar(1.35 * elastique(u, 0, 0.6))
        o.rotation.y = t * 2.5
      })
      const de = o.position.clone()
      await T.animer(0.7, (u) => {
        const b = bouche()
        o.position.lerpVectors(de, b, pas(u, 0, 1))
        o.position.y += 0.55 * Math.sin(Math.PI * u)
        o.rotation.x = u * 9
        o.scale.setScalar(1.35 * (1 - 0.75 * pas(u, 0.75, 1)))
      })
      o.visible = false
      await T.attendre(4.6)
    })
  }

  // ─── La balle : tu la lances, chacun s'en débrouille ───────────────────────
  balle(id: CompanionId): Promise<boolean> {
    const { T } = this
    return this.solo(id, async (a) => {
      T.approcher(pres(a, 0, 0.8, 0), 2.9, 2.15, 0.07)
      const b = this.pose(O.balle(), pres(a, 0.6, 0.2, 3))
      await this.lances[id](a, b)
    })
  }
  /** La balle repart vers nous. */
  private async renvoie(a: Acteur, b: Object3D): Promise<void> {
    this.T.son('bonk')
    await this.T.lancer(b, pres(a, -0.3, 0.2, 3.4), 0.6, 0.4, 12)
    b.visible = false
  }
  private readonly lances: Record<CompanionId, (a: Acteur, b: Object3D) => Promise<void>> = {
    // Plume l'attrape… et part avec, en salto
    owl: async (a, b) => {
      const { T } = this
      const h = pres(a, 0, 0.45, 0.36)
      T.son('vent')
      a.jouer(num(0.7, (p, t) => { p.bras({ avant: 1.5, cote: 0.3 }, pas(t, 0, 0.3)); p.accroupi = 0.4 * pas(t, 0, 0.4); p.ailes = 0.4 * Math.sin(t * 30); p.humeur = { surpris: 0.8 } }))
      await T.lancer(b, h, 0.65, 0.5)
      T.son('bonk')
      a.jouer(num(2.6, (p, t) => {
        const u = pas(t, 0, 1.2)
        p.rx = -TOUR * 3 * u
        p.y = 0.62 * Math.sin(Math.PI * Math.min(1, t / 1.2))
        p.z = -0.5 * u * (1 - pas(t, 2.1, 2.6))
        p.bras({ avant: 1.4, pli: 0.7 }, 1 - pas(t, 1.9, 2.1))
        p.jambes.L = p.jambes.R = 0.9 * cloche(t, 0, 1.2) + 0.8 * plateau(t, 1.2, 1.25, 1.8, 2)
        p.q = -0.3 * cloche(t, 1.2, 1.42) + 0.1 * ressort(t, 1.4, 22, 6)
        p.tete.z = 0.3 * Math.sin(t * 8) * plateau(t, 1.3, 1.4, 1.9, 2.1)
        p.yeux = 0.4 * plateau(t, 1.3, 1.4, 1.9, 2.1)
        p.humeur = t < 1.9 ? { surpris: 1 } : { content: 1 }
      }, [[1.2, () => { T.son('splat'); T.secouer(0.06); T.effets.jeter('plume', a.os('chest'), { n: 14 }) }], [1.45, () => T.effets.jeter('spirale', pres(a, 0, 0.95, -0.4))]]))
      T.son('sifflet')
      await T.animer(2.0, () => { entreMains(a, b.position); b.rotation.x += 0.2 })
      await this.renvoie(a, b)
      await T.jouer(a, N.applaudit)
    },
    // le dragon : un coup de queue parfait… la balle revient par derrière
    dragon: async (a, b) => {
      const { T } = this
      T.son('vent')
      a.jouer(num(0.95, (p, t) => { p.accroupi = 0.4 * plateau(t, 0, 0.3, 0.5, 0.7); p.ry = TOUR * pas(t, 0.42, 0.9); p.queue.y = 0.9 * plateau(t, 0.4, 0.6, 0.8, 0.95); p.bras({ cote: 1.2 }, plateau(t, 0.3, 0.5, 0.8, 0.95)); p.joie(1) }))
      await T.lancer(b, pres(a, 0.3, 0.3, 0.3), 0.62, 0.45)
      T.son('bonk')
      T.effets.jeter('etoile', b.position.clone())
      const g = b.position.clone()
      a.jouer(num(1.25, (p, t) => { p.L.pli = p.R.pli = 1.6 * pas(t, 0, 0.2); p.bras({ cote: 0.7 }, pas(t, 0, 0.2)); p.buste.x = -0.15; p.tete.x = -0.12; p.queue.y = 0.4 * Math.sin(t * 8); p.joie(1) }))
      await T.animer(1.1, (u) => {
        // elle file, rebondit sur le mur et revient sur sa tête
        b.position.set(g.x + 1.15 * Math.sin(Math.PI * u), g.y + 0.75 * u + 0.5 * Math.sin(Math.PI * u), g.z - 0.3 * u)
        b.position.x += (a.racine.position.x - g.x) * u
        b.rotation.z += 0.3
        if (u > 0.46 && !b.userData.mur) { b.userData.mur = 1; T.son('boing') }
      })
      T.son('bonk')
      T.secouer(0.05)
      // elle reste piquée sur ses cornes
      a.jouer(num(2.4, (p, t) => {
        p.q = -0.34 * cloche(t, 0, 0.3) + 0.1 * ressort(t, 0.25, 24, 6)
        p.regard = new Vector3(0, 1.6, 0.7)
        p.tete.y = 0.5 * Math.sin(t * 22) * plateau(t, 1, 1.15, 1.7, 1.8)
        p.bras({ cote: 1.2 }, plateau(t, 0, 0.1, 0.4, 0.7))
        p.humeur = { surpris: 1 }
      }, [[0.05, () => T.effets.jeter('spirale', a.os('head').add(new Vector3(0, 0.5, 0)))], [1.05, () => T.son('scratch')]]))
      await T.animer(1.75, (u, t) => { b.position.copy(a.os('head')).add(new Vector3(0.05 * Math.sin(t * 22) * (u > 0.6 ? 1 : 0), 0.42, 0)) })
      T.son('pop')
      await T.lancer(b, pres(a, 0.4, 0.1, 3.4), 0.7, 0.4)
      b.visible = false
      await T.jouer(a, N.rit)
    },
    // le robot calcule tout… et se la prend en pleine antenne
    robot: async (a, b) => {
      const { T } = this
      a.jouer(num(1.9, (p, t) => { p.tete.y = 0.8 * Math.sin(t * 9) * plateau(t, 0, 0.2, 1.2, 1.4); p.oreilles = 0.5 * Math.sin(t * 20); p.R.avant = 1.4 * pas(t, 1.1, 1.4); p.R.cote = 0.9 * pas(t, 1.1, 1.4); p.L.avant = 1.4 * pas(t, 1.1, 1.4); p.humeur = { surpris: 0.3 } }, [[0.1, () => T.son('bip')], [0.6, () => T.son('bip')], [1.1, () => T.son('bip')]]))
      await T.attendre(1.2)
      T.son('vent')
      await T.lancer(b, pres(a, 0, 0.62, 0.32), 0.6, 0.3)
      T.son('bonk')
      T.secouer(0.07)
      T.effets.jeter('eclair', b.position.clone(), { n: 10 })
      a.jouer(num(3, (p, t) => {
        // la tête part en toupie
        const v = TOUR * 5 * (1 - (1 - Math.min(1, t / 1.9)) ** 2.4)
        p.tete.y = v % TOUR
        p.q = -0.12 * cloche(t, 0, 0.2)
        p.bras({ cote: 1.5 }, plateau(t, 0, 0.1, 1.7, 2))
        p.rz = 0.1 * Math.sin(t * 7) * plateau(t, 1.8, 1.9, 2.4, 2.8)
        p.humeur = t < 2.2 ? { surpris: 1 } : { content: 1 }
        p.yeux = t < 1.9 ? 0 : 0.5 * plateau(t, 1.9, 2, 2.4, 2.6)
      }, [[1.9, () => { T.son('gem'); T.effets.jeter('spirale', a.os('head').add(new Vector3(0, 0.45, 0))) }]]))
      T.son('sifflet')
      await T.animer(1.9, (u) => {
        // la balle tourne autour, comme une planète
        const g = TOUR * 4 * (1 - (1 - u) ** 2.2)
        b.position.copy(a.os('head')).add(new Vector3(Math.sin(g) * 0.55, 0.12 + 0.3 * u, Math.cos(g) * 0.5))
      })
      await T.lancer(b, pres(a, 0, 0.5, 0.4), 0.4, 0.2)
      T.son('bip')
      await this.renvoie(a, b)
      await T.jouer(a, N.saute)
    },
    // le tricératops charge… et la balle éclate sur sa corne
    dino: async (a, b) => {
      const { T } = this
      a.jouer(num(1.3, (p, t) => { p.buste.x = 0.35; p.tete.x = 0.3; p.jambes.R = 0.6 * Math.max(0, Math.sin(t * 13)) * (t < 0.8 ? 1 : 0); p.z = -0.35 * pas(t, 0, 0.5) + 0.5 * pas(t, 1.0, 1.2); p.bras({ avant: 0.6, pli: 1.3 }); p.humeur = { content: 0.4 } }, [[0.1, () => T.son('scratch')], [0.15, () => T.effets.jeter('fumee', pres(a, 0, 0.05, -0.2), { n: 6 })], [0.55, () => T.son('scratch')], [0.9, () => T.son('vent')]]))
      await T.attendre(0.72)
      await T.lancer(b, pres(a, 0, 0.62, 0.52), 0.5, 0.25)
      b.visible = false
      T.son('splat')
      T.son('boing')
      T.secouer(0.1)
      T.effets.jeter('fumee', b.position.clone(), { n: 14, large: 1 })
      T.effets.jeter('confetti', b.position.clone(), { n: 30, couleurs: ['#ef5350', '#fffaf0', '#ffd23f'] })
      // un petit bout de balle lui coiffe la corne
      const c = this.pose(new Modele().add(F.tour([[0.0, 0.08], [0.08, 0.06], [0.13, -0.02], [0.12, -0.03], [0.07, 0.04]], 20), '#ef5350', { m: 'brillant' }).fini(), pres(a, 0, 1, 0))
      a.jouer(num(3, (p, t) => {
        p.z = 0.15 * (1 - pas(t, 0, 0.4)) - 0.25 * cloche(t, 0, 0.7)
        p.jambes.L = p.jambes.R = 1.0 * plateau(t, 0.05, 0.25, 1.9, 2.2)
        p.y = -0.17 * plateau(t, 0.15, 0.35, 1.9, 2.2)
        p.q = -0.2 * cloche(t, 0.25, 0.5)
        p.regard = new Vector3(0, 1.7 * plateau(t, 0.5, 0.7, 1.4, 1.6), 0.9)
        p.tete.z = 0.3 * Math.sin(t * 5) * plateau(t, 0.5, 0.7, 1.4, 1.6)
        p.bouche = 0.7 * plateau(t, 1.5, 1.7, 2.6, 2.9) * Math.abs(Math.sin(t * 11))
        p.humeur = t < 1.5 ? { surpris: 1 } : { content: 1 }
      }, [[0.32, () => T.son('bonk')]]))
      await T.animer(2.9, (u, t) => { c.position.copy(a.os('head')).add(new Vector3(0.05, 0.5, 0.05)); c.rotation.z = 0.25 + 0.12 * Math.sin(t * 6); c.scale.setScalar(1.2 - 0.3 * u) })
    },
    // la renarde : un bond de panthère, et elle secoue la balle comme un doudou
    fox: async (a, b) => {
      const { T } = this
      a.jouer(num(1.15, (p, t) => {
        p.accroupi = 0.9 * plateau(t, 0, 0.25, 0.55, 0.65)
        p.rz = 0.09 * Math.sin(t * 24) * plateau(t, 0.2, 0.3, 0.5, 0.6)
        p.queue.y = 0.7 * Math.sin(t * 22)
        const v = cloche(t, 0.58, 1.12)
        p.y = 0.6 * v
        p.rx = 0.7 * v
        p.q = 0.22 * v
        p.bras({ avant: 2.0 }, v)
        p.jambes.L = p.jambes.R = -0.6 * v
        p.bouche = v
        p.joie(1)
      }))
      await T.attendre(0.3)
      T.son('vent')
      await T.lancer(b, () => a.gueule().add(new Vector3(0, 0, 0.08)), 0.58, 0.5)
      T.son('croc')
      a.jouer(num(2.7, (p, t) => {
        const s = plateau(t, 0.45, 0.6, 1.6, 1.75)
        p.tete.y = 0.75 * Math.sin(t * 26) * s
        p.rz = 0.12 * Math.sin(t * 26 + 1) * s
        p.accroupi = 0.4 * plateau(t, 0.3, 0.5, 1.7, 2)
        p.bouche = 0.55 * (1 - pas(t, 1.75, 1.85))
        p.grosseTete = 0.12 * (1 - pas(t, 1.75, 1.85))
        p.queue.y = 0.9 * Math.sin(t * 20)
        p.tete.x = -0.5 * cloche(t, 1.7, 2)
        p.jambes.L = 0.5 * cloche(t, 1.9, 2.4)
        p.joie(1)
      }, [[0.5, () => T.son('scratch')], [0.9, () => T.son('scratch')], [1.3, () => T.son('scratch')]]))
      await T.animer(1.76, () => { b.position.copy(a.gueule()).add(new Vector3(0, -0.02, 0.1)) })
      await this.renvoie(a, b)
      await T.attendre(0.4)
    },
    // le rouge-gorge n'est pas si lourd que ça…
    robin: async (a, b) => {
      const { T } = this
      a.jouer(num(0.8, (p, t) => { p.bras({ cote: 1.6 }); p.ailes = 0.6 * Math.sin(t * 40); p.y = 0.05 * Math.abs(Math.sin(t * 16)); p.joie(1) }))
      cry('robin')
      await T.attendre(0.2)
      await T.lancer(b, pres(a, 0, 0.42, 0.34), 0.58, 0.35)
      T.son('splat')
      T.secouer(0.07)
      T.effets.jeter('plume', b.position.clone(), { n: 22, large: 1 })
      // emporté, aplati contre le mur, il glisse, puis se regonfle
      const fond = Math.min(-0.2, -0.85 - a.racine.position.z)
      a.jouer(num(3.6, (p, t) => {
        const v = pas(t, 0, 0.28), r = pas(t, 2.0, 2.4)
        p.z = fond * v * (1 - r)
        p.y = 0.42 * v * (1 - pas(t, 0.75, 1.75)) + 0.2 * cloche(t, 2, 2.4)
        const plat = plateau(t, 0.24, 0.32, 1.75, 2.0)
        p.large = 0.42 * plat
        p.q = 0.12 * plat - 0.35 * cloche(t, 1.75, 2.05) + 0.12 * ressort(t, 2.4, 24, 5)
        p.bras({ cote: 1.7 }, plat)
        p.jambes.L = 0.6 * plat
        p.jambes.R = -0.4 * plat
        p.tete.z = 0.35 * plat + 0.5 * Math.sin(t * 40) * plateau(t, 2.45, 2.55, 2.9, 3)
        p.yeux = plat
        p.humeur = t < 2.9 ? { surpris: 1 } : { content: 1 }
      }, [[0.28, () => { T.son('bonk'); T.secouer(0.1) }], [0.8, () => T.son('sifflet')], [2.0, () => T.son('pop')], [2.45, () => T.son('scratch')], [2.5, () => T.effets.jeter('plume', a.os('head'), { n: 10 })]]))
      await T.lancer(b, pres(a, 0.7, 0.15, 0.3), 0.6, 0.4)
      await T.attendre(2.4)
      a.jouer(num(0.9, (p, t) => { p.jambes.R = 1.4 * cloche(t, 0.1, 0.5) - 0.7 * cloche(t, 0, 0.15); p.x = 0.45 * plateau(t, 0, 0.2, 0.5, 0.9); p.ailes = 0.4 * Math.sin(t * 30); p.bras({ cote: 1 }); p.joie(1) }))
      await T.attendre(0.28)
      await this.renvoie(a, b)
    },
    // le lapin jongle : une, deux… cinq balles, et tout retombe
    rabbit: async (a, b) => {
      const { T } = this
      T.son('vent')
      a.jouer(num(0.6, (p, t) => { p.bras({ avant: 1.3 }, pas(t, 0, 0.3)); p.joie(1) }))
      await T.lancer(b, pres(a, 0.2, 0.45, 0.36), 0.55, 0.4)
      const L = [b, ...[1, 2, 3, 4].map(() => this.pose(O.balle(), pres(a, 0, -5, 0)))]
      const pieds = a.racine.position.clone()
      const jongle = 3.4
      a.jouer(num(jongle, (p, t) => {
        const v = 9 + t * 2.4
        p.L.avant = 1.2 + 0.4 * Math.sin(t * v)
        p.R.avant = 1.2 - 0.4 * Math.sin(t * v)
        p.bras({ pli: 0.7, cote: 0.3 })
        p.y = 0.03 * Math.abs(Math.sin(t * v))
        p.x = 0.05 * Math.sin(t * 5) * pas(t, 1.5, 3)
        p.rz = 0.1 * Math.sin(t * 6) * pas(t, 1.5, 3)
        p.regard = new Vector3(0.4 * Math.sin(t * 5), 1.35, 0.8)
        p.oreilles = 0.35 * Math.sin(t * v)
        p.humeur = t < 2 ? { content: 1 } : { surpris: 1 }
      }, [0, 0.7, 1.3, 1.9, 2.5].map((x) => [x, () => T.son('pop')])))
      await T.animer(jongle, (_, t) => L.forEach((o, i) => {
        if (t < i * 0.62) return
        const g = t * (2.6 + t * 0.35) + (i / 5) * TOUR
        const s = Math.sin(g)
        o.position.set(pieds.x + 0.36 * Math.cos(g), pieds.y + 0.5 + Math.max(0, s) * 0.62, pieds.z + 0.36 - 0.06 * Math.cos(g))
        o.scale.setScalar(0.62)
      }))
      T.son('sifflet')
      a.jouer(num(2.6, (p, t) => {
        for (const x of [0.32, 0.55, 0.78, 1.0]) { p.q -= 0.22 * cloche(t, x, x + 0.18); p.oreilles -= 0.7 * cloche(t, x, x + 0.2) }
        p.regard = t < 1.1 ? new Vector3(0, 1.8, 0.6) : null
        p.bras({ cote: 1.3, pli: 0.6 }, 1 - pas(t, 1.2, 1.5))
        p.yeux = plateau(t, 0.28, 0.32, 1.1, 1.3)
        p.tete.z = 0.25 * Math.sin(t * 9) * plateau(t, 1.15, 1.3, 1.8, 2)
        p.humeur = t < 1.8 ? { surpris: 1 } : { content: 1 }
      }))
      const h = L.map((o) => o.position.clone())
      await T.animer(1.5, (_, t) => L.forEach((o, i) => {
        // elles lui tombent sur la tête, l'une après l'autre
        const t0 = i * 0.23
        const u = Math.max(0, Math.min(1, (t - t0) / 0.32))
        const tete = pieds.clone().add(new Vector3(0, 0.86, 0.05))
        if (u < 1) o.position.lerpVectors(h[i], tete.add(new Vector3(0, 0.7 * (1 - u), 0)), pas(u, 0, 0.5))
        else {
          if (!o.userData.choc) { o.userData.choc = 1; T.son('bonk'); T.effets.jeter('etoile', o.position.clone(), { n: 3 }) }
          const v = t - t0 - 0.32
          o.position.set(pieds.x + (i - 2) * 0.5 * v * 1.6, Math.max(pieds.y + 0.1, pieds.y + 0.86 + 1.1 * v - 3.6 * v * v), pieds.z + 0.1 + 0.5 * v)
        }
      }))
      await T.attendre(1.1)
    },
    // la licorne : de corne en corne, plus haut, encore plus haut… plop, enfilée
    unicorn: async (a, b) => {
      const { T } = this
      const corne = () => pres(a, 0, 1.02, 0.12)
      a.jouer(num(0.6, (p, t) => { p.accroupi = 0.4 * pas(t, 0.1, 0.5); p.regard = new Vector3(0, 1.2, 1); p.joie(1) }))
      T.son('vent')
      await T.lancer(b, corne(), 0.6, 0.35)
      for (const [h, d] of [[0.32, 0.55], [0.48, 0.65], [0.62, 0.78]]) {
        T.son('boing')
        T.effets.jeter('brillant', corne(), { n: 8 })
        a.jouer(num(d, (p, t) => { p.q = 0.16 * cloche(t, 0, 0.2) - 0.14 * cloche(t, d - 0.18, d); p.y = 0.08 * cloche(t, 0, 0.25); p.ry = TOUR * pas(t, 0.08, d - 0.15); p.bras({ cote: 1.6 }, cloche(t, 0, d)); p.regard = new Vector3(0, 1.8, 0.8); p.joie(1) }))
        await T.lancer(b, corne(), d, h, 14)
      }
      T.son('pop')
      T.secouer(0.04)
      a.jouer(num(2.8, (p, t) => {
        p.q = -0.2 * cloche(t, 0, 0.2)
        p.regard = new Vector3(0.1 * Math.sin(t * 6), 1.6, 0.7)
        p.tete.z = 0.4 * Math.sin(t * 20) * plateau(t, 0.8, 0.9, 1.3, 1.4)
        p.L.cote = p.R.cote = 2.2 * plateau(t, 1.4, 1.6, 1.9, 2.0)
        p.humeur = { surpris: t < 2 ? 1 : 0, content: t < 2 ? 0 : 1 }
        p.y = 0.1 * cloche(t, 1.85, 2.1)
      }, [[0.85, () => T.son('scratch')]]))
      await T.animer(1.95, (u, t) => { b.position.copy(a.os('head')).add(new Vector3(-0.38 * Math.sin(t * 20) * (u > 0.41 && u < 0.7 ? 0.4 : 0), 0.52, 0.12)); b.scale.set(1, 0.9, 1) })
      T.son('pop')
      T.effets.jeter('confetti', b.position.clone())
      await this.renvoie(a, b)
      await T.attendre(0.3)
    },
  }

  // ─── Ce que chacun fait le mieux ───────────────────────────────────────────
  special(id: CompanionId): Promise<boolean> {
    // on creuse dans le jardin, pas dans le tapis
    return this.solo(id, (a) => this.talents[id](a), id === 'dino' || id === 'fox' ? [-1.0, 0, 3.35] : undefined)
  }
  private readonly talents: Record<CompanionId, (a: Acteur) => Promise<void>> = {
    // Plume lit une histoire si passionnante qu'elle s'endort dessus
    owl: async (a) => {
      const { T } = this
      const l = this.pose(O.livre('#ef6b6b'), pres(a, 0, 0.5, 0.42))
      l.scale.setScalar(1.35)
      a.parle = true
      a.jouer(num(7.6, (p, t) => {
        const lit = 1 - pas(t, 2.4, 3.6)
        p.bras({ avant: 1.0, pli: 0.8 }, 1 - pas(t, 4.35, 4.5) + pas(t, 6.6, 6.8) * 0.5)
        p.regard = new Vector3(0.15 * Math.sin(t * 2.4) * lit, 0.42, 0.8)
        p.L.cote += 1.1 * cloche(t, 0.4, 1.1)
        // elle pique du nez, se reprend, repique…
        const nez = 0.55 * plateau(t, 2.4, 3.0, 3.05, 3.15) + 0.6 * plateau(t, 3.4, 4.0, 4.3, 4.35)
        p.tete.x = nez
        p.yeux = plateau(t, 2.3, 3.0, 3.05, 3.12) + plateau(t, 3.3, 3.9, 6.25, 6.3)
        // … et s'étale sur son livre
        const boum = plateau(t, 4.3, 4.48, 6.25, 6.45)
        p.rx = 1.35 * boum
        p.y = -0.2 * boum + 0.35 * cloche(t, 6.25, 6.6)
        p.z = 0.12 * boum
        p.q = (0.05 * Math.sin(t * 5) - 0.04) * boum
        p.humeur = t > 6.25 ? { surpris: 1 } : t > 2.6 ? { endormi: 0.8 } : { content: 0.7 }
        p.oreilles = -0.4 * pas(t, 2.6, 4) * (1 - pas(t, 6.25, 6.3))
      }, [
        [3.1, () => T.son('pop')],
        [4.44, () => { T.son('splat'); T.secouer(0.07); T.effets.jeter('fumee', pres(a, 0, 0.1, 0.4), { n: 8 }) }],
        [4.8, () => T.son('ronfle')], [5.0, () => T.effets.jeter('z', pres(a, 0.15, 0.5, 0.4), { n: 2 })], [5.6, () => T.effets.jeter('z', pres(a, 0.15, 0.5, 0.4), { n: 2 })], [5.7, () => T.son('ronfle')],
        [6.25, () => { T.son('boing'); T.effets.jeter('eclair', pres(a, 0, 0.9, 0.2)) }],
      ]))
      const h = l.position.clone()
      await T.animer(4.4, (_, t) => {
        if (t > 2.4) a.parle = false
        l.position.y = h.y + 0.015 * Math.sin(t * 3) - 0.42 * pas(t, 4.1, 4.38)
        l.rotation.x = -0.45 - 1.05 * pas(t, 4.1, 4.38)
      })
      await T.attendre(3.3)
    },
    // Pistache a le nez qui chatouille…
    dragon: async (a) => {
      const { T } = this
      a.jouer(num(7.2, (p, t) => {
        // aah… aaah… AAAH…
        for (const [t0, k] of [[0.2, 0.5], [0.95, 0.75], [1.75, 1]]) {
          const c = plateau(t, t0, t0 + 0.4, t0 + 0.5, t0 + 0.65)
          p.q += 0.14 * k * c
          p.large += 0.18 * k * c
          p.tete.x -= 0.5 * k * c
          p.bouche += k * c
          p.oreilles += 0.4 * k * c
          p.yeux += 0.8 * c
          p.bras({ cote: 1.2 * k }, c)
        }
        // TCHOUM : il recule sous le souffle
        const f = plateau(t, 2.4, 2.46, 3.4, 3.6)
        p.tete.x += 0.35 * f
        p.buste.x = 0.2 * f
        p.bouche += f
        p.z = -0.45 * pas(t, 2.42, 3.4) * (1 - pas(t, 6.4, 7))
        p.rx = 0.12 * f
        p.bras({ avant: -0.7, cote: 0.5 }, f)
        p.y = 0.012 * Math.abs(Math.sin(t * 60)) * f
        // noir comme un ramoneur, il cligne, il tousse, il s'ébroue
        const s = plateau(t, 5.3, 5.4, 6.1, 6.2)
        p.ry = 0.5 * Math.sin(t * 34) * s
        p.tete.z = 0.4 * Math.sin(t * 34 + 1) * s
        p.oreilles += 0.8 * Math.sin(t * 34) * s
        const q = cloche(t, 4.3, 4.6) + cloche(t, 4.75, 5.05)
        p.bouche += 0.8 * q
        p.buste.x += 0.3 * q
        p.humeur = t < 2.4 ? { surpris: 0.8 } : t < 6.2 ? { surpris: 1 } : { content: 1 }
      }, [
        [0.2, () => T.son('vent')], [0.95, () => T.son('vent')], [1.75, () => T.son('monte')],
        [2.42, () => { T.son('feu'); T.secouer(0.16) }],
        [4.3, () => { T.son('pop'); T.effets.jeter('suie', a.gueule(), { n: 4 }) }], [4.75, () => { T.son('pop'); T.effets.jeter('suie', a.gueule(), { n: 5 }) }],
        [5.35, () => { T.son('scratch'); T.effets.jeter('suie', a.os('chest'), { n: 22, large: 0.9 }) }],
      ]))
      await T.attendre(2.42)
      const g = { n: 0 }
      await T.animer(1.05, (u, t) => {
        if (t > g.n) { g.n += 0.04; T.effets.jeter('flamme', a.gueule(), { n: 6, v: [0, 0.12, 2.2], large: 0.45, taille: 0.16 + 0.16 * u, vie: 0.6 }) }
        T.decor.braise = 1 + 2 * u
      })
      T.effets.jeter('suie', a.gueule(), { n: 20, v: [0, 0.4, 0.5], large: 0.7 })
      teinter(a, '#2c2629', 0.86)
      T.decor.braise = 1
      await T.attendre(1.9)
      await T.animer(0.8, (u) => teinter(a, '#2c2629', 0.86 * (1 - u)))
      await T.attendre(0.9)
    },
    // Boulon se branche. Un peu trop.
    robot: async (a) => {
      const { T } = this
      const o = this.pose(O.prise(), pres(a, 1, 0.5, 0.2))
      const fil = this.pose(new Modele().add(F.tuyau([[0, 0, 0], [0.3, -0.22, 0.05], [0.7, -0.38, 0], [1.3, -0.3, -0.1]], 0.016, 30), '#3f3a4a').fini(), pres(a, 1, 0.4, 0.2))
      a.jouer(num(8, (p, t) => {
        const j = plateau(t, 1.0, 1.1, 3.2, 3.3)
        p.x = 0.02 * Math.sin(t * 80) * j
        p.q = 0.05 * Math.sin(t * 50) * j + 0.12 * j * pas(t, 1, 3)
        p.bras({ cote: 1.5 + 0.2 * Math.sin(t * 60) }, j)
        p.oreilles = Math.sin(t * 45) * j
        p.R.avant = 1.2 * plateau(t, 0.3, 0.5, 0.8, 1)
        p.large = 0.12 * pas(t, 1, 3.2) * j
        // turbo : il danse trois fois trop vite, la tête en toupie
        const d = plateau(t, 3.4, 3.6, 6.1, 6.4)
        danser(p, t * 2.7, d, 1)
        p.tete.y = t > 3.5 && t < 6.2 ? (t * 13) % TOUR : 0
        p.y += 0.08 * Math.abs(Math.sin(t * 18)) * d
        // plus de jus
        const m = plateau(t, 6.3, 6.6, 7.4, 7.7)
        p.tete.x += 0.5 * m
        p.q -= 0.16 * m
        p.bras({ avant: 0.3 }, m)
        p.yeux = 0.9 * m
        p.humeur = t < 3.3 ? { surpris: 1 } : { content: 1 }
      }, [
        [0.95, () => { T.son('bip'); T.secouer(0.05) }],
        ...[1.05, 1.4, 1.75, 2.1, 2.45, 2.8, 3.1].map((x) => [x, () => { T.son('scratch'); T.effets.jeter('eclair', a.os('chest'), { n: 5 + x * 2, large: 1.1 }) }] as [number, () => void]),
        [3.35, () => { T.son('fanfare'); T.effets.jeter('confetti', pres(a, 0, 0.9, 0)) }],
        ...[4, 4.6, 5.2, 5.8].map((x) => [x, () => { T.effets.jeter('note', a.os('head'), { n: 2 }); T.effets.jeter('fumee', a.os('head').add(new Vector3(0, 0.3, 0)), { n: 3 }) }] as [number, () => void]),
        [6.35, () => T.son('sifflet')], [7.45, () => { T.son('bip'); T.effets.jeter('brillant', a.os('head')) }],
      ]))
      const de = o.position.clone()
      await T.animer(0.95, (u) => { o.position.lerpVectors(de, a.os('chest').add(new Vector3(0.3, 0, 0.1)), pas(u, 0.3, 1)); o.rotation.z = 1.57; fil.position.copy(o.position).add(new Vector3(0.08, 0, 0)) })
      await T.animer(2.35, () => { o.position.copy(a.os('chest')).add(new Vector3(0.3, 0, 0.1)); fil.position.copy(o.position).add(new Vector3(0.08, 0, 0)) })
      const d2 = o.position.clone()
      await T.animer(0.5, (u) => { o.position.lerpVectors(d2, pres(a, 2.2, 1.2, 0.4), u); o.rotation.z += 0.3; fil.position.copy(o.position) })
      o.visible = fil.visible = false
      await T.attendre(4.2)
    },
    // Gribouille tire sur une carotte plus grosse que prévu
    dino: async (a) => {
      const { T } = this
      const c = this.pose(O.carotte(2.6), pres(a, 0, -0.42, 0.42))
      this.pose(new Modele().add(F.boule(0.3, 20), '#7a4e2e', { s: [1.25, 0.28, 0.9], haut: '#96633c' }).fini(), pres(a, 0, 0, 0.42))
      a.jouer(num(7, (p, t) => {
        // elle gratte la terre
        const g = plateau(t, 0, 0.2, 1.0, 1.2)
        p.L.avant = (1.0 + 0.6 * Math.sin(t * 24)) * g
        p.R.avant = (1.0 - 0.6 * Math.sin(t * 24)) * g
        p.buste.x = 0.35 * g
        // elle tire : une fois, deux fois, trois fois
        const tire = plateau(t, 1.25, 1.45, 4.0, 4.04)
        const e = cloche(t, 1.5, 2.1) + cloche(t, 2.2, 2.8) + 1.3 * pas(t, 2.9, 3.9) * (1 - pas(t, 4, 4.04))
        p.bras({ avant: 1.0, pli: 0.1 }, tire)
        p.rx = -0.3 * e
        p.z = -0.06 * e
        p.q = 0.13 * e
        p.accroupi = 0.35 * tire * (1 - Math.min(1, e))
        p.x = 0.012 * Math.sin(t * 70) * e
        p.grosseTete = 0.12 * e
        p.yeux = Math.min(1, e)
        // plop ! elle part en arrière
        const v = pas(t, 4.02, 4.55)
        const la = v * (1 - pas(t, 6.3, 6.7))
        p.rx += -1.25 * la
        p.z += -0.45 * la
        p.y = 0.55 * cloche(t, 4.02, 4.55) - 0.16 * la + 0.2 * cloche(t, 6.3, 6.7)
        p.bras({ cote: 1.6 }, la)
        p.jambes.L = (0.9 + 0.4 * Math.sin(t * 9)) * la
        p.jambes.R = (0.9 - 0.4 * Math.sin(t * 9)) * la
        p.q -= 0.22 * cloche(t, 4.55, 4.75) + 0.24 * cloche(t, 5.15, 5.35)
        p.humeur = t < 1.3 ? { content: 0.8 } : t < 5.6 ? { surpris: 1 } : { content: 1 }
        p.bouche = 0.8 * plateau(t, 5.6, 5.7, 6.3, 6.4) * Math.abs(Math.sin(t * 11))
      }, [
        ...[0.15, 0.4, 0.65, 0.9].map((x) => [x, () => { T.son('scratch'); T.effets.jeter('terre', pres(a, 0, 0.1, 0.45), { n: 7, v: [0, 1.6, 0.6] }) }] as [number, () => void]),
        [1.5, () => T.son('scratch')], [2.2, () => T.son('scratch')], [2.95, () => T.son('monte')],
        [4.02, () => { T.son('pop'); T.son('boing'); T.effets.jeter('terre', pres(a, 0, 0.1, 0.42), { n: 26, large: 1.3 }) }],
        [4.55, () => { T.son('bonk'); T.secouer(0.12) }], [5.18, () => { T.son('bonk'); T.effets.jeter('etoile', pres(a, 0, 0.6, -0.1)) }],
      ]))
      await T.animer(4.02, (_, t) => {
        const e = 0.07 * (cloche(t, 1.5, 2.1) + cloche(t, 2.2, 2.8)) + 0.2 * pas(t, 2.9, 4)
        c.position.copy(pres(a, 0.01 * Math.sin(t * 60) * (e > 0.02 ? 1 : 0), -0.42 + e, 0.42))
      })
      const h = c.position.clone()
      await T.animer(1.16, (u) => {
        // la carotte monte, tournoie, et retombe pile sur son ventre
        c.position.lerpVectors(h, pres(a, 0, 0.52, -0.32), pas(u, 0, 0.8))
        c.position.y += 1.05 * Math.sin(Math.PI * u)
        c.rotation.z = TOUR * 1.25 * u
      })
      const f = c.position.clone()
      await T.animer(1.2, (_, t) => { c.position.y = f.y + 0.05 * Math.abs(ressort(t, 0, 16, 4)) })
      // … puis se plante à côté, fière comme un arbre
      await T.lancer(c, pres(a, 0.8, 0.5, 0.05), 0.45, 0.6, 0)
      c.rotation.set(0, 0, 0.12)
      T.son('bonk')
      T.effets.jeter('terre', pres(a, 0.8, 0.1, 0.1))
      await T.jouer(a, N.danse)
    },
    // Roussette a flairé quelque chose
    fox: async (a) => {
      const { T } = this
      const t0 = this.pose(new Modele().add(F.boule(0.3, 20), '#7a4e2e', { s: [1.2, 0.35, 0.9], haut: '#96633c' }).fini(), pres(a, 0, 0, 0.35))
      const s = this.pose(O.coquillage(), pres(a, 0, -3, 0))
      s.scale.setScalar(1.25)
      a.jouer(num(8.2, (p, t) => {
        // snif, snif
        const n = plateau(t, 0, 0.2, 1.0, 1.2)
        p.buste.x = 0.4 * n
        p.tete.x = (0.25 + 0.1 * Math.sin(t * 20)) * n
        p.x = 0.15 * Math.sin(t * 5) * n
        // la tête dans le trou, le derrière en l'air, la queue qui tourne comme une hélice
        const d = plateau(t, 1.15, 1.45, 4.0, 4.3)
        p.rx = 1.9 * d
        p.y = 0.1 * d + 0.25 * cloche(t, 1.15, 1.45) + 0.4 * cloche(t, 4.0, 4.35)
        p.z = 0.1 * d
        p.jambes.L = 0.9 * Math.sin(t * 22) * d
        p.jambes.R = -0.9 * Math.sin(t * 22) * d
        p.rz = 0.13 * Math.sin(t * 9) * d
        p.queue.y = 1.0 * Math.sin(t * 24) * d + 0.4 * Math.sin(t * 12)
        p.bras({ avant: 1.6 }, d)
        // le coquillage pincé sur le nez : elle louche, elle secoue, elle éternue
        const k = plateau(t, 5.0, 5.1, 5.9, 6)
        p.regard = t > 4.3 && t < 6.9 ? new Vector3(0, 0.5, 0.5) : null
        p.tete.y = 0.9 * Math.sin(t * 28) * k
        const at = plateau(t, 6.1, 6.55, 6.6, 6.7)
        p.tete.x += -0.5 * at + 0.6 * cloche(t, 6.68, 7)
        p.q = 0.16 * at - 0.2 * cloche(t, 6.7, 6.95)
        p.bouche = at + cloche(t, 6.68, 6.95)
        p.yeux = at
        p.bras({ cote: 1.4 }, at)
        p.humeur = t < 4.3 ? { content: 0.8 } : t < 7 ? { surpris: 1 } : { content: 1 }
      }, [
        [0.2, () => T.son('scratch')], [0.6, () => T.son('scratch')],
        ...[1.5, 1.8, 2.1, 2.4, 2.7, 3.0, 3.3, 3.6].map((x) => [x, () => { T.son('scratch'); T.effets.jeter('terre', pres(a, 0, 0.15, 0.3), { n: 9, v: [0, 2.0, -0.2], large: 0.8 }) }] as [number, () => void]),
        [4.05, () => { T.son('pop'); T.effets.jeter('terre', pres(a, 0, 0.1, 0.35), { n: 14 }) }], [5.05, () => T.son('scratch')], [6.1, () => T.son('monte')],
        [6.68, () => { T.son('splat'); T.secouer(0.08); T.effets.jeter('goutte', a.gueule(), { n: 12, v: [0, 0.4, 1.6] }) }],
      ]))
      await T.attendre(4.2)
      await T.animer(2.48, (_, t) => { s.position.copy(a.gueule()).add(new Vector3(0, 0.05, 0.05)); s.rotation.z = 0.2 * Math.sin(t * 28) })
      await T.lancer(s, pres(a, 0.5, 0.95, 0.3), 0.6, 0.3, 14)
      s.rotation.set(0, 0, 0)
      t0.visible = false
      T.effets.jeter('brillant', s.position.clone(), { n: 14, large: 0.6 })
      T.son('gem')
      await T.lancer(s, () => a.os('handL').add(new Vector3(0, 0.1, 0.1)), 0.5, 0.2, 0)
      await T.attendre(0.4)
    },
    // Rubis, étoile de l'opéra
    robin: async (a) => {
      const { T } = this
      const m = this.pose(O.micro(), pres(a, 0, 0.42, 0.42))
      a.parle = false
      a.jouer(num(7.6, (p, t) => {
        // un, deux… hum hum
        const h = cloche(t, 0.3, 0.55) + cloche(t, 0.7, 0.95)
        p.bouche = 0.5 * h
        p.tete.x = 0.15 * h
        p.R.avant = 1.35 * plateau(t, 0, 0.3, 6.4, 6.7)
        p.R.pli = 1.2 * plateau(t, 0, 0.3, 6.4, 6.7)
        // la mélodie
        const c = plateau(t, 1.2, 1.3, 3.4, 3.5)
        p.bouche += (0.35 + 0.5 * Math.abs(Math.sin(t * 9))) * c
        p.L.cote = (1.2 + 0.7 * Math.sin(t * 3)) * c
        p.rz = 0.12 * Math.sin(t * 3) * c
        // LA note : il gonfle, gonfle, monte sur la pointe des pattes, tout tremble
        const g = pas(t, 3.6, 5.6) * (1 - pas(t, 5.75, 5.85))
        p.bouche += plateau(t, 3.6, 3.8, 5.7, 5.8)
        p.large = 0.42 * g
        p.q += 0.16 * g - 0.35 * cloche(t, 5.8, 6.1)
        p.tete.x -= 0.35 * g
        p.L.cote += 2.3 * g
        p.x = 0.018 * Math.sin(t * 75) * g
        p.yeux = plateau(t, 3.6, 3.8, 5.7, 5.8)
        p.oreilles = 0.6 * g
        p.ailes = 0.5 * Math.sin(t * 50) * g
        // pfffuit, il se dégonfle en zigzag, puis salue
        const z = plateau(t, 5.8, 5.9, 6.4, 6.5)
        p.rz += 0.35 * Math.sin(t * 26) * z
        p.y = 0.28 * cloche(t, 5.8, 6.5)
        p.ry = TOUR * pas(t, 5.8, 6.5)
        const s = plateau(t, 6.7, 6.9, 7.3, 7.5)
        p.buste.x = 0.6 * s
        p.tete.x += 0.4 * s
        p.L.cote += 1.4 * s
        p.joie(1)
      }, [
        [0.35, () => T.son('pop')], [0.75, () => T.son('pop')],
        ...[1.2, 1.75, 2.3, 2.85].map((x) => [x, () => { cry('robin'); T.effets.jeter('note', a.gueule(), { n: 3 }) }] as [number, () => void]),
        [3.65, () => T.son('monte')], ...[3.7, 4.1, 4.5, 4.9, 5.3].map((x) => [x, () => { T.effets.jeter('note', a.gueule(), { n: 4, large: 0.6, taille: 0.2 }); T.secouer(0.02 + (x - 3.6) * 0.03) }] as [number, () => void]), [4.35, () => T.son('monte')], [5.0, () => T.son('monte')],
        [5.8, () => { T.son('sifflet'); T.effets.jeter('plume', a.os('chest'), { n: 14 }) }],
        [6.8, () => { T.son('success'); T.effets.jeter('coeur', pres(a, 0, 0.9, 0.2), { n: 8, large: 0.6 }) }],
      ]))
      await T.animer(6.5, () => { m.position.copy(a.os('handR')).add(new Vector3(0.02, 0.1, 0.06)) })
      await T.lancer(m, pres(a, 0.6, 0.06, 0.4), 0.5, 0.2)
      T.son('bonk')
      await T.attendre(0.7)
    },
    // Caramel : boing, Boing, BOING… le plafond !
    rabbit: async (a) => {
      const { T } = this
      const dedans = Math.abs(a.racine.position.x) < 3.4 && a.racine.position.z < 1
      T.approcher(pres(a, 0, 0.98, 0), 2.9, 2.2, 0.06)
      const pt = a.racine.position.clone()
      const H = dedans ? 1.0 : 3.6
      const bas = dedans ? 0 : 0.9
      a.jouer(num(5.6 + bas, (p, t) => {
        saut(p, t, 0, 0.6, 0.25)
        if (t > 0.65) saut(p, t, 0.65, 1.4, 0.55)
        if (t > 1.45) {
          p.accroupi += plateau(t, 1.5, 1.8, 1.95, 2.02)
          p.q -= 0.25 * plateau(t, 1.5, 1.8, 1.95, 2.02)
          p.x = 0.02 * Math.sin(t * 70) * plateau(t, 1.6, 1.8, 1.95, 2.0)
        }
        const m = pas(t, 1.98, 2.25), tombe = Math.min(1, Math.max(0, (t - 3.1 - bas) / 0.32))
        p.y += H * m * (1 - tombe * tombe)
        p.q += 0.3 * cloche(t, 1.98, 2.25)
        // la tête collée au plafond, les pattes qui pédalent
        const c = dedans ? plateau(t, 2.22, 2.28, 3.1, 3.2) : 0
        p.q -= 0.12 * c
        p.oreilles -= 1.0 * c
        p.jambes.L += 0.8 * Math.sin(t * 24) * plateau(t, 2.1, 2.3, 3.1 + bas, 3.3 + bas)
        p.jambes.R -= 0.8 * Math.sin(t * 24) * plateau(t, 2.1, 2.3, 3.1 + bas, 3.3 + bas)
        p.bras({ cote: 1.5 + 0.4 * Math.sin(t * 20) }, plateau(t, 2, 2.2, 3.4 + bas, 3.6 + bas))
        // accordéon
        const z = 3.42 + bas
        p.q -= 0.55 * plateau(t, z - 0.02, z + 0.08, z + 0.3, z + 0.5)
        p.q += 0.22 * ressort(t, z + 0.45, 17, 2.6)
        p.tete.z = 0.35 * Math.sin(t * 8) * plateau(t, z + 0.5, z + 0.7, z + 1.5, z + 1.9)
        p.yeux = plateau(t, z, z + 0.05, z + 0.4, z + 0.5)
        p.humeur = t < 2 ? { content: 1 } : t < z + 1.5 ? { surpris: 1 } : { content: 1 }
      }, ([
        [0.17, () => T.son('boing')], [0.85, () => T.son('boing')], [1.98, () => { T.son('boing'); T.son('monte'); T.effets.jeter('fumee', pt.clone(), { n: 10 }) }],
        [2.25, () => { if (dedans) { T.son('bonk'); T.secouer(0.14); T.effets.jeter('fumee', pt.clone().add(new Vector3(0, 1.85, 0)), { n: 12, v: [0, -0.3, 0.1] }); T.effets.jeter('etoile', pt.clone().add(new Vector3(0, 1.75, 0.2))) } }],
        [2.9 + bas, () => T.son('sifflet')], [3.42 + bas, () => { T.son('splat'); T.secouer(0.1); T.effets.jeter('fumee', pt.clone(), { n: 14, large: 0.9 }) }], [3.9 + bas, () => { T.son('boing'); T.effets.jeter('spirale', pt.clone().add(new Vector3(0, 0.95, 0))) }],
      ] as [number, () => void][]).sort((x, y) => x[0] - y[0])))
      await T.attendre(5.7 + bas)
    },
    // Paillette et son arc-en-ciel qui déteint
    unicorn: async (a) => {
      const { T } = this
      const G = new Group()
      ARC.slice(0, 6).forEach((c, i) => { const m = new Modele().add(F.anneau(0.98 - i * 0.075, 0.042, Math.PI), c, { m: 'brillant' }).fini(false); G.add(m) })
      this.pose(G, pres(a, 0, 0.12, -0.4))
      G.scale.setScalar(0.001)
      a.jouer(num(7.4, (p, t) => {
        // la corne se charge
        const c = plateau(t, 0, 0.4, 1.2, 1.35)
        p.accroupi = 0.5 * c
        p.x = 0.012 * Math.sin(t * 60) * c
        p.bras({ avant: 0.8, pli: 1.4 }, c)
        const h = cloche(t, 1.3, 1.95)
        p.y = 0.4 * h
        p.ry = TOUR * pas(t, 1.3, 1.9)
        p.bras({ cote: 2.2 }, plateau(t, 1.3, 1.5, 2.3, 2.6))
        p.q = 0.12 * h - 0.2 * cloche(t, 1.95, 2.15)
        // toute fière… puis elle se voit
        const f = plateau(t, 2.4, 2.7, 3.2, 3.4)
        p.rz = 0.12 * Math.sin(t * 5) * f
        const v = plateau(t, 3.5, 3.7, 5.2, 5.4)
        p.regard = v > 0.1 ? new Vector3(0.5 * Math.sin(t * 5), 0.1, 0.7) : null
        p.L.avant += (1.1 + 0.3 * Math.sin(t * 5)) * v
        p.R.avant += (1.1 - 0.3 * Math.sin(t * 5)) * v
        p.bras({ pli: 0.5 }, v)
        const s = plateau(t, 5.4, 5.5, 6.2, 6.35)
        p.ry += 0.5 * Math.sin(t * 34) * s
        p.oreilles = 0.7 * Math.sin(t * 34) * s
        p.queue.y = 0.8 * Math.sin(t * 34) * s
        p.y += 0.2 * cloche(t, 6.5, 7)
        p.humeur = t < 3.4 || t > 6.2 ? { content: 1 } : { surpris: 1 }
      }, [
        [0.1, () => T.son('monte')], [0.3, () => T.effets.jeter('brillant', pres(a, 0, 1, 0.1), { n: 12 })], [0.8, () => T.effets.jeter('brillant', pres(a, 0, 1, 0.1), { n: 16 })],
        [1.35, () => { T.son('chest'); T.effets.jeter('confetti', pres(a, 0, 1, 0), { n: 45 }) }],
        [3.4, () => T.son('plouf')], [5.45, () => { T.son('scratch'); T.effets.jeter('confetti', a.os('chest'), { n: 60, large: 1.6 }) }], [6.5, () => T.son('success')],
      ]))
      await T.attendre(1.35)
      await T.animer(1.2, (u) => G.scale.setScalar(Math.max(0.001, elastique(u, 0, 1))))
      await T.attendre(0.6)
      T.animer(0.5, (u) => { G.position.y = a.racine.position.y + 0.12 - 1.5 * u * u; G.scale.setScalar(1 - 0.6 * u) }).then(() => { G.visible = false })
      const c = new Color()
      await T.animer(2.3, (u, t) => teinter(a, '#' + c.setHSL((t * 0.55) % 1, 0.9, 0.62).getHexString(), 0.75 * plateau(u, 0, 0.12, 0.9, 1)))
      teinter(a, '#ffffff', 0)
      await T.attendre(1.9)
    },
  }

  // ─── Selon l'endroit ───────────────────────────────────────────────────────
  ici(id: CompanionId): Promise<boolean> {
    const H = this.hab(id)
    const nom = H.nom!
    return this.scene([id], async () => {
      await this.places[nom](H.a, H)
    })
  }
  /** Son activité continue, avec quelque chose en plus. */
  private sur(nom: NomLieu, duree: number, plus: Pos, moments?: Numero['moments']): Numero {
    return num(duree, (p, t, a) => { LIEUX[nom].fond.pose(p, a.t, a); plus(p, t, a) }, moments)
  }
  private readonly places: Record<NomLieu, (a: Acteur, H: Habitant) => Promise<void>> = {
    // une bulle au bout du nez qui gonfle à chaque ronflement
    sleep: async (a) => {
      const { T } = this
      T.approcher([LIT.x + 0.05, ETAGE + 0.75, LIT.z], 2.2, 1.6, 0.16)
      const b = this.pose(bulle(1), a.gueule())
      b.scale.setScalar(0.001)
      a.jouer(this.sur('sleep', 7, (p, t) => {
        const g = t < 4.3 ? Math.max(0, Math.sin(t * 3.65 - 1.57)) : 0
        p.q += 0.1 * g
        p.large += 0.12 * g
        const h = plateau(t, 4.3, 4.36, 4.9, 5.4)
        p.y = 0.42 * cloche(t, 4.3, 4.85)
        p.q += 0.2 * cloche(t, 4.3, 4.6) - 0.25 * cloche(t, 4.85, 5.05)
        p.yeux = 1 - h
        p.oreilles = 0.6 * h
        p.humeur = h > 0.1 ? { surpris: 1 } : { endormi: 0.7, content: 0.3 }
      }, [[0.4, () => T.son('ronfle')], [1.8, () => T.son('ronfle')], [3.2, () => T.son('ronfle')], [4.3, () => { T.son('pop'); T.effets.jeter('goutte', b.position.clone(), { n: 14 }) }], [4.85, () => { T.son('pouf'); T.effets.jeter('plume', new Vector3(LIT.x - 0.4, ETAGE + 0.7, LIT.z), { n: 12 }) }], [6, () => T.effets.jeter('coeur', a.os('head').add(new Vector3(0, 0.2, 0.2)), { n: 4 })]]))
      await T.animer(4.3, (u, t) => {
        const g = 0.5 + 0.5 * Math.sin(t * 3.65 - 1.57)
        const r = (0.05 + 0.3 * u) * (0.35 + 0.65 * g)
        b.scale.setScalar(r)
        b.position.copy(a.gueule()).add(new Vector3(0, r * 0.8, r * 0.5))
      })
      b.visible = false
      await T.attendre(2.7)
    },
    // le livre lui claque au nez
    read: async (a) => {
      const { T } = this
      T.approcherActeur(a, 2.1, 1.6)
      const l = a.racine.userData.livre as Group
      const p0 = l.position.clone(), r0 = l.rotation.clone()
      a.jouer(this.sur('read', 5.6, (p, t) => {
        p.buste.x += 0.25 * plateau(t, 0.4, 0.9, 1.2, 1.25)
        const c = plateau(t, 1.25, 1.3, 3.6, 3.7)
        const s = plateau(t, 1.7, 1.8, 2.3, 2.4) + plateau(t, 2.7, 2.8, 3.4, 3.5)
        p.regard = new Vector3(0, 0.62, 0.9)
        p.tete.y = 0.7 * Math.sin(t * 24) * s
        p.tete.x = -0.15 * c
        p.bras({ cote: 1.0, avant: -0.1 }, c)
        p.oreilles = 0.5 * Math.sin(t * 24) * s
        p.y = 0.06 * cloche(t, 1.25, 1.5) + 0.1 * cloche(t, 3.5, 3.8)
        p.humeur = t < 1.25 || t > 4.2 ? { content: 0.9 } : { surpris: 1 }
        p.bouche = 0.7 * Math.abs(Math.sin(t * 11)) * plateau(t, 4.4, 4.5, 5.2, 5.4)
      }, [[1.25, () => { T.son('bonk'); T.secouer(0.05); T.effets.jeter('etoile', a.gueule()) }], [1.75, () => T.son('scratch')], [2.75, () => T.son('scratch')], [3.5, () => T.son('pop')]]))
      await T.animer(1.25, (u) => { l.position.z = p0.z - 0.03 * pas(u, 0.4, 1) })
      await T.animer(2.25, () => { l.position.copy(a.racine.worldToLocal(a.gueule())).add(new Vector3(0, 0, 0.06)); l.rotation.set(0, Math.sin(a.t * 24) * 0.25, 0); l.scale.set(0.45, 1, 1) })
      await T.animer(0.75, (u) => { l.position.lerpVectors(l.position.clone(), p0, u); l.position.y += 0.05 * Math.sin(Math.PI * u); l.rotation.set(r0.x + (1 - u) * 6, 0, 0); l.scale.set(0.45 + 0.55 * u, 1, 1) })
      l.position.copy(p0)
      l.rotation.copy(r0)
      await T.attendre(1.3)
    },
    // encore un cube, encore un… et la tour lui tombe dessus
    blocks: async (a, H) => {
      const { T } = this
      const base = H.objets.slice(0, 4)
      const x = 1.66, z = 0.42
      T.approcher([1.4, ETAGE + 0.88, 0.3], 2.7, 2.0, 0.07)
      const plus: Object3D[] = []
      for (let i = 4; i < 8; i++) {
        a.jouer(num(0.55, (p, t) => { saut(p, t, 0, 0.45, 0.1 + (i - 4) * 0.12); p.bras({ avant: 1.9 }, plateau(t, 0.05, 0.2, 0.35, 0.55)); p.regard = new Vector3(0, 1.2, 1); p.joie(1) }))
        const c = this.pose(O.cube(i), a.os('handR'))
        plus.push(c)
        await T.lancer(c, new Vector3(x, ETAGE + 0.1 + i * 0.2, z), 0.4, 0.2, 5)
        c.rotation.set(0, i, 0)
        T.son('bonk')
      }
      const tour = [...base, ...plus]
      a.jouer(num(1.5, (p, t) => { p.regard = new Vector3(0.3 * Math.sin(t * 5), 1.5, 0.8); p.bras({ cote: 1.6 + 0.3 * Math.sin(t * 20) }, pas(t, 0.3, 0.6)); p.x = 0.08 * Math.sin(t * 5); p.humeur = { surpris: 1 } }))
      T.son('monte')
      await T.animer(1.45, (u, t) => tour.forEach((o, i) => { o.userData.vole = 1; const k = 0.009 * i * i * (0.2 + u); o.position.x = x + k * Math.sin(t * 5) * 1.4 - k * u * u; o.rotation.z = -0.05 * i * u * Math.sin(t * 5) }))
      // patatras
      const de = tour.map((o) => o.position.clone())
      const r = hasard(5)
      const but = tour.map((_, i) => (i === 7 ? a.racine.position.clone().add(new Vector3(0, 0.95, 0)) : new Vector3(a.racine.position.x + (r() - 0.35) * 1.5, ETAGE + 0.1, 0.3 + r() * 0.6)))
      a.jouer(num(4.2, (p, t) => {
        for (const k of [0.3, 0.42, 0.55]) p.q -= 0.2 * cloche(t, k, k + 0.18)
        const as = plateau(t, 0.45, 0.6, 3.6, 3.9)
        p.jambes.L = p.jambes.R = 1.1 * as
        p.y = -0.17 * as
        p.bras({ cote: 1.2 }, 1 - pas(t, 0.8, 1.1))
        p.yeux = plateau(t, 0.25, 0.3, 0.9, 1.1)
        p.regard = t < 1.9 ? new Vector3(0, 1.4 * pas(t, 1.1, 1.3), 0.8) : null
        p.bouche = 0.9 * Math.abs(Math.sin(t * 11)) * plateau(t, 2.0, 2.2, 3.4, 3.6)
        p.buste.x = 0.12 * Math.abs(Math.sin(t * 11)) * plateau(t, 2.0, 2.2, 3.4, 3.6)
        p.humeur = t < 1.9 ? { surpris: 1 } : { content: 1 }
      }, [[0.3, () => { T.son('bonk'); T.secouer(0.12); T.effets.jeter('fumee', a.racine.position.clone().add(new Vector3(0.2, 0.2, 0.2)), { n: 18, large: 0.9, taille: 0.3 }) }], [0.42, () => T.son('bonk')], [0.55, () => T.son('splat')], [0.8, () => T.effets.jeter('etoile', a.os('head').add(new Vector3(0, 0.4, 0)), { n: 6 })]]))
      await T.animer(0.75, (u) => tour.forEach((o, i) => { const k = Math.min(1, u * (1.15 + (7 - i) * 0.08)); o.position.lerpVectors(de[i], but[i], k); o.position.y = de[i].y + (but[i].y - de[i].y) * k * k; o.rotation.set(u * 4 * (i % 3), i, u * 5) }))
      const t7 = tour[7]
      await T.animer(3.2, () => { t7.position.copy(a.os('head')).add(new Vector3(0, 0.5, 0)); t7.rotation.set(0, 0.6, 0.12) })
    },
    // un oiseau se pose sur sa tête : surtout, ne plus bouger
    window: async (a) => {
      const { T } = this
      T.approcher([2.15, ETAGE + 0.8, -0.3], 2.5, 1.9, 0.07)
      const o = this.pose(oiseau(), new Vector3(3.0, ETAGE + 1.9, 0.9))
      a.racine.userData.ry = a.racine.rotation.y
      const nu = num(7.2, (p, t) => {
        const c = plateau(t, 0, 0.2, 1.1, 1.3)
        p.R.cote = (2 + 0.35 * Math.sin(t * 14)) * c
        const f = plateau(t, 1.75, 1.8, 5.2, 5.3)
        p.q = -0.12 * cloche(t, 1.7, 1.95)
        p.bras({ cote: 0.35 }, f)
        p.regard = t > 1.6 && t < 5.4 ? new Vector3(0.12 * Math.sin(t * 2), 1.5, 0.7) : null
        p.x = 0.006 * Math.sin(t * 50) * f
        // atchoum !
        const s = plateau(t, 4.2, 5.0, 5.1, 5.2)
        p.tete.x = -0.4 * s + 0.5 * cloche(t, 5.18, 5.5)
        p.bouche = s
        p.q += 0.14 * s - 0.2 * cloche(t, 5.18, 5.45)
        p.yeux = s
        p.humeur = t < 1.7 || t > 5.8 ? { content: 1 } : { surpris: 1 }
        p.R.cote += (2 + 0.35 * Math.sin(t * 14)) * plateau(t, 5.9, 6.1, 6.9, 7.2)
      }, [[1.75, () => { T.son('pop'); cry('robin') }], [2.8, () => { cry('robin'); T.effets.jeter('note', o.position.clone()) }], [3.6, () => { cry('robin'); T.effets.jeter('note', o.position.clone()) }], [4.2, () => T.son('monte')], [5.18, () => { T.son('splat'); T.secouer(0.07); T.effets.jeter('plume', o.position.clone(), { n: 14 }) }]])
      a.jouer(nu)
      const r0 = a.racine.rotation.y
      const vol = o.position.clone()
      const surTete = () => a.os('head').add(new Vector3(0, 0.45, 0))
      await T.animer(1.75, (u, t) => { a.racine.rotation.y = r0 - (r0 - 0.15) * pas(u, 0, 0.3); o.position.lerpVectors(vol, surTete(), pas(u, 0.3, 1)); o.position.y += 0.08 * Math.sin(t * 16); o.rotation.y = -0.6; o.rotation.z = 0.3 * Math.sin(t * 30) })
      await T.animer(3.43, (_, t) => { o.position.copy(surTete()); o.position.y += 0.03 * Math.abs(Math.sin(t * 6)); o.rotation.set(0, 0.5 * Math.sin(t * 2), 0) })
      const d = o.position.clone()
      await T.animer(1, (u, t) => { o.position.set(d.x + 1.1 * u, d.y + 0.5 * u + 0.1 * Math.sin(t * 20), d.z + 1.8 * u); o.rotation.z = u * 14 })
      o.visible = false
      await T.attendre(1.1)
    },
    // une moustache de chocolat, et un hoquet de chamallow
    sofa: async (a) => {
      const { T } = this
      T.approcherActeur(a, 2.0, 1.55)
      const m = this.pose(moustache(), a.gueule())
      m.visible = false
      a.jouer(this.sur('sofa', 7.4, (p, t) => {
        const b = plateau(t, 0.2, 0.5, 2.4, 2.6)
        p.L.avant += 0.9 * b
        p.L.pli += 1.0 * b
        p.R.avant = 0.75 + 0.7 * b
        p.R.pli = 0.75 + 0.9 * b
        p.R.cote = -0.12 * b
        p.tete.x = -0.45 * b
        p.yeux = b
        p.bouche = 0.25 * b
        p.large = 0.14 * pas(t, 0.6, 2.4) * (1 - pas(t, 5, 6))
        // hic !
        for (const x of [3.9, 4.7, 5.5]) { p.y += 0.12 * cloche(t, x, x + 0.25); p.q += 0.16 * cloche(t, x, x + 0.18) - 0.12 * cloche(t, x + 0.2, x + 0.38); p.oreilles += 0.6 * cloche(t, x, x + 0.3); p.bouche += cloche(t, x, x + 0.25) }
        p.tete.z = 0.15 * plateau(t, 2.7, 2.9, 3.6, 3.8)
        p.humeur = t > 3.85 && t < 6.2 ? { surpris: 1 } : { content: 1 }
        p.regard = null
      }, [[0.6, () => T.son('glou')], [1.1, () => T.son('glou')], [1.6, () => T.son('glou')], [2.1, () => T.son('glou')], [2.5, () => { m.visible = true; T.son('pop') }], ...[3.9, 4.7, 5.5].map((x) => [x, () => { T.son('boing'); T.effets.jeter('bulle', a.gueule(), { n: 4 }) }] as [number, () => void])]))
      await T.animer(6.3, () => m.position.copy(a.gueule()).add(new Vector3(0, -0.02, 0.06)))
      // slurp
      T.son('croc')
      await T.animer(0.3, (u) => { m.position.copy(a.gueule()).add(new Vector3(0, -0.02, 0.06)); m.scale.setScalar(1 - u) })
      m.visible = false
      await T.attendre(0.8)
    },
    // une bûche de trop
    fire: async (a) => {
      const { T } = this
      T.approcher([FEU.x - 0.35, 0.75, 0], 2.5, 1.85, 0.08)
      const b = this.pose(O.buche(), a.os('handL'))
      a.jouer(num(6.8, (p, t) => {
        p.R.avant = 1.1
        p.R.pli = 0.3
        p.L.avant = 1.6 * cloche(t, 0.1, 0.9)
        p.accroupi = 0.4 * (1 - pas(t, 1.2, 1.3))
        // vouf : soufflé en arrière
        const v = plateau(t, 1.3, 1.45, 5.2, 5.6)
        p.z = -0.3 * v
        p.y = 0.25 * cloche(t, 1.3, 1.65)
        p.bras({ cote: 1.4 }, plateau(t, 1.3, 1.4, 2.0, 2.4))
        p.q = -0.2 * cloche(t, 1.65, 1.85)
        p.tete.y = -1.0 * plateau(t, 2.2, 2.5, 5, 5.4)
        p.regard = new Vector3(0, 0.6, 1)
        const c = cloche(t, 3.0, 3.3) + cloche(t, 3.5, 3.8)
        p.bouche = 0.9 * c
        p.buste.x = 0.25 * c
        const s = plateau(t, 4.1, 4.2, 4.8, 4.9)
        p.ry = 0.5 * Math.sin(t * 34) * s
        p.oreilles = 0.7 * Math.sin(t * 34) * s
        p.humeur = t < 1.3 || t > 5 ? { content: 1 } : { surpris: 1 }
      }, [[1.25, () => { T.son('feu'); T.secouer(0.12); T.effets.jeter('flamme', new Vector3(FEU.x, 0.45, FEU.z + 0.35), { n: 40, v: [-0.6, 0.7, 0.9], large: 1, taille: 0.32, vie: 0.8 }); T.effets.jeter('suie', new Vector3(FEU.x, 0.5, FEU.z + 0.4), { n: 20, v: [-0.4, 0.5, 0.7] }) }], [3, () => { T.son('pop'); T.effets.jeter('suie', a.gueule(), { n: 4 }) }], [3.5, () => { T.son('pop'); T.effets.jeter('suie', a.gueule(), { n: 4 }) }], [4.15, () => { T.son('scratch'); T.effets.jeter('suie', a.os('chest'), { n: 24, large: 0.9 }) }]]))
      T.animer(3, (u) => { T.decor.braise = 1 + 2.4 * plateau(u, 0.4, 0.45, 0.6, 1) })
      await T.lancer(b, new Vector3(FEU.x, 0.16, FEU.z + 0.1), 0.9, 0.35, 5)
      await T.attendre(0.45)
      b.visible = false
      teinter(a, '#2c2629', 0.85)
      await T.attendre(2.8)
      await T.animer(0.7, (u) => teinter(a, '#2c2629', 0.85 * (1 - u)))
      await T.attendre(1.5)
      T.decor.braise = 1
    },
    // le biscuit : d'abord sur la tête, puis dans la bouche, tout entier
    snack: async (a) => {
      const { T } = this
      T.approcherActeur(a, 2.1, 1.65)
      const o = this.pose(O.biscuit(), pres(a, 0.8, 1.2, 0.8))
      o.scale.setScalar(1.9)
      T.son('vent')
      a.jouer(this.sur('snack', 6.8, (p, t) => {
        p.L.avant = p.R.avant = 0.8
        p.L.pli = p.R.pli = 0.7
        const o1 = plateau(t, 0.1, 0.4, 0.68, 0.72)
        const m = plateau(t, 2.7, 2.85, 5.3, 5.6)
        const c = Math.sin(t * 14)
        p.bouche = o1 + plateau(t, 2.2, 2.4, 2.66, 2.7) + 0.25 * Math.max(0, c) * m
        p.tete.x = -0.35 * o1 - 0.3 * plateau(t, 2.2, 2.4, 2.66, 2.7)
        p.q = -0.16 * cloche(t, 0.7, 0.9)
        p.regard = t < 2.6 ? new Vector3(0, 1.4, 0.7) : null
        p.tete.z = 0.35 * cloche(t, 1.6, 2.1) + 0.1 * Math.sin(t * 7) * m
        p.grosseTete = (0.42 + 0.07 * c) * m
        p.oreilles = 0.3 * c * m
        p.yeux = 0.85 * m
        p.humeur = t > 0.7 && t < 2 ? { surpris: 1 } : { content: 1 }
        p.large = 0.16 * plateau(t, 5.4, 5.7, 6.4, 6.8)
      }, [[2.68, () => { T.son('croc'); T.secouer(0.04) }], ...[3.0, 3.35, 3.7, 4.05, 4.4, 4.75, 5.1].map((x) => [x, () => { T.son('croc'); T.effets.jeter('miette', a.gueule(), { n: 7 }) }] as [number, () => void]), [5.5, () => T.son('glou')]]))
      await T.lancer(o, () => a.os('head').add(new Vector3(0, 0.4, 0.05)), 0.7, 0.35)
      T.son('bonk')
      await T.animer(1.2, (_, t) => { o.position.copy(a.os('head')).add(new Vector3(0, 0.4, 0.05)); o.rotation.set(-1.2, 0, 0.1 * Math.sin(t * 8)) })
      await T.lancer(o, () => a.gueule(), 0.78, 0.4, 10)
      o.visible = false
      await T.attendre(4)
    },
    // la soupe : juste une pincée de piment
    cook: async (a) => {
      const { T } = this
      T.approcherActeur(a, 2.5, 1.9)
      const r0 = a.racine.rotation.y
      const o = a.racine.position.clone()
      a.jouer(num(7.6, (p, t) => {
        const g = plateau(t, 0.1, 0.4, 0.8, 1.0)
        p.R.avant = 1.3 * g
        p.R.pli = 1.5 * g
        p.bouche = 0.4 * g
        p.yeux = 0.8 * plateau(t, 0.6, 0.8, 1.3, 1.45)
        // ça monte…
        const m = pas(t, 1.6, 2.8) * (1 - pas(t, 5.9, 6.4))
        p.x = 0.015 * Math.sin(t * 60) * m
        p.q = 0.12 * m
        p.grosseTete = 0.14 * m
        // … et ça sort ! il court sur place
        const f = plateau(t, 2.9, 3, 5.0, 5.2)
        p.bouche += f
        p.tete.x = -0.25 * f
        p.jambes.L = 0.9 * Math.sin(t * 26) * f
        p.jambes.R = -0.9 * Math.sin(t * 26) * f
        p.y = 0.07 * Math.abs(Math.sin(t * 26)) * f
        p.bras({ cote: 1.9 + 0.5 * Math.sin(t * 30) }, f)
        const b = plateau(t, 5.2, 5.4, 6.1, 6.3)
        p.tete.x -= 0.4 * b
        p.bouche += 0.8 * b
        p.humeur = t < 1.5 || t > 6.4 ? { content: 1 } : { surpris: 1 }
        p.q -= 0.12 * plateau(t, 6.4, 6.6, 7, 7.3)
      }, [[0.7, () => T.son('glou')], [1.7, () => T.son('monte')], ...[1.9, 2.3, 2.7].map((x) => [x, () => T.effets.jeter('fumee', a.os('head').add(new Vector3(0, 0.3, 0)), { n: 5 })] as [number, () => void]), [2.95, () => { T.son('feu'); T.secouer(0.12) }], [4, () => T.son('feu')], [5.3, () => T.son('glou')], [5.6, () => T.son('glou')], [5.9, () => T.son('glou')], [6.4, () => { T.son('pouf'); T.effets.jeter('fumee', a.gueule(), { n: 12, v: [0, 0.2, 0.7] }) }]]))
      let k = 0
      await T.animer(6.4, (_, t) => {
        a.racine.rotation.y = r0 * (1 - pas(t, 1.0, 1.5))
        a.racine.position.z = o.z + 0.55 * pas(t, 1.0, 1.5)
        teinter(a, '#ff3a26', 0.72 * pas(t, 1.6, 2.8) * (1 - pas(t, 5.3, 6.2)))
        if (t > 2.95 && t < 5 && t > k) { k = t + 0.045; T.effets.jeter('flamme', a.gueule(), { n: 4, v: [0, 0.35, 1.7], large: 0.35, taille: 0.2, vie: 0.5 }) }
        if (t > 5.25 && t < 6 && t > k) { k = t + 0.06; T.effets.jeter('goutte', a.gueule().add(new Vector3(0.05, 0.4, 0.15)), { n: 3, v: [0, -0.6, -0.1], large: 0.12, vie: 0.35 }) }
      })
      await T.attendre(1.1)
    },
    // si haut qu'il disparaît dans les feuilles
    swing: async (a) => {
      const { T } = this
      T.voir('arbre')
      const o = a.racine.userData as Record<string, number>
      a.jouer(this.sur('swing', 8.5, (p, t) => {
        const h = plateau(t, 1.5, 3, 5, 6.5)
        p.bouche = 0.8 * h
        p.oreilles *= 1 + 2 * h
        p.humeur = t < 2.4 || t > 6 ? { content: 1 } : { surpris: 1 }
        p.regard = t > 6.2 ? new Vector3(0, 1.5, 0.7) : null
      }))
      const f = this.pose(new Modele().add(F.boule(0.17, 18), '#a8703f', { s: [1, 0.5, 1], m: 'laine' }).add(F.boule(0.13, 16), '#8a5a35', { p: [0, 0.05, 0], s: [1, 0.35, 1], m: 'laine' }).add(F.boule(0.05, 12), '#fffaf0', { p: [-0.045, 0.09, 0.02], s: [0.85, 1.15, 0.85] }).add(F.boule(0.05, 12), '#d8f0f5', { p: [0.045, 0.09, 0], s: [0.85, 1.15, 0.85] }).fini(), new Vector3(0, -9, 0))
      let avant = 0
      await T.animer(5.6, (_, t) => {
        o.elan = 1.15 * pas(t, 0, 2.6) * (1 - 0.75 * pas(t, 4.4, 5.6))
        const s = Math.sin(a.t * 1.9)
        if (Math.sign(s) !== avant) { avant = Math.sign(s); T.son(avant > 0 ? 'monte' : 'vent') }
        if (o.elan > 0.7 && Math.abs(s) > 0.93 && Math.random() < 0.35) T.effets.jeter('confetti', a.os('head').add(new Vector3(0, 0.3, 0)), { n: 4, couleurs: ['#7cc35a', '#a3d368', '#4f9440'], v: [0, 0.2, 0.3], poids: 0.7, large: 0.6 })
      })
      // il redescend, un nid sur la tête
      T.son('pop')
      cry('robin')
      T.approcher(T.decor.balancoire.localToWorld(new Vector3(0, -2, 0)).add(new Vector3(0, 0.7, 0)), 2.4, 1.9)
      await T.animer(2.9, (u) => { o.elan = 0.28 * (1 - u); f.position.copy(a.os('head')).add(new Vector3(0, 0.42, 0)); f.rotation.x = T.decor.balancoire.rotation.x })
      o.elan = 0
    },
    // l'arrosoir est bouché ? regardons dedans…
    water: async (a) => {
      const { T } = this
      T.approcherActeur(a, 2.6, 1.95)
      const r0 = a.racine.rotation.y
      a.lacher()
      const o = this.pose(O.arrosoir(), a.os('handR'))
      a.jouer(num(8, (p, t) => {
        const s = plateau(t, 0.1, 0.25, 0.9, 1.0)
        p.R.avant = 1.1 + 0.4 * Math.sin(t * 24) * s
        p.R.pli = 0.3 + 0.7 * plateau(t, 1.1, 1.5, 2.9, 3)
        p.L.avant = 1.0 * plateau(t, 1.1, 1.5, 2.9, 3)
        p.tete.x = 0.3 * plateau(t, 1.2, 1.6, 2.6, 2.7)
        p.buste.x = 0.15 * plateau(t, 1.2, 1.6, 2.6, 2.7)
        p.regard = t > 1 && t < 2.9 ? new Vector3(-0.08, 0.35, 0.6) : null
        // pshhhit
        const j = plateau(t, 2.7, 2.75, 4.2, 4.3)
        p.tete.x -= 0.4 * j
        p.z = -0.16 * j
        p.x = 0.012 * Math.sin(t * 60) * j
        p.bras({ cote: 1.3 }, j)
        p.yeux = j
        p.bouche = 0.5 * j
        const e = plateau(t, 4.9, 5.0, 6.1, 6.2)
        p.ry = 0.6 * Math.sin(t * 34) * e
        p.rz = 0.1 * Math.sin(t * 34 + 1) * e
        p.oreilles = 0.9 * Math.sin(t * 34) * e - 0.6 * plateau(t, 4.2, 4.4, 4.9, 5)
        p.queue.y = 0.8 * Math.sin(t * 34) * e
        p.R.cote += 2.2 * plateau(t, 6.8, 7, 7.7, 8)
        p.humeur = t < 2.7 || t > 6.2 ? { content: 1 } : { surpris: 1 }
      }, [[0.15, () => T.son('scratch')], [0.6, () => T.son('scratch')], [2.7, () => { T.son('plouf'); T.secouer(0.05) }], [3.4, () => T.son('plouf')], [4.95, () => { T.son('scratch'); T.effets.jeter('goutte', a.os('chest'), { n: 40, large: 1.8, v: [0, 0.8, 0.2] }) }], [5.5, () => T.effets.jeter('goutte', a.os('chest'), { n: 30, large: 1.8, v: [0, 0.8, 0.2] })], [6.5, () => T.son('success')]]))
      let k = 0
      await T.animer(4.3, (_, t) => {
        a.racine.rotation.y = r0 * (1 - 0.75 * pas(t, 1, 1.4))
        o.position.copy(a.os('handR')).add(new Vector3(0, -0.05, 0.06))
        o.rotation.set(-1.1 * pas(t, 1.1, 1.5), r0 * 0.3, 0)
        if (t > 2.7 && t > k) { k = t + 0.035; T.effets.jeter('goutte', o.position.clone().add(new Vector3(0, 0.25, 0.1)), { n: 5, v: [0, 1.4, -0.35], large: 0.3, taille: 0.09, vie: 0.5 }) }
      })
      o.position.y = 0.1
      o.rotation.set(0, 0.4, 0)
      await T.attendre(1.7)
      // et les fleurs, elles, ont adoré
      T.approcher([-2.4, 0.7, 2.8], 2.9, 1.9, 0.1)
      T.effets.jeter('brillant', new Vector3(-2.9, 0.4, 2.9), { n: 18, large: 0.8, zone: 0.5 })
      await T.animer(2, (u, t) => { const s = 1 + 1.0 * elastique(u, 0, 0.5) * (1 - pas(u, 0.85, 1)); T.decor.parterre.scale.set(1, s, 1); T.decor.parterre.rotation.z = 0.05 * Math.sin(t * 9) })
      T.decor.parterre.scale.setScalar(1)
      T.decor.parterre.rotation.z = 0
    },
    // la bulle géante l'emporte
    bubbles: async (a) => {
      const { T } = this
      T.approcher(pres(a, 0, 1.05, 0), 3.4, 2.6, 0.08)
      const b = this.pose(bulle(1), a.gueule())
      b.scale.setScalar(0.001)
      a.jouer(num(9.4, (p, t) => {
        const s = plateau(t, 0.1, 0.4, 1.9, 2.1)
        p.R.avant = 1.5 * s
        p.R.pli = 1.3 * s
        p.large = 0.14 * plateau(t, 0.1, 0.5, 1.4, 2)
        p.grosseTete = 0.2 * s
        p.bouche = 0.3 * s
        // dans la bulle : il flotte la tête en bas, il nage
        const f = plateau(t, 2.4, 3.2, 6.9, 7.0)
        const v = Math.max(0, t - 2.4)
        p.y = Math.min(1.15, 0.33 * v) * f
        p.rz = (0.5 * Math.sin(v * 1.1) + v * 0.8) * f
        p.x = 0.16 * Math.sin(v * 1.5) * f
        p.jambes.L = 0.7 * Math.sin(t * 8) * f
        p.jambes.R = -0.7 * Math.sin(t * 8) * f
        p.bras({ cote: 1.6 + 0.5 * Math.sin(t * 8) }, f)
        // plop
        const c = plateau(t, 7.25, 7.3, 8.4, 8.7)
        p.y -= 0.17 * c
        p.jambes.L += 1.1 * c
        p.jambes.R += 1.1 * c
        p.q = -0.4 * cloche(t, 7.25, 7.5) + 0.12 * ressort(t, 7.5, 22, 6)
        p.bras({ cote: 1.2 }, cloche(t, 7.2, 8))
        p.bouche += 0.8 * Math.abs(Math.sin(t * 11)) * plateau(t, 7.9, 8, 8.8, 9)
        p.humeur = t > 2.2 && t < 7.8 ? { surpris: 1 } : { content: 1 }
      }, [[0.3, () => T.son('vent')], [1.1, () => T.son('vent')], [2.2, () => T.son('pop')], [2.5, () => T.son('monte')], [4.2, () => T.effets.jeter('bulle', pres(a, 0, 0.8, 0.4), { n: 5 })], [6.92, () => { T.son('pop'); T.effets.jeter('goutte', b.position.clone(), { n: 34, large: 1.8 }) }], [7.27, () => { T.son('splat'); T.secouer(0.12); T.effets.jeter('fumee', pres(a, 0, 0.05, 0.1), { n: 10 }) }]]))
      await T.animer(6.92, (_, t) => {
        const g = pas(t, 0.4, 2.2)
        const r = 0.02 + 0.62 * g + 0.02 * Math.sin(t * 7) * g
        const c = a.os('hips').add(a.os('head')).multiplyScalar(0.5)
        b.position.lerpVectors(a.gueule().add(new Vector3(0, 0, r)), c, pas(t, 1.7, 2.3))
        b.scale.set(r * (1 + 0.04 * Math.sin(t * 5)), r * (1 - 0.04 * Math.sin(t * 5)), r)
      })
      b.visible = false
      await T.attendre(2.5)
    },
    // un poisson a sauté… avec la bouche pleine d'eau
    pond: async (a) => {
      const { T } = this
      T.approcher([BASSIN.x - 0.6, 0.72, BASSIN.z], 3.1, 2.2, 0.14)
      const P = T.decor.poissons[0]
      const f = this.pose(P.clone(), new Vector3(BASSIN.x - 0.2, -0.3, BASSIN.z))
      f.scale.setScalar(2.1)
      const r0 = a.racine.rotation.y
      a.jouer(this.sur('pond', 7.6, (p, t) => {
        p.R.avant += 0.7 * Math.abs(Math.sin(t * 8)) * plateau(t, 0, 0.1, 1.0, 1.2)
        p.tete.y = 0
        p.regard = t < 4.2 ? new Vector3(0, 0.4 + 0.4 * pas(t, 1.4, 1.7), 1.2) : null
        const j = plateau(t, 2.5, 2.55, 3.4, 3.5)
        p.tete.x = -0.35 * j
        p.yeux = j
        p.z = -0.12 * j
        p.bras({ cote: 1.2 }, j)
        // la gifle, d'un coup de queue
        const g = plateau(t, 3.75, 3.82, 4.6, 4.9)
        p.tete.y += 0.9 * g
        p.rz = 0.25 * g
        p.q = -0.12 * cloche(t, 3.75, 3.95)
        const e = plateau(t, 5.3, 5.4, 6.2, 6.3)
        p.ry = 0.6 * Math.sin(t * 34) * e
        p.oreilles = 0.8 * Math.sin(t * 34) * e
        p.bouche = 0.8 * Math.abs(Math.sin(t * 11)) * plateau(t, 6.4, 6.5, 7.3, 7.5)
        p.humeur = t < 1.5 || t > 6.2 ? { content: 1 } : { surpris: 1 }
      }, [[1.4, () => { T.son('plouf'); T.effets.jeter('goutte', new Vector3(BASSIN.x - 0.2, 0.1, BASSIN.z), { n: 22 }) }], [2.5, () => T.son('plouf')], [3.76, () => { T.son('bonk'); T.secouer(0.08); T.effets.jeter('etoile', a.os('head')) }], [4.45, () => { T.son('plouf'); T.effets.jeter('goutte', new Vector3(BASSIN.x, 0.1, BASSIN.z), { n: 26 }) }], [5.35, () => { T.son('scratch'); T.effets.jeter('goutte', a.os('chest'), { n: 40, large: 1.6, v: [0, 0.7, 0.2] }) }]]))
      T.animer(1.1, () => { if (Math.random() < 0.3) T.effets.jeter('miette', new Vector3(BASSIN.x - 0.5, 0.6, BASSIN.z), { n: 1, v: [0.3, 0.2, 0] }) })
      let k = 0
      await T.animer(4.5, (_, t) => {
        // il monte, se tient debout sur l'eau, vise, crache, gifle, replonge
        const h = plateau(t, 1.4, 1.75, 4.2, 4.5)
        const tape = plateau(t, 3.55, 3.75, 3.95, 4.15)
        const tete = a.os('head')
        f.position.set(BASSIN.x - 0.2 + (tete.x + 0.3 - BASSIN.x + 0.2) * tape, -0.35 + 0.95 * h + 0.05 * Math.sin(t * 9) * h, BASSIN.z + (tete.z + 0.1 - BASSIN.z) * tape)
        f.rotation.set(0, Math.PI + (r0 > 0 ? 0.15 : 0) + 4 * tape, 0.35 * Math.sin(t * 14) * h)
        if (t > 2.5 && t < 3.4 && t > k) { k = t + 0.03; const d = tete.clone().sub(f.position).normalize().multiplyScalar(2.6); T.effets.jeter('goutte', f.position.clone().add(new Vector3(-0.2, 0.05, 0)), { n: 5, v: [d.x, d.y + 0.5, d.z], large: 0.2, taille: 0.09, vie: 0.45, poids: 2 }) }
      })
      f.visible = false
      await T.attendre(3.1)
    },
  }

  // ─── Tous ensemble ─────────────────────────────────────────────────────────
  /** Où chacun se place sur la pelouse : deux rangs, les petits devant. */
  rangs(ids: CompanionId[]): Map<CompanionId, V3> {
    const m = new Map<CompanionId, V3>()
    const devant = Math.ceil(ids.length / 2)
    ids.forEach((id, i) => {
      const d = i < devant
      const n = d ? devant : ids.length - devant
      const k = d ? i : i - devant
      m.set(id, [-0.35 + (k - (n - 1) / 2) * 1.02 + (n > 1 || !d ? (d ? -0.25 : 0.27) : 0), 0, d ? 3.4 : 2.35])
    })
    return m
  }
  private cadrePelouse(n: number): void {
    const l = Math.max(2.9, Math.ceil(n / 2) * 1.05 + 0.9)
    this.T.vue = 'jardin'
    this.T.approcher([-0.35, 1.02, 2.9], l, Math.max(2.2, l * 0.5), 0.19)
  }
  private async rassembler(ids: CompanionId[]): Promise<void> {
    const { T } = this
    this.cadrePelouse(ids.length)
    const R = this.rangs(ids)
    await Promise.all(ids.map(async (id, i) => {
      await T.attendre(i * 0.11)
      T.quitter(id)
      this.hab(id).lieu = null
      await T.bondir(this.hab(id).a, R.get(id)!, { d: 0.95, haut: 0.9 })
      T.son('pop')
      this.hab(id).a.jouer(num(0.4, (p, t) => { p.q = -0.26 * cloche(t, 0, 0.18) + 0.08 * ressort(t, 0.16, 22, 8) }))
    }))
  }
  /** Tout le monde sait-il où retourner ? */
  private tous(): CompanionId[] {
    return [...this.T.habitants.keys()]
  }

  fete(): Promise<boolean> {
    const { T } = this
    const ids = this.tous()
    return this.scene(ids, async () => {
      await this.rassembler(ids)
      const B = T.decor.boule
      T.son('sifflet')
      const d = 9.6
      ids.forEach((id, i) => {
        const a = this.hab(id).a
        a.jouer(num(d, (p, t) => {
          // tous le même pas, puis chacun le sien, puis la vague, puis le grand saut
          if (t < 2.9) {
            // au milieu du pas, un tour complet tous ensemble : on voit les dos
            danser(p, t, plateau(t, 0.1, 0.3, 2.7, 2.9), t < 1.9 ? 0 : 2)
            p.ry += TOUR * pas(t, 1.3, 2.3)
          } else if (t < 5.8) danser(p, t, plateau(t, 2.9, 3.1, 5.6, 5.8), i)
          else if (t < 7.9) {
            const u = t - 5.8 - (i % 4) * 0.13
            for (const k of [0, 0.7, 1.4]) { p.bras({ cote: 2.3 }, cloche(u, k, k + 0.55)); p.y += 0.22 * cloche(u, k + 0.05, k + 0.45); p.q += 0.15 * cloche(u, k, k + 0.4) - 0.14 * cloche(u, k + 0.42, k + 0.6) }
            p.joie(1)
          } else {
            const u = saut(p, t, 7.9, 9, 0.45)
            p.ry = TOUR * pas(u, 0.1, 0.9) * (i % 2 ? 1 : -1)
            p.bras({ cote: 2.3 }, plateau(t, 8, 8.2, 9.3, 9.6))
            p.bouche = 0.8 * plateau(t, 8, 8.2, 9.3, 9.5)
            p.joie(1)
          }
        }))
      })
      let k = 0
      await T.animer(d, (_, t) => {
        B.position.y = 12 - 9.35 * elastique(t, 0, 1.6) + 9.35 * pas(t, d - 0.6, d)
        B.rotation.y = t * 1.6
        if (t > k) {
          k = t + 0.45
          T.effets.jeter('confetti', new Vector3(-0.35 + (Math.random() - 0.5) * 3, 2.4, 2.9), { n: 12, v: [0, 0.2, 0] })
          T.effets.jeter('note', new Vector3(-0.35 + (Math.random() - 0.5) * 3.6, 0.9, 3), { n: 2 })
          T.son((['pop', 'boing', 'gem', 'pop'] as const)[Math.floor(t * 2.2) % 4])
        }
      })
      T.son('fanfare')
    })
  }

  // Le gâteau : trois gestes, un cuisinier de moins en moins propre
  private chef: { id: CompanionId; nom: NomLieu; a: Acteur; saladier: Object3D; pate: Object3D } | null = null
  async gateauDebut(): Promise<CompanionId | null> {
    if (!this.libre) return null
    this.libre = false
    const { T } = this
    const ids = this.tous()
    const id = ids.find((i) => this.hab(i).nom === 'cook') ?? ids[Math.floor(Math.random() * ids.length)]
    const nom = this.hab(id).nom!
    T.quitter(id)
    this.hab(id).lieu = null
    const a = this.hab(id).a
    const s = new Vector3(2.35, 0, 0.35)
    T.vue = 'cuisine'
    T.approcher([2.35, 0.78, 0.45], 2.5, 1.9, 0.1)
    await T.bondir(a, s)
    const saladier = this.pose(new Modele().add(F.tour([[0.09, 0], [0.24, 0.13], [0.3, 0.27], [0.31, 0.3], [0.27, 0.28], [0.2, 0.14], [0, 0.06]], 34), '#6fa8e8', { m: 'brillant', haut: '#a5cbf5' }).fini(), pres(a, 0, 0.0, 0.62))
    this.pose(new Modele().add(F.cylindre(0.24, 0.26, 0.28, 24), '#c98f55', { p: [0, 0.13, 0], haut: '#e2b47e' }).fini(), pres(a, 0, 0, 0.62))
    saladier.position.y += 0.26
    const pate = this.pose(new Modele().add(F.boule(0.24, 24), '#fff6e6', { s: [1, 0.35, 1] }).fini(), pres(a, 0, 0.46, 0.62))
    pate.scale.setScalar(0.001)
    a.fond = { duree: 1e9, boucle: true, pose: (p, t) => { p.bras({ avant: 0.6, pli: 0.8 }); p.y = 0.03 * Math.abs(Math.sin(t * 5)); p.joie(0.9) } }
    T.son('pop')
    this.chef = { id, nom, a, saladier, pate }
    return id
  }
  async gateau(etape: number): Promise<void> {
    const c = this.chef
    if (!c) return
    const { T } = this
    const { a, saladier, pate } = c
    if (etape === 0) {
      const sac = this.pose(new Modele().add(F.boite(0.34, 0.46, 0.22, 0.06), '#fff3d6', { haut: '#ffffff' }).add(F.boite(0.2, 0.16, 0.23, 0.02), '#ef8a7a').fini(), pres(a, 0.2, 1.75, 0.6))
      a.jouer(num(2.8, (p, t) => { p.regard = new Vector3(0, 1.3 - pas(t, 0.8, 1), 0.8); p.y = 0.12 * cloche(t, 1.1, 1.35); p.yeux = plateau(t, 1.1, 1.15, 2, 2.1); const e = cloche(t, 2.2, 2.7); p.tete.y = 0.5 * Math.sin(t * 34) * e; p.bras({ cote: 1.4 }, plateau(t, 1.1, 1.15, 1.7, 2)); p.humeur = t < 1.1 ? { content: 1 } : { surpris: 1 } }))
      await T.animer(0.9, (u) => { sac.rotation.z = 2.4 * pas(u, 0.3, 0.9); if (u > 0.5) T.effets.jeter('fumee', sac.position.clone().add(new Vector3(0, -0.25, 0)), { n: 2, v: [0, -1.4, 0], large: 0.12, taille: 0.16 }) })
      await T.lancer(sac, pres(a, 0.1, 0.55, 0.6), 0.22, 0)
      T.son('pouf')
      T.secouer(0.1)
      T.effets.jeter('fumee', pres(a, 0, 0.5, 0.5), { n: 34, large: 1.2, taille: 0.45, vie: 1.1 })
      sac.visible = false
      pate.scale.setScalar(1)
      enfariner(a, true)
      await T.attendre(1.7)
    } else if (etape === 1) {
      const l = this.pose(O.louche(), pres(a, 0, 0.72, 0.62))
      a.jouer(num(3.4, (p, t) => {
        const v = 6 + 9 * pas(t, 0.3, 1.6)
        const w = plateau(t, 0, 0.2, 1.9, 2)
        p.R.avant = (1.2 + 0.25 * Math.sin(t * v)) * w
        p.R.cote = 0.35 * Math.cos(t * v) * w
        p.rz = 0.1 * Math.sin(t * v) * w
        // la cuillère l'emporte
        const e = pas(t, 1.7, 2.7)
        p.ry = TOUR * 4 * e
        p.y = 0.14 * plateau(t, 1.7, 1.9, 2.5, 2.7)
        p.bras({ cote: 1.6 }, plateau(t, 1.7, 1.9, 2.5, 2.8))
        p.tete.z = 0.3 * Math.sin(t * 9) * plateau(t, 2.7, 2.8, 3.1, 3.4)
        p.humeur = t < 1.6 ? { content: 1 } : { surpris: 1 }
      }, [[0.2, () => T.son('scratch')], [0.8, () => T.son('scratch')], [1.7, () => T.son('monte')], [2.75, () => { T.son('splat'); T.effets.jeter('spirale', a.os('head').add(new Vector3(0, 0.45, 0))) }]]))
      let k = 0
      await T.animer(2.7, (_, t) => { saladier.rotation.z = 0.08 * Math.sin(t * 18); const v = t * (6 + 9 * pas(t, 0.3, 1.6)); l.position.copy(pres(a, 0.11 * Math.cos(v), 0.72, 0.62 + 0.11 * Math.sin(v))); l.rotation.set(0.25 * Math.sin(v), 0, -0.25 * Math.cos(v)); pate.rotation.y = t * 9; if (t > k) { k = t + 0.12; T.effets.jeter('miette', pate.position.clone().add(new Vector3(0, 0.15, 0)), { n: 4, v: [0, 1.3, 0.2], large: 0.9, taille: 0.07 }) } })
      saladier.rotation.z = 0
      await T.attendre(0.6)
      l.visible = false
    } else {
      const s0 = saladier.position.clone()
      a.jouer(num(3.6, (p, t) => { p.regard = new Vector3(0.9, 0.6, 0.4); p.q = 0.03 * Math.sin(t * 20); p.bras({ avant: 0.9, pli: 1.3 }); p.x = -0.1 * pas(t, 1, 2.4) - 0.25 * cloche(t, 2.6, 3); p.humeur = { surpris: pas(t, 0.8, 1.6) } }))
      const four = new Vector3(2.95, 0.4, -0.55)
      await T.animer(0.6, (u) => { for (const o of [saladier, pate]) { o.position.lerpVectors(s0, four, u); if (o === pate) o.position.y += 0.2 * (1 - u); o.position.y += 0.5 * Math.sin(Math.PI * u); o.scale.setScalar(1 - 0.7 * u) } })
      saladier.visible = pate.visible = false
      T.son('monte')
      let k = 0
      await T.animer(2, (u, t) => { if (t > k) { k = t + 0.13 - 0.07 * u; T.secouer(0.015 + 0.05 * u); T.effets.jeter('fumee', four, { n: 3, v: [0, 0.6, 0.6], taille: 0.2 + 0.2 * u }) } })
      T.son('feu')
      T.son('boing')
      T.secouer(0.2)
      T.effets.jeter('fumee', four, { n: 40, v: [0, 0.5, 1], large: 1.8, taille: 0.6, vie: 1.2 })
      T.effets.jeter('confetti', new Vector3(2.7, 0.8, 0.2), { n: 60 })
      await T.attendre(0.9)
    }
  }
  /** Tout le monde au gâteau, sur la pelouse. */
  async gateauFin(): Promise<void> {
    const c = this.chef
    if (!c) return
    const { T } = this
    this.chef = null
    const ids = this.tous()
    const noms = ids.map((i) => [i, i === c.id ? c.nom : this.hab(i).nom!] as const)
    try {
      c.a.fond = null
      enfariner(c.a, false)
      this.cadrePelouse(ids.length)
      const n = ids.length
      const G = this.pose(O.gateau(), new Vector3(-0.35, 6, 2.95))
      G.scale.setScalar(1.15)
      const place = (i: number): V3 => { const u = n === 1 ? 0 : (2 * i) / (n - 1) - 1; return [-0.35 + u * (n < 3 ? 0.95 : Math.max(1.1, n * 0.29)), 0, 3.15 - 0.85 * Math.sqrt(1 - 0.85 * u * u)] }
      await Promise.all(ids.map(async (id, i) => {
        await T.attendre(i * 0.1)
        T.quitter(id)
        this.hab(id).lieu = null
        await T.bondir(this.hab(id).a, place(i), { d: 0.9, haut: 0.9, ry: (0.5 - (n === 1 ? 0.5 : i / (n - 1))) * -1.1 })
      }))
      T.son('sifflet')
      await T.animer(0.8, (u) => { G.position.y = 5 * (1 - u * u) })
      T.son('splat')
      T.secouer(0.14)
      T.effets.jeter('fumee', new Vector3(-0.35, 0.1, 3.2), { n: 16, large: 1.2 })
      ids.forEach((id) => this.hab(id).a.jouer(num(0.7, (p, t) => { p.y = 0.25 * cloche(t, 0, 0.35); p.q = -0.2 * cloche(t, 0.35, 0.55); p.bras({ cote: 1.8 }, cloche(t, 0, 0.6)); p.humeur = { surpris: 1 } })))
      await T.animer(0.8, (_, t) => { G.scale.set(1.15 * (1 + 0.15 * ressort(t, 0, 18, 5)), 1.15 * (1 - 0.3 * ressort(t, 0, 18, 5)), 1.15) })
      // chacun croque à son tour, de plus en plus vite ; le gâteau rapetisse
      const d = 4.6
      ids.forEach((id, i) => {
        const a = this.hab(id).a
        a.jouer(num(d + 2.4, (p, t, x) => {
          const v = 6 + t * 1.5
          const m = plateau(t, 0.1 + i * 0.08, 0.3 + i * 0.08, d - 0.3, d)
          const g = Math.sin(t * v + i * 1.3)
          p.buste.x = (0.25 + 0.25 * g) * m
          p.tete.x = (0.1 + 0.25 * g) * m
          p.bouche = Math.max(0, -g) * m
          p.grosseTete = (0.2 + 0.14 * Math.sin(t * 13)) * m * pas(t, 0.5, 2)
          p.bras({ avant: 1.1, pli: 0.6 }, m)
          p.regard = m > 0.2 ? new Vector3(...x.racine.worldToLocal(new Vector3(-0.35, 0.5, 2.95)).toArray()) : null
          // ventres ronds, assis par terre
          const r = plateau(t, d, d + 0.25, d + 2.1, d + 2.4)
          p.large = 0.26 * r
          p.jambes.L = p.jambes.R = 1.1 * r
          p.y = -0.17 * r
          p.q = -0.2 * cloche(t, d + 0.1, d + 0.4)
          p.yeux = 0.7 * r
          const h = cloche(t, d + 0.7 + i * 0.13, d + 1.05 + i * 0.13)
          p.bouche += h
          p.q += 0.12 * h
          p.joie(1)
        }, [[d + 0.72 + i * 0.13, () => { T.son('rot'); T.effets.jeter('fumee', a.gueule(), { n: 3 }) }]]))
      })
      let k = 0
      await T.animer(d, (u, t) => {
        G.scale.set(1.15 * (1 - 0.35 * u), 1.15 * Math.max(0.02, 1 - u * 0.99), 1.15 * (1 - 0.35 * u))
        if (t > k) { k = t + 0.16; T.son('croc'); T.effets.jeter('miette', new Vector3(-0.35 + (Math.random() - 0.5) * 0.9, 0.2 + 0.7 * (1 - u), 3.2), { n: 6, taille: 0.07 }) }
      })
      G.visible = false
      await T.attendre(2.5)
    } finally {
      this.menage()
      for (const [i, l] of noms) T.installer(i, l)
      this.libre = true
    }
  }
  // Le cache-cache : une vraie cachette, un bout qui dépasse, un petit rire
  private cache: { id: CompanionId; nom: NomLieu; ou: string } | null = null
  async cacher(id: CompanionId, ou: string): Promise<boolean> {
    if (!this.libre) return false
    this.libre = false
    const { T } = this
    const nom = this.hab(id).nom!
    this.cache = { id, nom, ou }
    const a = this.hab(id).a
    T.voir('tout')
    T.quitter(id)
    this.hab(id).lieu = null
    // il file si vite qu'on ne voit qu'un nuage
    a.jouer(num(0.7, (p, t) => { p.ry = TOUR * 5 * pas(t, 0, 0.7); p.q = 0.2 * pas(t, 0.2, 0.7); p.joie(1) }))
    T.son('monte')
    await T.attendre(0.6)
    T.son('pouf')
    T.effets.jeter('fumee', a.racine.position.clone().add(new Vector3(0, 0.4, 0.2)), { n: 24, taille: 0.6, large: 0.8 })
    const C = CACHETTES[ou]
    a.arreter()
    a.racine.position.set(...C.p)
    a.racine.rotation.set(0, C.ry, 0)
    if (ou === 'bed') T.decor.bosse = 0.38
    a.fond = {
      duree: 1e9,
      boucle: true,
      pose: (p, t) => {
        const u = (t % 5) / 5
        const o = plateau(u, 0.1, 0.18, 0.42, 0.48)
        p.accroupi = C.accroupi
        p.rz = (C.rz ?? 0) * (ou === 'bed' ? 1 : 0.75 + 0.25 * o)
        p.y = ou === 'bed' ? 0 : 0.1 * o - 0.05
        p.oreilles = 0.35 * Math.sin(t * 18) * plateau(u, 0.6, 0.62, 0.7, 0.72)
        p.q = 0.03 * Math.abs(Math.sin(t * 16)) * plateau(u, 0.25, 0.28, 0.4, 0.42)
        p.R.avant = 1.2
        p.R.pli = 1.9
        p.joie(1)
      },
    }
    return true
  }
  async trouver(): Promise<void> {
    const c = this.cache
    if (!c) return
    this.cache = null
    const { T } = this
    const C = CACHETTES[c.ou]
    const a = this.hab(c.id).a
    T.decor.bosse = 0
    T.approcher([C.dehors[0], C.dehors[1] + 0.75, C.dehors[2]], 2.8, 2.1, 0.08)
    T.effets.jeter('confetti', new Vector3(...C.touche), { n: 40 })
    a.fond = null
    T.son('boing')
    await T.bondir(a, C.dehors, { d: 0.8, haut: 0.6, numero: num(0.8, (p, t) => { p.rx = TOUR * pas(t, 0.1, 0.75); p.bras({ cote: 2 }); p.joie(1) }) })
    T.effets.jeter('etoile', a.os('head'), { n: 10 })
    await T.jouer(a, N.rit)
    await T.jouer(a, N.saute)
    T.installer(c.id, c.nom)
    this.libre = true
  }

  // Le jardin magique
  async potager(etape: number, genre: string, avant: number): Promise<boolean> {
    const { T } = this
    const ids = this.tous()
    const id = ids.find((i) => this.hab(i).lieu && ['jardin', 'arbre'].includes(this.hab(i).lieu!.vue)) ?? ids[0]
    if (!id) return false
    return this.scene([id], async () => {
      const nom = this.hab(id).nom!
      T.vue = 'potager'
      T.approcher([POTAGER.x - 0.15, 0.85, POTAGER.z + 0.1], 3.2, 2.3, 0.14)
      T.quitter(id)
      this.hab(id).lieu = null
      const a = this.hab(id).a
      await T.bondir(a, [POTAGER.x - 0.98, 0, POTAGER.z + 0.75], { ry: 0.6, haut: 0.9 })
      const P = T.decor.plante
      if (etape === 1 && avant === 0) {
        const g = this.pose(new Modele().add(F.boule(0.05, 12), '#ffd23f', { s: [0.8, 1.2, 0.8], m: 'lumiere' }).fini(), a.os('handR'))
        a.jouer(num(3.2, (p, t) => { p.R.avant = 1.7 * cloche(t, 0, 0.7); for (const x of [1.1, 1.5, 1.9]) { p.y += 0.22 * cloche(t, x, x + 0.3); p.q -= 0.2 * cloche(t, x + 0.28, x + 0.42) } p.R.cote = 2 * plateau(t, 2.3, 2.5, 2.9, 3.1); p.joie(1) }, [1.36, 1.76, 2.16].map((x) => [x, () => { T.son('bonk'); T.secouer(0.03); T.effets.jeter('terre', new Vector3(POTAGER.x, 0.15, POTAGER.z), { n: 6 }) }])))
        await T.lancer(g, new Vector3(POTAGER.x, 0.12, POTAGER.z), 0.8, 0.7)
        g.visible = false
        T.effets.jeter('brillant', g.position.clone(), { n: 12 })
        T.decor.pousser(1, genre)
        await T.attendre(2.5)
      } else if (etape < 4) {
        a.jouer(num(3, (p, t) => { p.accroupi = 0.5 * plateau(t, 0, 0.3, 2.3, 2.6); p.buste.x = 0.25 * plateau(t, 0, 0.3, 2.3, 2.6); p.regard = new Vector3(0.1, 0.2, 1); p.R.cote = 1.7 * plateau(t, 0.4, 0.6, 1.7, 1.9); p.R.pli = 1.5 * plateau(t, 0.4, 0.6, 1.7, 1.9); p.humeur = { surpris: 0.5, content: 0.5 } }))
        await T.animer(2.8, (_, t) => { P.scale.set(1 - 0.12 * ressort(t, 0.8, 14, 3), 1 + 0.25 * ressort(t, 0.8, 14, 3), 1); P.rotation.z = 0.12 * Math.sin(t * 9) * cloche(t, 0.8, 2.2) })
        P.scale.setScalar(1)
        P.rotation.z = 0
      } else {
        // la récolte : il tire, ça résiste, et tout part dans les airs
        a.jouer(num(4.6, (p, t) => {
          const e = cloche(t, 0.3, 0.9) + cloche(t, 1, 1.6) + pas(t, 1.7, 2.5) * (1 - pas(t, 2.5, 2.55))
          p.bras({ avant: 1.2 }, plateau(t, 0, 0.2, 2.5, 2.55))
          p.rx = -0.28 * e
          p.q = 0.13 * e
          p.yeux = Math.min(1, e)
          const c = plateau(t, 2.6, 2.9, 3.8, 4.1)
          p.y = 0.35 * cloche(t, 2.5, 2.95) - 0.17 * c
          p.jambes.L = p.jambes.R = 1.1 * c
          p.bras({ cote: 2 }, plateau(t, 2.5, 2.7, 4, 4.4))
          p.humeur = t < 2.5 ? { surpris: 0.7 } : { content: 1 }
        }, [[0.35, () => T.son('scratch')], [1.05, () => T.son('scratch')], [1.7, () => T.son('monte')], [2.5, () => { T.son('chest'); T.secouer(0.1); T.effets.jeter('terre', new Vector3(POTAGER.x, 0.15, POTAGER.z), { n: 26, large: 1.4 }); T.effets.jeter('confetti', new Vector3(POTAGER.x, 0.6, POTAGER.z), { n: 70 }) }]]))
        const y0 = P.position.y
        await T.animer(2.5, (_, t) => { const e = cloche(t, 0.3, 0.9) + cloche(t, 1, 1.6) + pas(t, 1.7, 2.5); P.scale.set(1 - 0.06 * e, 1 + 0.16 * e, 1); P.rotation.z = 0.05 * Math.sin(t * 40) * Math.min(1, e) })
        await T.animer(1.6, (u) => { P.position.y = y0 + 0.75 * Math.sin(Math.PI * 0.5 * Math.min(1, u * 1.3)); P.rotation.y = u * 9; P.scale.setScalar(1 - pas(u, 0.75, 1)) })
        T.effets.jeter('brillant', new Vector3(POTAGER.x, 2.1, POTAGER.z), { n: 20, large: 0.8 })
        T.decor.pousser(0, genre)
        P.position.y = y0
        P.rotation.set(0, 0, 0)
        P.scale.setScalar(1)
        await T.attendre(0.8)
      }
      await this.rentrer(id, nom)
    })
  }

  // La photo de groupe : chacun sa grimace, et toujours un qui arrive en retard
  private pose4(i: number): Pos {
    return (p) => {
      const k = i % 6
      if (k === 0) { p.bras({ cote: 2.2, pli: 0.3 }); p.bouche = 0.6 }
      else if (k === 1) { p.L.cote = p.R.cote = 1.0; p.bras({ pli: 1.7 }); p.tete.z = 0.18 }
      else if (k === 2) { p.R.cote = 2.1; p.rz = 0.1; p.tete.z = -0.2 }
      else if (k === 3) { p.bras({ avant: 1.3, pli: 1.7 }); p.grosseTete = 0.22; p.bouche = 0.1 }
      else if (k === 4) { p.L.cote = 2.3; p.R.avant = 1; p.R.pli = 1.4; p.rz = -0.14; p.bouche = 0.8 }
      else { p.y = 0.28; p.jambes.L = 0.9; p.jambes.R = -0.6; p.bras({ cote: 1.9 }); p.bouche = 0.9 }
      p.joie(1)
    }
  }
  photo(clic: () => void): Promise<boolean> {
    const { T } = this
    const ids = this.tous()
    return this.scene(ids, async () => {
      await this.rassembler(ids)
      await T.attendre(0.2)
      ids.forEach((id, i) => { const q = this.pose4(i); this.hab(id).a.jouer(num(3.6, (p, t, a) => { q(p, t, a); if (i % 6 === 5) { p.y = 0.42 * cloche(t, 0.55, 1.35); p.q = 0.12 * cloche(t, 0.55, 1.2) - 0.2 * cloche(t, 1.35, 1.55) } }, i % 6 === 5 ? [[0.55, () => T.son('boing')]] : undefined)) })
      await T.attendre(0.95)
      T.son('chest')
      clic()
      await T.attendre(2.4)
    })
  }
  /** Tire une photo de l'album : tout le monde prend la pose, on photographie, on remet chacun chez soi. */
  tirage(ids: CompanionId[], l: number, h: number): string {
    const { T } = this
    const la = ids.filter((i) => T.habitants.has(i))
    const noms = this.tous().map((i) => [i, this.hab(i).nom] as const)
    for (const i of this.tous()) { T.quitter(i); this.hab(i).a.racine.visible = la.includes(i) }
    const R = this.rangs(la)
    la.forEach((id, i) => {
      const a = this.hab(id).a
      a.racine.position.set(...R.get(id)!)
      a.racine.rotation.set(0, 0, 0)
      a.cible.set(-0.35, 1.2, 12)
      a.fond = { duree: 1e9, boucle: true, pose: this.pose4(i) }
      for (let k = 0; k < 8; k++) a.image(0.06)
    })
    const v = T.vue
    this.cadrePelouse(la.length)
    const u = T.photo(l, h)
    for (const [i, n] of noms) { this.hab(i).a.racine.visible = true; if (n) T.installer(i, n) }
    for (const i of this.tous()) this.hab(i).a.image(0.03)
    T.voir(v)
    return u
  }
}
export type { Vue }
