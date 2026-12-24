// Ce que la fête pose sur le sommet (lot JF3, 24/12), autour du décor (src/sommet-monde.ts) : la charrette ou la chaise à
// porteurs avec Barnabé, les décorations que l'enfant accroche où il veut, les plats de la grande table. Un tableau à part, posé
// dans le monde du sommet. Rien ici ne connaît les répliques : la page (fete-sommet.ts) dit quoi montrer, le moteur quand.
import { Color, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Quaternion, Vector2, Vector3, type Object3D } from 'three'
import type { Fete } from '../../../src/adventure/histoire/fete'
import { ajouter, placer, type Decor } from './decor'
import { eclats, Flamme, rouler } from './fete-objets'
import { Lueur } from './lueur'
import { ecrire } from './lire'
import type { Rendu } from './rendu'
import type { MondeSommet } from './sommet-monde'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import TEXTES from '../scene/fete.textes.json'

/** Les décorations du plateau : ce qui va au même endroit que quoi se lit dans `PLACES`. */
export type Genre = 'fanions' | 'lampions' | 'bouquet' | 'banderole' | 'eclats'
export type Plat = 'assiettes' | 'gateau' | 'corbeille' | 'gourmandise'
export const NOMS: Record<Genre | Plat, string> = {
  fanions: 'une guirlande', lampions: 'des lampions', bouquet: 'un bouquet', banderole: 'la banderole', eclats: 'la guirlande de lumière',
  assiettes: 'les assiettes', gateau: 'le gâteau', corbeille: 'la corbeille', gourmandise: 'les gourmandises',
}
/** Six décorations (le moteur en compte six au plus) ; avec les éclats de l'observatoire, ils remplacent la deuxième guirlande. */
export const jetons = (f: Fete): { id: string; genre: Genre }[] =>
  ([['fanions.1', 'fanions'], f.decor.eclats ? ['eclats', 'eclats'] : ['fanions.2', 'fanions'], ['lampions.1', 'lampions'], ['lampions.2', 'lampions'], ['bouquet', 'bouquet'], ['banderole', 'banderole']] as [string, Genre][])
    .map(([id, genre]) => ({ id, genre }))
export const platsDe = (f: Fete): Plat[] => ['assiettes', 'gateau', 'corbeille', ...(f.menu.gourmandise ? ['gourmandise' as const] : [])]

/** Où vont Barnabé et ce qui l'a porté : sur le côté, au bout du sentier, au-dessus des petits. */
export const VOITURE = { en: [-6.3, -0.9] as [number, number], lacet: -0.75 }
const CHAISE = { en: [-6.1, -0.7] as [number, number], lacet: 0.75 }

export interface FeteAuSommet {
  T: Tableau
  M(id: string): Objet
  /** Les endroits libres pour cette décoration (le milieu, dans le monde). */
  places(genre: Genre): { id: string; p: Vector3 }[]
  /** Accroche la décoration ; `net` : déjà là (une partie reprise). */
  accrocher(jeton: string, place: string, net?: boolean): void
  servir(plat: Plat | 'tarte', net?: boolean): void
  table: Vector3
  /** Pour les petites images du plateau. */
  modeles: Record<string, Object3D[]>
  /** 0 le jour, 1 le soir : ce qui brille. */
  soir(k: number): void
  image(t: number, dt: number): void
}

const FANIONS = 8, ECLATS = 8
// ─── Un lampion de papier : pendu à l'origine, plissé, il luit le soir ───
const PAPIERS = ['#F2A33A', '#E8697B', '#7DB86A', '#5AA7C7']
class Lampion {
  readonly o = new Group()
  private readonly papier: MeshStandardMaterial
  private readonly lueur: Lueur
  constructor(couleur: string) {
    this.papier = new MeshStandardMaterial({ color: couleur, emissive: new Color(couleur), emissiveIntensity: 0.12, roughness: 0.85, flatShading: true })
    const profil = [...Array(13).keys()].map((k) => { const a = (k / 12) * Math.PI; return new Vector2(0.045 + 0.125 * Math.sin(a) - (k % 2 ? 0.012 : 0), -0.33 + 0.25 * (1 - Math.cos(a)) / 2) })
    const corps = new Mesh(new LatheGeometry(profil, 14), this.papier), bois = new MeshStandardMaterial({ color: '#6B4526', roughness: 0.9 })
    const cercle = (y: number) => { const m = new Mesh(new CylinderGeometry(0.05, 0.05, 0.022, 12), bois); m.position.y = y; return m }
    const fil = new Mesh(new CylinderGeometry(0.005, 0.005, 0.09, 5), bois)
    fil.position.y = -0.035
    corps.castShadow = true
    this.lueur = new Lueur(couleur, 0.75)
    this.lueur.o.position.y = -0.2
    this.o.add(corps, cercle(-0.08), cercle(-0.33), fil, this.lueur.o)
  }
  /** `force` : 0 le jour, 1 le soir ; il se balance un peu. */
  image(t: number, dt: number, force: number): void {
    this.papier.emissiveIntensity = 0.12 + 0.85 * force
    this.lueur.o.visible = force > 0.02
    if (force > 0.02) this.lueur.battre(t, dt)
    this.o.rotation.z = 0.05 * Math.sin(t * 1.3)
  }
}
export async function monterFete(R: Rendu, W: MondeSommet, res: Ressources, png: (c: string) => string, f: Fete, avecGourmandise: string | null): Promise<FeteAuSommet> {
  const charrette = f.decor.barnabe === 'charrette', serie = (n: number, id: string, objet: string): Decor[] => [...Array(n).keys()].map((k) => ({ id: `${id}.${k}`, objet, en: [0, 0] as [number, number] }))
  const voiture: Decor[] = charrette
    ? [{ id: 'voiture', objet: 'fete_charrette', ...VOITURE }, ...serie(4, 'roue', 'fete_roue'),
        ...([['vaisselle', 0], ['instruments', 1], ['decorations', 3]] as const).map(([n, k]): Decor => ({ id: `caisse.${n}`, objet: `fete_caisse_${n}`, en: [0, 0], sur: 'voiture', accroche: `caisse.${k}` }))]
    : [{ id: 'voiture', objet: 'fete_chaise_porteurs', ...CHAISE }]
  const DECOR: Decor[] = [
    ...voiture,
    ...serie(FANIONS, 'fanion', 'fete_guirlande_fanions'),
    ...(f.decor.eclats ? serie(ECLATS, 'eclat', 'fete_guirlande_eclats') : []),
    { id: 'bouquet', objet: 'fete_bouquet', en: [0, 0] }, { id: 'banderole', objet: 'fete_banderole', en: [0, 0] },
    ...serie(10, 'couvert', 'fete_couvert'), { id: 'gateau', objet: 'fete_gateau', en: [0, 0] }, { id: 'corbeille', objet: 'fete_corbeille', en: [0, 0] },
    ...(f.menu.tarte ? [{ id: 'tarte', objet: 'boulangerie_tarte_mures', en: [0, 0] as [number, number] }] : []),
    ...(avecGourmandise ? serie(3, 'gourmandise', avecGourmandise) : []),
    { id: 'don', objet: 'fete_lampe', en: [0, 0] }, { id: 'don.flamme', objet: 'fete_flamme', en: [0, 0], sur: 'don', accroche: 'flamme' },
  ]
  const def = ajouter({
    nom: 'fete-sommet', meubles: [], objets: [], jeu: 0.002,
    personnages: [
      { id: 'barnabe', modele: 'barnabe', porte: ['platre'], sur: 'voiture', place: 'barnabe', pieds: { R: 'voiture' } },
      { id: 'berenice', modele: 'berenice', en: [0, 0], lacet: 0 },
    ],
  } as unknown as DefTableau, DECOR)
  const T = await Tableau.monter(def, res)
  placer(T, DECOR)
  await R.habiller(T, png)
  const M = (id: string) => T.meubles.get(id)!
  const voit = M('voiture')
  voit.position.y = W.sol(voit.position.x, voit.position.z)
  if (charrette) {
    rouler(voit, [0, 1, 2, 3].map((k) => M(`roue.${k}`)), 0)
    for (const [n, t] of Object.entries(TEXTES.caisses)) ecrire(R.renderer, M(`caisse.${n}`), 'nom', t, { matiere: 'papier', ecriture: 'imprimerie' }, 1, Object.values(TEXTES.caisses))
  }
  T.placer('barnabe', 0)
  ecrire(R.renderer, M('banderole'), 'texte', TEXTES.banderole, { matiere: 'bois', ecriture: 'imprimerie' }, 1)
  R.monde.updateMatrixWorld(true)

  // ─── Où tout s'accroche ───
  const acc = (id: string, nom: string) => W.M(id).racine.localToWorld(new Vector3(...W.M(id).fiche.accroches!.find((a) => a.nom === nom)!.centre))
  const mat = (n: number) => acc(`mat.${n}`, 'deco.haut'), lampion = (n: number) => acc(`mat.${n}`, 'deco.lampion')
  const local = (id: string, x: number, y: number, z: number) => W.M(id).racine.localToWorld(new Vector3(x, y, z))
  const galerie = (k: number) => acc('lanterne', `deco.galerie${((k % 8) + 8) % 8}`)
  const au = (x: number, z: number) => new Vector3(x, W.sol(x, z), z)
  const milieu = (a: Vector3, b: Vector3) => a.clone().add(b).multiplyScalar(0.5)
  const lacetDe = (id: string) => W.M(id).racine.rotation.y
  /** Une guirlande tendue d'un point à un autre ; des lampions pendus ; un objet debout. */
  type Pose = { tend: [Vector3, Vector3][] } | { pend: Vector3[] } | { debout: { p: Vector3; lacet: number } }
  const E: [Vector3, Vector3] = [acc('estrade', 'deco.mat-1'), acc('estrade', 'deco.mat1')]
  const PLACES: Record<Genre, Record<string, Pose>> = {
    fanions: { 'mats.1-4': { tend: [[mat(1), mat(4)]] }, 'mats.1-2': { tend: [[mat(1), mat(2)]] }, 'mats.2-3': { tend: [[mat(2), mat(3)]] }, 'mats.3-5': { tend: [[mat(3), mat(5)]] } },
    eclats: { galerie: { tend: [...Array(8).keys()].map((k): [Vector3, Vector3] => [galerie(k + 1), galerie(k)]) }, estrade: { tend: [E] } },
    lampions: {
      'mats.1-4': { pend: [lampion(1), lampion(4)] }, 'mats.2-3': { pend: [lampion(2), lampion(3)] },
      estrade: { pend: [milieu(E[0], E[0].clone().lerp(E[1], 0.5)), milieu(E[1], E[1].clone().lerp(E[0], 0.5))] },
      galerie: { pend: [local('lanterne', -0.95, 4.3, 1.85), local('lanterne', 0.95, 4.3, 1.85)] },
    },
    bouquet: {
      'table.0': { debout: { p: acc('table', 'deco.table0'), lacet: 0 } }, 'table.2': { debout: { p: acc('table', 'deco.table2'), lacet: 0 } },
      'marches.0': { debout: { p: au(-1.25, 0.1), lacet: 0.6 } }, 'marches.1': { debout: { p: au(1.2, 0.05), lacet: -0.4 } }, estrade: { debout: { p: local('estrade', -1.35, 0.3, 0.6), lacet: 0 } },
    },
    banderole: { estrade: { debout: { p: local('estrade', 0, 0.3, -0.72), lacet: lacetDe('estrade') } }, sentier: { debout: { p: au(-4.6, -2.6), lacet: 0.55 } } },
  }
  const centre = (genre: Genre, id: string): Vector3 => {
    const p = PLACES[genre][id]
    if ('tend' in p) return id === 'galerie' ? milieu(galerie(7), galerie(0)) : milieu(...p.tend[0]).add(new Vector3(0, -0.2, 0))
    if ('pend' in p) return milieu(p.pend[0], p.pend[1]).add(new Vector3(0, -0.2, 0))
    return p.debout.p.clone().add(new Vector3(0, genre === 'banderole' ? 1.8 : 0.15, 0))
  }
  const prises = new Set<string>()
  // La banderole de l'estrade et la guirlande de lumière vont aux mêmes poteaux.
  const cle = (genre: Genre, id: string) => (id === 'estrade' && (genre === 'eclats' || genre === 'banderole') ? 'estrade.fond' : `${genre}.${id}`)

  // ─── Ce qui apparaît : la chose grandit d'un petit bond ───
  const naissent: { o: Object3D; t: number; e: Vector3 }[] = []
  function naitre(o: Object3D, net: boolean): void {
    o.visible = true
    R.renderer.shadowMap.needsUpdate = true
    if (net) return
    naissent.push({ o, t: 0, e: o.scale.clone() })
    o.scale.multiplyScalar(0.01)
  }
  for (const id of T.meubles.keys()) if (/^(fanion|eclat|bouquet|banderole|couvert|gateau|corbeille|tarte|gourmandise|don)/.test(id)) M(id).racine.visible = false
  M('don.flamme').racine.visible = true
  const libre = (id: string, n: number) => [...Array(n).keys()].map((k) => M(`${id}.${k}`)).filter((o) => !o.racine.visible)
  const X = new Vector3(1, 0, 0)
  /** Des morceaux de guirlande bout à bout, de a à b, juste à la bonne longueur. */
  function tendre(id: string, long: number, total: number, a: Vector3, b: Vector3, net: boolean): void {
    const l = a.distanceTo(b), n = Math.max(1, Math.min(libre(id, total).length, Math.round(l / (long * 1.15)))), d = b.clone().sub(a).normalize()
    const q = new Quaternion().setFromUnitVectors(X, d)
    libre(id, total).slice(0, n).forEach((o, k) => {
      // La corde fait un ventre : les morceaux du milieu pendent un peu plus bas.
      const u = (k + 0.5) / n
      o.racine.position.copy(a).lerp(b, u)
      o.racine.position.y -= 0.05 * l * 4 * u * (1 - u) * (n > 1 ? 1 : 0)
      o.racine.quaternion.copy(q)
      if (n > 1) o.racine.rotateZ(((u - 0.5) * 0.4 * l) / l)
      o.racine.scale.set(l / n / long, 1.15, 1.15)
      naitre(o.racine, net)
    })
  }
  const lampions = PAPIERS.map((c) => new Lampion(c)), don = new Flamme(M('don.flamme'), 0)
  for (const l of lampions) { l.o.visible = false; R.monde.add(l.o) }
  let guirlande: ReturnType<typeof eclats> | null = null, force = 0
  function eclairer(): void { if (guirlande) guirlande.force = 0.45 + 0.55 * force; }

  const table = W.M('table').racine.localToWorld(new Vector3(0, 0.55, 0))
  const surTable = (o: Objet, x: number, z: number, echelle = 1, lacet = 0) => {
    o.racine.position.copy(local('table', x, 0.5, z))
    o.racine.rotation.set(0, lacetDe('table') + lacet, 0)
    o.racine.scale.setScalar(echelle)
  }
  const TAILLE = { grand: 1.35, recette: 1.12, simple: 0.88 }[f.menu.gateau]

  return {
    T, M, table,
    places: (genre) => Object.keys(PLACES[genre]).filter((id) => !prises.has(cle(genre, id))).map((id) => ({ id, p: centre(genre, id) })),
    accrocher(jeton, id, net = false) {
      const genre = jeton.split('.')[0] as Genre, p = PLACES[genre]?.[id]
      if (!p || prises.has(cle(genre, id))) return
      prises.add(cle(genre, id))
      if ('tend' in p) for (const [a, b] of p.tend) tendre(genre === 'eclats' ? 'eclat' : 'fanion', genre === 'eclats' ? 1 : 1.5, genre === 'eclats' ? ECLATS : FANIONS, a, b, net)
      else if ('pend' in p) for (const q of p.pend) {
        const x = lampions.find((l) => !l.o.visible)!
        x.o.position.copy(q)
        naitre(x.o, net)
      }
      else {
        const o = M(genre)
        o.racine.position.copy(p.debout.p)
        o.racine.rotation.y = p.debout.lacet
        if (genre === 'bouquet' && !id.startsWith('table')) o.racine.scale.setScalar(1.5)
        naitre(o.racine, net)
      }
      R.monde.updateMatrixWorld(true)
      if (genre === 'eclats') {
        // (les échelles de naissance ne comptent pas : les points de lumière se posent à la taille finie)
        for (const x of naissent) x.o.scale.copy(x.e)
        R.monde.updateMatrixWorld(true)
        guirlande = eclats([...Array(ECLATS).keys()].map((k) => M(`eclat.${k}`)).filter((o) => o.racine.visible), R.monde)
        R.monde.add(guirlande.o)
      }
      eclairer()
    },
    servir(plat, net = false) {
      if (plat === 'assiettes') for (let k = 0; k < 10; k++) { const o = M(`couvert.${k}`); surTable(o, -1.52 + (k % 5) * 0.76, k < 5 ? -0.25 : 0.25, 1, k < 5 ? Math.PI : 0); naitre(o.racine, net) }
      else if (plat === 'gourmandise') for (let k = 0; k < 3; k++) { const o = M(`gourmandise.${k}`); surTable(o, 0.78 + (k - 1) * 0.17, k === 1 ? 0.07 : -0.03, 1, k * 1.3); naitre(o.racine, net) }
      else {
        const [x, e] = { gateau: [0, TAILLE], corbeille: [-0.72, 1], tarte: [0.4, 1] }[plat]
        surTable(M(plat), x, 0, e)
        naitre(M(plat).racine, net)
      }
    },
    modeles: { lampions: lampions.slice(0, 2).map((l, k) => { const o = l.o.clone(); o.position.x = 0.36 * k; o.children[4].visible = false; return o }), ...Object.fromEntries((['fanions', 'eclats', 'bouquet', 'banderole', 'assiettes', 'gateau', 'corbeille', 'gourmandise'] as const).flatMap((g) => {
      const id = { fanions: 'fanion.0', eclats: 'eclat.0', bouquet: 'bouquet', banderole: 'banderole', assiettes: 'couvert.0', gateau: 'gateau', corbeille: 'corbeille', gourmandise: 'gourmandise.0' }[g]
      return T.meubles.has(id) ? [[g, [M(id).racine]]] : []
    })) },
    soir(k) { force = k; eclairer() },
    image(t, dt) {
      for (const x of naissent) {
        x.t = Math.min(1, x.t + dt / 0.45)
        const u = x.t, k = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2
        x.o.scale.copy(x.e).multiplyScalar(Math.max(0.01, k))
        R.renderer.shadowMap.needsUpdate = true
      }
      for (let i = naissent.length - 1; i >= 0; i--) if (naissent[i].t >= 1) naissent.splice(i, 1)
      guirlande?.avancer(t)
      lampions.forEach((x, k) => { if (x.o.visible) x.image(t + k * 1.7, dt, force) })
      if (M('don').racine.visible) don.avancer(t, dt)
    },
  }
}
