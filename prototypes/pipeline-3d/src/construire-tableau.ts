// Construire le tableau d'enquête sous nos yeux (Jérémie, 25/12 : « eux l'écrivent, avec une animation ») : Plume, montée sur un
// colis, et Barnabé, appuyé sur sa béquille, encadrent le panneau. Chacun écrit un titre à la main sur une bande de papier posée
// contre le liège ; la bande monte ensuite s'épingler au-dessus de sa case. La page dit qui écrit quoi, et quand.
// À appeler après vivre() (src/enquete.ts) ; la main qui écrit est celle d'ecrire-plume.ts.
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type Quaternion, type WebGLRenderer } from 'three'
import { devoiler, EcrireALaPlume } from './ecrire-plume'
import { plaque } from './etiquette'
import { entre } from './gestes'
import { POLICES } from './lire'
import type { Cote, Personnage } from './personnage'
import { pousserDeLaBequille } from './pousser'
import type { Objet } from './tableau'
import { tourner } from './vie'

/** Qui écrit : son corps, sa main, sa plume, où il se tient (monde), tourné comment pour écrire et pour causer, et où est sa bande (repère du tableau). */
export interface Auteur { b: Personnage; cote: Cote; plume: Objet; en: [number, number, number]; lacet: number; cause: number; bande: [number, number] }
interface Bande { groupe: Group; mot: Mesh; auteur: Auteur; vers: Vector3; petit: number; t: number; finie: () => void }

/** La bande pendant qu'on l'écrit : bien plus grande que le titre épinglé, pour lire les lettres qui naissent. */
const LARGE = 0.36, HAUTE = 0.1035, DEVANT = 0.09
const ARRIVE = 0.35, ECRIT = 1.5, MONTE = 0.6

export class ConstruireTableau {
  private bande: Bande | null = null
  private readonly mains: Map<Auteur, EcrireALaPlume>
  private readonly avant: { b: Personnage; pos: Vector3; lacet: number; assise: Personnage['assise'] }[]
  private readonly repos: { pos: Vector3; q: Quaternion }

  constructor(private readonly renderer: WebGLRenderer, private readonly tableau: Objet, private readonly auteurs: Auteur[], private readonly bequille: Objet, private readonly marche: Objet) {
    this.mains = new Map(auteurs.map((a) => [a, new EcrireALaPlume(a.b, a.plume, a.cote)]))
    this.avant = auteurs.map(({ b }) => ({ b, pos: b.racine.position.clone(), lacet: b.racine.rotation.y, assise: b.assise }))
    this.repos = { pos: bequille.racine.position.clone(), q: bequille.racine.quaternion.clone() }
    for (const a of auteurs) a.plume.racine.visible = false
    marche.racine.visible = false
  }

  /** Chacun à sa place devant le panneau (la page change de vue au même moment). */
  installer(): void {
    for (const a of this.auteurs) {
      a.b.assise = null
      a.b.racine.position.set(...a.en)
      a.b.racine.rotation.y = a.cause
      a.b.poserPieds({})
    }
    this.marche.racine.visible = true
  }
  /** Chacun revient d'où il venait. */
  ranger(): void {
    this.bande?.finie()
    for (const x of this.avant) {
      x.b.assise = x.assise
      x.b.racine.position.copy(x.pos)
      x.b.racine.rotation.y = x.lacet
      x.b.poserPieds({})
    }
    for (const a of this.auteurs) a.plume.racine.visible = false
    this.marche.racine.visible = false
    this.bequille.racine.position.copy(this.repos.pos)
    this.bequille.racine.quaternion.copy(this.repos.q)
  }

  /** `qui` écrit `titre`, puis la bande monte à l'étiquette `nom` du tableau ; tenu quand elle y est. */
  ecrire(qui: Personnage, titre: string, nom: string): Promise<void> {
    const auteur = this.auteurs.find((a) => a.b === qui)!, e = this.tableau.fiche.etiquettes!.find((x) => x.nom === nom)!
    const groupe = new Group(), papier = new Mesh(new BoxGeometry(LARGE, HAUTE, 0.002), new MeshStandardMaterial({ color: '#F6EFDC', roughness: 0.9 }))
    const mot = plaque(this.renderer, titre, POLICES.imprimerie, LARGE * 0.94, HAUTE * 0.94, '#2A1E14', null)
    mot.position.z = 0.0016
    groupe.add(papier, mot)
    this.tableau.racine.add(groupe)
    return new Promise((ok) => {
      const finie = () => { this.bande = null; this.tableau.racine.remove(groupe); ok() }
      this.bande = { groupe, mot, auteur, vers: new Vector3(...e.centre), petit: e.largeur / LARGE, t: 0, finie }
    })
  }

  /** Ce que chacun regarde : la bande qu'on écrit ou qui monte ; sinon l'autre (null : la page choisit). */
  regard(): Vector3 | null { return this.bande?.groupe.getWorldPosition(new Vector3()) ?? null }

  image(t: number, dt: number): void {
    this.angles(dt)
    for (const a of this.auteurs) if (a.b.fiche.id.startsWith('barnabe')) this.appuyer(a)
    const x = this.bande
    // La plume n'est là que dans la main qui écrit.
    for (const a of this.auteurs) a.plume.racine.visible = a === x?.auteur
    if (!x) return
    x.t += dt
    const depart = new Vector3(x.auteur.bande[0], x.auteur.bande[1], DEVANT), haut = entre(x.t, ARRIVE + ECRIT, ARRIVE + ECRIT + MONTE)
    x.groupe.position.lerpVectors(depart, x.vers, haut)
    x.groupe.position.z += 0.1 * Math.sin(Math.PI * haut)
    x.groupe.scale.setScalar((1 + (x.petit - 1) * haut) * entre(x.t, 0, 0.2))
    const u = Math.min(1, Math.max(0, (x.t - ARRIVE) / ECRIT)), k = entre(x.t, 0.05, ARRIVE) * (1 - entre(x.t, ARRIVE + ECRIT, ARRIVE + ECRIT + 0.4))
    this.tableau.racine.updateMatrixWorld(true)
    const M = this.tableau.racine.matrixWorld, f = {
      centre: depart.clone().setZ(DEVANT + 0.002).applyMatrix4(M), droite: new Vector3(1, 0, 0).transformDirection(M), haut: new Vector3(0, 1, 0).transformDirection(M),
      largeur: LARGE * 0.8, hauteur: HAUTE, lignes: 1,
    }
    const { dansLaLigne } = this.mains.get(x.auteur)!.ecrire(f, u, t, Math.max(k, 0.002))
    devoiler(x.mot, u <= 0 ? 0 : 0.1 + 0.8 * dansLaLigne + (dansLaLigne >= 1 ? 0.1 : 0))
    if (x.t >= ARRIVE + ECRIT + MONTE) x.finie()
  }

  /** Vers le panneau pour écrire, vers l'autre pour parler : on voit les visages. */
  private angles(dt: number): void {
    for (const a of this.auteurs) {
      const ecrit = this.bande?.auteur === a && this.bande.t < ARRIVE + ECRIT
      a.b.racine.rotation.y = tourner(a.b.racine.rotation.y, ecrit ? a.lacet : a.cause, dt)
    }
  }
  /** Barnabé tient debout sur sa béquille, du côté qui n'écrit pas. */
  private appuyer(a: Auteur): void {
    const flanc: Cote = a.cote === 'L' ? 'R' : 'L', s = flanc === 'L' ? 1 : -1
    const cible = a.b.versMonde(new Vector3(s * 0.42, 0, 0.3)).setY(0)
    pousserDeLaBequille(a.b, this.bequille, { cible, k: 1, flanc, repos: this.repos })
  }
}
