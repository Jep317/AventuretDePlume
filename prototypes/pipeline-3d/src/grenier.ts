// Le grenier du moulin, lieu JOUABLE de la page du pont (lot J1 du pont en trois voies, 21/12) : le décor du lot T1
// (scene/grenier.decor.json) monté dans un groupe à part, sa lumière (grenier-monde.ts, dans le groupe), et ce dont le
// puzzle du vieux plan a besoin : les débuts de mots écrits sur les bandes du cadre, les fins sur les morceaux (les mots
// viennent du moteur : PONT_TROIS_VOIES.MORCEAUX), la place de chaque morceau par terre (il y revient après une mauvaise
// place : IssueDouce de poser.ts), la place de chaque case sur le cadre, une trappe dans le plancher pour redescendre.
// La page (pont.ts) mène le puzzle : ce qui se touche, le moteur qui juge, les paroles. Rien ne brille d'avance.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3, type WebGLRenderer } from 'three'
import { ajouter, lire, placer } from './decor'
import { monterFarcesGrenier, type Farces } from './grenier-farces'
import { monterGrenier, type MondeGrenier } from './grenier-monde'
import { ecrire } from './lire'
import type { Zone } from './navigation'
import type { Rendu } from './rendu'
import decorGrenier from '../scene/grenier.decor.json'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'

export interface LieuGrenier {
  T: Tableau
  groupe: Group
  monde: MondeGrenier
  cadre: Objet
  /** Les places du grenier (fiche « grenier ») : plume devant la table, lola à la lucarne. */
  places: Record<string, { en: [number, number]; lacet: number }>
  /** Un morceau par la fin de mot qu'il porte (« lin » → l'objet « morceau.1 »). */
  morceau(fin: string): Objet
  /** La case du cadre qui porte ce début de mot (« mou » → « place.1 »). */
  caseDe(debut: string): string
  /** Où un morceau attend, par terre (pour qu'il y revienne). */
  parTerre(fin: string): { pos: Vector3; q: Quaternion }
  /** Où un morceau se pose dans une case du cadre (posé à plat, tourné comme le cadre). */
  dansLaCase(debut: string): { pos: Vector3; q: Quaternion }
  /** La zone qu'on touche pour viser une case (un peu au-dessus de la case, le doigt la trouve). */
  zoneCase(debut: string): Zone
  /** La trappe du plancher, par où Plume monte et redescend. */
  trappe: { en: [number, number]; zone: Zone }
  /** Le bric-à-brac qui fait des farces au toucher (juste pour le plaisir, hors du puzzle) : src/farces.ts et grenier-farces.ts. */
  farces: Farces
  image(t: number): void
}

/** Monte le grenier. `paires` : fin → début (le moteur) ; dans l'ordre, la k-ième va au morceau k et à la case k. */
export async function monterGrenierJeu(R: Rendu, res: Ressources, png: (c: string) => string, paires: [string, string][]): Promise<LieuGrenier> {
  const DECOR = lire(decorGrenier)
  const avant = new Set(R.monde.children)
  const T = await Tableau.monter(ajouter({ nom: 'grenier', meubles: [], objets: [], personnages: [], jeu: 0.002 } as unknown as DefTableau, DECOR), res)
  placer(T, DECOR)
  await R.habiller(T, png)
  const groupe = new Group()
  groupe.name = 'riviere.grenier'
  for (const o of [...R.monde.children]) if (!avant.has(o)) groupe.add(o)
  R.monde.add(groupe)
  const M = (id: string) => T.meubles.get(id) ?? T.objets.get(id)
  const monde = monterGrenier(R, M, groupe)
  const farces = monterFarcesGrenier(M, groupe)
  let tPrec = 0
  const cadre = M('cadre')!
  const places = (M('grenier')!.fiche as unknown as { places: Record<string, { en: [number, number]; lacet: number }> }).places

  const parFin = new Map<string, number>(paires.map(([fin], i) => [fin, i + 1]))
  const parDebut = new Map<string, number>(paires.map(([, debut], i) => [debut, i + 1]))
  const depart = new Map<string, { pos: Vector3; q: Quaternion }>()
  for (const [fin, k] of parFin) { const o = M(`morceau.${k}`)!; depart.set(fin, { pos: o.position.clone(), q: o.tour.clone() }) }
  cadre.racine.updateMatrixWorld(true)
  const centreCase = (debut: string) => {
    const p = cadre.fiche.prises.find((x) => x.nom === `place.${parDebut.get(debut)}`)!
    return cadre.racine.localToWorld(new Vector3(...(p.centre as [number, number, number])))
  }

  // La trappe : un carré de planches plus sombres dans le plancher, un anneau de fer ; on y touche pour redescendre.
  const TRAPPE: [number, number] = [0.12, 0.85]
  const trappe = new Group()
  const bois = new MeshStandardMaterial({ color: '#6B4A2E', roughness: 0.9 })
  const planches = new Mesh(new BoxGeometry(0.46, 0.012, 0.46), bois)
  planches.position.y = 0.006
  const anneau = new Mesh(new TorusGeometry(0.045, 0.008, 6, 16), new MeshStandardMaterial({ color: '#3A3530', metalness: 0.6, roughness: 0.5 }))
  anneau.rotation.x = Math.PI / 2
  anneau.position.set(0, 0.016, 0.16)
  const bord = new Mesh(new CylinderGeometry(0.004, 0.004, 0.46, 4), bois)
  bord.rotation.z = Math.PI / 2
  bord.position.set(0, 0.013, 0)
  trappe.add(planches, anneau, bord)
  trappe.position.set(TRAPPE[0], 0, TRAPPE[1])
  for (const m of [planches, anneau]) m.receiveShadow = true
  groupe.add(trappe)

  return {
    T, groupe, monde, cadre, places,
    morceau: (fin) => M(`morceau.${parFin.get(fin)}`)!,
    caseDe: (debut) => `place.${parDebut.get(debut)}`,
    parTerre: (fin) => depart.get(fin)!,
    dansLaCase: (debut) => ({ pos: centreCase(debut).add(new Vector3(0, 0.002, 0)), q: cadre.tour.clone() }),
    zoneCase: (debut) => { const c = centreCase(debut); return { centre: [c.x, c.y + 0.06, c.z], taille: [0.2, 0.12, 0.2] } },
    trappe: { en: TRAPPE, zone: { centre: [TRAPPE[0], 0.07, TRAPPE[1]], taille: [0.46, 0.14, 0.46] } },
    farces,
    image: (t) => { monde.image(t); farces.image(t, Math.min(0.2, Math.max(0, t - tPrec))); tPrec = t },
  }
}

/** Écrit les mots du puzzle : les débuts sur les bandes du cadre (imprimerie, sur le bois), les fins sur les morceaux
 *  (le vieux plan est écrit à la main : en attachée, comme le dit le défi). Rend les débuts, à lire de près. */
export function ecrireMots(renderer: WebGLRenderer, G: LieuGrenier, paires: [string, string][]): Map<string, Mesh> {
  const debuts = new Map<string, Mesh>()
  for (const [fin, debut] of paires) {
    debuts.set(debut, ecrire(renderer, G.cadre, G.caseDe(debut), debut, { matiere: 'bois', ecriture: 'imprimerie' }, 1, paires.map(([, d]) => d)))
    ecrire(renderer, G.morceau(fin), 'fin', fin, { matiere: 'papier', ecriture: 'attachee' }, 1)
  }
  return debuts
}
