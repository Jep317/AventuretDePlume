import { Vector3, type Group } from 'three'
import type { Acteur, Numero } from '../acteur'
import { cloche, plateau } from '../pose'
import type { V3 } from '../modeler'
import type { Habitant, Theatre, Vue } from './theatre'
import { BASSIN, CANAPE, ETAGE, FAUTEUIL, FEU, FOURNEAU, LIT, SIEGE, TABLE } from './meubles'
import { FENETRE } from './decor'
import { O } from './objets'

export type NomLieu = 'sleep' | 'read' | 'blocks' | 'window' | 'sofa' | 'fire' | 'snack' | 'cook' | 'swing' | 'water' | 'bubbles' | 'pond'

/** Une activité de la maison : où, dans quelle pose, avec quoi, et ce qui s'y passe tout le temps. */
export interface Lieu {
  vue: Vue
  p: V3
  ry: number
  assis?: number
  pieds?: number
  /** Où il vient jouer ses numéros, face à nous. */
  scene: V3
  fond: Numero
  /** false : son regard est réglé par l'activité. */
  nous?: boolean
  installe?(a: Acteur, T: Theatre, h: Habitant): void
  vie?(a: Acteur, dt: number, T: Theatre, h: Habitant): void
  quitte?(a: Acteur, T: Theatre): void
}
const fond = (pose: Numero['pose']): Numero => ({ duree: 1e9, boucle: true, pose })
/** Une fois toutes les `d` secondes environ. */
const parfois = (a: Acteur, dt: number, d: number, cle = 'x'): boolean => {
  const k = a.racine.userData as Record<string, number>
  k[cle] = (k[cle] ?? Math.random() * d) - dt
  if (k[cle] > 0) return false
  k[cle] = d * (0.7 + Math.random() * 0.6)
  return true
}
const tour = (t: number, d: number) => (t % d) / d

export const LIEUX: Record<NomLieu, Lieu> = {
  sleep: {
    vue: 'chambre', p: [LIT.x - 0.12, ETAGE + LIT.h - 0.12, LIT.z + 0.04], ry: 0, scene: [-1.3, ETAGE, 0.42],
    fond: fond((p, t) => {
      p.rz = Math.PI / 2 - 0.06
      p.tete.z = -0.12
      p.yeux = 1
      p.q = 0.02 * Math.sin(t * 1.7)
      p.bras({ avant: 0.9, pli: 1.1 })
      p.bouche = 0.22 * Math.max(0, Math.sin(t * 1.7))
      p.oreilles = -0.2
      p.humeur = { endormi: 1 }
    }),
    vie: (a, dt, T) => {
      T.decor.bosse += (0.33 - T.decor.bosse) * Math.min(1, dt * 5)
      if (parfois(a, dt, 1.9)) a.effets?.jeter('z', a.os('head').add(new Vector3(0.1, 0.25, 0.2)))
    },
    quitte: (_, T) => { T.decor.bosse = 0 },
  },
  read: {
    vue: 'chambre', p: [FAUTEUIL.x - 0.03, ETAGE, FAUTEUIL.z + 0.08], ry: -0.35, assis: FAUTEUIL.h, scene: [-1.3, ETAGE, 0.42], nous: false,
    fond: fond((p, t) => {
      const lit = Math.sin(t * 0.9)
      p.bras({ avant: 0.95, pli: 0.95 })
      p.tete.x = 0.12 + 0.04 * Math.sin(t * 0.5)
      p.tete.y = 0.12 * lit
      p.regard = new Vector3(0.12 * lit, 0.42, 0.75)
      const rire = Math.max(0, Math.sin(t * 0.37)) ** 6
      p.q = 0.03 * Math.abs(Math.sin(t * 11)) * rire
      p.bouche = 0.5 * rire
      p.humeur = { content: 0.35 + 0.65 * rire }
    }),
    installe: (a) => {
      const l = O.livre()
      l.position.set(0, 0.62, 0.42)
      l.rotation.set(-0.5, 0, 0)
      a.racine.add(l)
      a.racine.userData.livre = l
    },
    quitte: (a) => (a.racine.userData.livre as Group | undefined)?.removeFromParent(),
  },
  blocks: {
    vue: 'jeux', p: [1.12, ETAGE, 0.12], ry: 0.75, scene: [1.35, ETAGE, 0.5], nous: false,
    fond: fond((p, t) => {
      const u = tour(t, 3.2)
      const w = plateau(u, 0.1, 0.3, 0.6, 0.8)
      p.accroupi = 0.5 * cloche(u, 0, 0.2)
      p.bras({ avant: 1.5 * w, pli: 0.4 })
      p.tete.x = 0.1 - 0.25 * w
      p.buste.x = 0.12
      p.q = 0.05 * cloche(u, 0.5, 0.7)
      p.regard = new Vector3(0, 0.5 + 0.4 * w, 0.9)
      p.humeur = { content: 0.6, surpris: 0.3 * w }
    }),
    installe: (_, T, h) => { for (let i = 0; i < 4; i++) T.poser(O.cube(i), h, [1.66, ETAGE + 0.1 + i * 0.2, 0.42], [0, 0.5 + i * 0.5, 0]) },
    vie: (a, _, __, h) => h.objets.forEach((o, i) => { if (i < 6 && !o.userData.vole) o.rotation.z = 0.03 * i * Math.sin(a.t * 2.4 + i * 0.4) }),
  },
  window: {
    vue: 'jeux', p: [FENETRE.x + 0.4, ETAGE, -0.62], ry: 2.35, scene: [2.0, ETAGE, 0.5], nous: false,
    fond: fond((p, t) => {
      const c = Math.max(0, Math.sin(t * 0.55)) ** 3
      p.q = 0.05 + 0.03 * Math.sin(t * 2)
      p.R.cote = (2.0 + 0.35 * Math.sin(t * 12)) * c
      p.tete.y = -0.85 * plateau(tour(t, 9), 0.55, 0.62, 0.85, 0.92)
      p.queue.y = 0.4 * Math.sin(t * 6) * c
      p.regard = new Vector3(0.1, 0.9, 2)
      p.humeur = { content: 0.5 + 0.5 * c }
    }),
  },
  sofa: {
    vue: 'salon', p: [CANAPE.x + 0.05, 0, CANAPE.z + 0.08], ry: 0.12, assis: CANAPE.h, scene: [-1.3, 0, 0.66],
    fond: fond((p, t) => {
      const u = tour(t, 5)
      const b = plateau(u, 0.3, 0.42, 0.62, 0.74)
      p.R.avant = 0.75 + 0.55 * b
      p.R.pli = 0.75 + 0.75 * b
      p.R.cote = -0.12 * b
      p.L.cote = 0.25
      p.jambes.L = 0.22 * Math.sin(t * 3)
      p.jambes.R = -0.22 * Math.sin(t * 3)
      p.tete.x = -0.22 * b
      p.yeux = 0.9 * plateau(u, 0.44, 0.5, 0.7, 0.8)
      p.bouche = 0.3 * b
      p.humeur = { content: 0.5 + 0.4 * plateau(u, 0.6, 0.7, 0.9, 1) }
    }),
    installe: (a) => { a.porter(O.tasse(), 'R', [0.04, 0.0, 0.07]) },
    vie: (a, dt) => { if (parfois(a, dt, 1.2)) a.effets?.jeter('fumee', a.os('handR').add(new Vector3(0.02, 0.16, 0.08)), { n: 1, v: [0, 0.18, 0], large: 0.03, taille: 0.09, vie: 1.3 }) },
  },
  fire: {
    vue: 'salon', p: [FEU.x - 0.6, 0, 0.18], ry: 1.45, scene: [-1.3, 0, 0.66], nous: false,
    fond: fond((p, t) => {
      p.accroupi = 0.35
      p.R.avant = 1.15 + 0.05 * Math.sin(t * 2)
      p.R.pli = 0.3
      p.L.avant = 0.9
      p.L.pli = 0.5
      const nous = plateau(tour(t, 7), 0.5, 0.56, 0.86, 0.92)
      p.tete.y = -0.75 * nous
      p.regard = new Vector3(0.1, 0.45, 1)
      p.q = 0.015 * Math.sin(t * 2.4)
      p.humeur = { content: 0.8 }
    }),
    installe: (a) => { a.porter(O.guimauve(), 'R', [0, 0.02, 0.02]) },
    vie: (a, dt, T) => { if (parfois(a, dt, 1.1)) T.effets.jeter('etoile', new Vector3(FEU.x, 0.4, FEU.z + 0.3), { n: 1, taille: 0.03, v: [0, 0.6, 0.1], large: 0.2, vie: 0.7, poids: 0.3 }) },
  },
  snack: {
    vue: 'cuisine', p: [TABLE.x, 0, TABLE.z - 0.58], ry: 0, assis: 0.34, scene: [1.95, 0, 0.62],
    fond: fond((p, t) => {
      const u = tour(t, 3.4)
      const b = plateau(u, 0.1, 0.24, 0.34, 0.46)
      p.R.avant = 0.8 + 0.6 * b
      p.R.pli = 0.7 + 0.8 * b
      p.L.avant = 0.8
      p.L.pli = 0.7
      p.bouche = 0.9 * plateau(u, 0.14, 0.24, 0.28, 0.33) + 0.25 * Math.abs(Math.sin(t * 9)) * plateau(u, 0.36, 0.42, 0.85, 0.95)
      p.grosseTete = 0.1 * plateau(u, 0.33, 0.4, 0.75, 0.95)
      p.tete.z = 0.07 * Math.sin(t * 9) * plateau(u, 0.36, 0.42, 0.85, 0.95)
      p.oreilles = 0.12 * Math.sin(t * 9) * plateau(u, 0.36, 0.42, 0.85, 0.95)
      p.humeur = { content: 0.8 }
    }),
    installe: (a, T, h) => {
      a.porter(O.biscuit(), 'R', [0, 0.05, 0.08])
      for (let i = 0; i < 3; i++) T.poser(O.biscuit(), h, [TABLE.x - 0.12 + i * 0.03, TABLE.h + 0.04 + i * 0.036, TABLE.z + 0.06], [Math.PI / 2, 0, i])
    },
    vie: (a, dt) => { if (parfois(a, dt, 1.7)) a.effets?.jeter('miette', a.gueule(), { n: 3 }) },
  },
  cook: {
    vue: 'cuisine', p: [2.24, 0, -0.32], ry: 1.35, scene: [2.0, 0, 0.62], nous: false,
    fond: fond((p, t) => {
      p.q = 0.07
      p.R.avant = 1.3 + 0.1 * Math.cos(t * 3.4)
      p.R.cote = 0.15 + 0.2 * Math.sin(t * 3.4)
      p.R.pli = 0.35
      p.L.cote = 0.5
      p.L.pli = 1.2
      p.rz = 0.05 * Math.sin(t * 3.4)
      const nous = plateau(tour(t, 6), 0.55, 0.62, 0.85, 0.92)
      p.tete.y = -0.8 * nous
      p.regard = new Vector3(0, 0.75, 1)
      p.humeur = { content: 0.3 + 0.5 * nous }
    }),
    installe: (a) => { a.porter(O.louche(), 'R', [0.02, 0.08, 0.1]) },
    vie: (a, dt, T) => { if (parfois(a, dt, 0.7)) T.effets.jeter('fumee', new Vector3(FOURNEAU.x - 0.18, 0.98, FOURNEAU.z + 0.05), { n: 1, v: [0, 0.3, 0], large: 0.05, taille: 0.2, vie: 1.5 }) },
  },
  swing: {
    vue: 'arbre', p: [0, SIEGE - 0.3, 0], ry: 0, assis: 0.32, scene: [-3.9, 0, 1.75],
    fond: fond((p, t) => {
      const s = Math.sin(t * 1.9)
      p.L.cote = p.R.cote = 1.15
      p.bras({ pli: 1.0 })
      p.jambes.L = p.jambes.R = 0.45 * s
      p.buste.x = -0.12 * s
      p.oreilles = -0.25 * Math.cos(t * 1.9)
      p.bout = 0.5 * Math.cos(t * 1.9)
      p.joie(0.9)
    }),
    vie: (a, _, T) => { T.decor.balancoire.rotation.x = -(0.42 + ((a.racine.userData.elan as number) ?? 0)) * Math.sin(a.t * 1.9) },
  },
  water: {
    vue: 'jardin', p: [-1.75, 0, 2.62], ry: -1.05, scene: [-1.6, 0, 3.0], nous: false,
    fond: fond((p, t) => {
      p.R.avant = 1.05 + 0.08 * Math.sin(t * 2)
      p.R.pli = 0.3
      p.L.cote = 0.4
      p.L.pli = 1.3
      p.rz = 0.03 * Math.sin(t * 2)
      const nous = plateau(tour(t, 6.5), 0.55, 0.62, 0.85, 0.92)
      p.tete.y = 0.7 * nous
      p.regard = new Vector3(0, 0.25, 1)
      p.humeur = { content: 0.5 }
    }),
    installe: (a) => {
      const o = O.arrosoir()
      o.rotation.x = 0.65
      a.porter(o, 'R', [0, -0.05, 0.08])
    },
    vie: (a, dt, T) => { if (parfois(a, dt, 0.16)) T.effets.jeter('goutte', new Vector3(-2.42, 0.42, 2.92), { n: 2, v: [-0.4, 0.1, 0.12], large: 0.18, taille: 0.05, vie: 0.5 }) },
  },
  bubbles: {
    vue: 'jardin', p: [-0.35, 0, 2.95], ry: 0.25, scene: [-0.35, 0, 3.1],
    fond: fond((p, t) => {
      const b = plateau(tour(t, 3), 0.15, 0.3, 0.7, 0.85)
      p.R.avant = 0.9 + 0.65 * b
      p.R.pli = 0.9 + 0.35 * b
      p.q = 0.05 * cloche(tour(t, 3), 0, 0.2) - 0.03 * b
      p.large = 0.05 * cloche(tour(t, 3), 0, 0.3)
      p.grosseTete = 0.07 * cloche(tour(t, 3), 0.05, 0.35)
      p.bouche = 0.3 * b
      p.humeur = { content: 0.7, surpris: 0.3 * b }
    }),
    installe: (a) => { a.porter(O.anneau(), 'R', [0, 0.02, 0.05]) },
    vie: (a, dt) => { if (tour(a.t, 3) > 0.3 && tour(a.t, 3) < 0.72 && parfois(a, dt, 0.2)) a.effets?.jeter('bulle', a.os('handR').add(new Vector3(0, 0.22, 0.1)), { n: 1, v: [0.12, 0.28, 0.3] }) },
  },
  pond: {
    vue: 'jardin', p: [BASSIN.x - 1.32, 0, BASSIN.z - 0.1], ry: 1.2, scene: [1.0, 0, 3.05], nous: false,
    fond: fond((p, t) => {
      p.accroupi = 0.45
      p.buste.x = 0.2
      p.bras({ avant: 0.7, pli: 0.6 })
      const suit = Math.sin(t * 0.55)
      p.tete.y = 0.3 * suit - 0.7 * plateau(tour(t, 8), 0.6, 0.66, 0.86, 0.92)
      p.regard = new Vector3(0.6 * suit, 0.1, 1.2)
      p.queue.y = 0.35 * Math.sin(t * 5)
      p.humeur = { surpris: 0.35, content: 0.4 }
    }),
  },
}

