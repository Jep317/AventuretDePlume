// Le décor d'un lieu, autour de la zone de jeu (scene/<lieu>.decor.json) : des meubles de plus, jamais jugés
// par le contrôle. Né au quai (lot A, src/quai.ts), rendu commun au deuxième usage (l'arrivée jouable, lot C),
// repris par la poste (lot D : poste-decor.ts et le tri) :
//   - ajouter(def, decor) : les met dans les meubles du tableau, avant Tableau.monter ;
//   - placer(T, decor)    : leur hauteur et leur taille, une fois montés ;
//   - animer(liste, t)    : ce qui flotte tangue, les mouettes lointaines tournent, ce qui pend se balance.
// Une entrée : { objet, en: [x, z], y?, lacet?, echelle?, scene?, id?, sur?, accroche? } ; « scene »: « mer » pour
// l'ouverture en mer ; « id » : le nom du meuble dans le tableau (ce que le jeu touche : « boite.mila », « poteau ») ;
// « sur » + « accroche » : l'objet est accroché à un autre (son id) au point déclaré par l'atelier (o.accroche) et le
// suit (le drapeau d'une boîte aux lettres, une lettre coincée dans le tilleul) ; « en » est alors ignoré.
// Un fichier de décor peut aussi dire ses sorties (lot H, pour la navigation) : { decor: [...], sorties: [...] }.
// « etats » (lot TP, la poste la nuit de la tempête) : les états du lieu où l'objet se montre (« nuit », « matin ») ;
// sans « etats », il est toujours là. La page choisit l'état avec montrer(poses, etat).
import { Matrix4, Vector3, type Object3D, type Quaternion } from 'three'
import type { DefTableau, FicheObjet, Objet, Tableau } from './tableau'

export interface Decor { objet: string; en: [number, number]; y?: number; lacet?: number; echelle?: number; scene?: string; id?: string; sur?: string; accroche?: string; etats?: string[]
  /** Posé sur le terrain du lieu (lot RP) : la page qui tire le relief (src/relief.ts) lève l'objet à la hauteur du sol en `en`
   *  (`y` s'y ajoute). `flotte` : il suit la marée (src/eau.ts, flotter) ; `tirant` : de combien il s'enfonce sous sa flottaison. */
  terrain?: boolean; flotte?: boolean; tirant?: number
  /** Un rocher au large (phare, îlot) : la page lui fait un socle de roche de ce rayon, posé sur le fond, que la marée basse découvre. */
  socle?: number
  /** Peut s'effacer quand il est entre la caméra et Plume (src/masque.ts). Au cas par cas, seulement ce qui gêne
   *  vraiment (Jérémie, 21/12 : les maisons d'en face dans la rue) ; rien d'autre ne s'efface.
   *  Un nom au lieu de `true` : tous ceux qui portent ce nom s'effacent ensemble (une rangée de maisons). */
  cache?: boolean | string
  /** Une maison qui s'efface laisse voir son bas, coupé à cette hauteur (src/bas.ts). */
  bas?: number }
/** Une sortie d'un lieu : on touche la `zone` du meuble `touche` (sans zone : le meuble entier) pour aller `vers` un lieu,
 *  ou pour faire un `choix` des fiches (dormir à l'auberge). */
export interface Sortie { vers?: string; choix?: string; touche: string; zone?: string }
export interface Pose { d: Decor; o: Objet; y: number; phase: number }

/** Le décor d'un fichier (`{ decor: [...] }`, ou la liste seule). */
export const lire = (json: unknown): Decor[] => (Array.isArray(json) ? json : ((json as { decor?: Decor[] })?.decor ?? [])) as Decor[]

/** Les sorties d'un fichier de décor (vide s'il n'en dit pas). */
export const sorties = (json: unknown): Sortie[] => (Array.isArray(json) ? [] : ((json as { sorties?: Sortie[] })?.sorties ?? []))
const ident = (d: Decor, i: number) => d.id ?? `decor${i}`

/** Ajoute le décor aux meubles d'une description de tableau (sans toucher à l'original). */
export function ajouter(def: DefTableau, decor: Decor[]): DefTableau {
  return { ...def, meubles: [...def.meubles, ...decor.map((d, i) => ({ id: ident(d, i), objet: d.objet, en: d.en, lacet: d.lacet }))] }
}

/** Hauteur et taille des meubles du décor, une fois le tableau monté. */
export function placer(T: Tableau, decor: Decor[]): Pose[] {
  return decor.map((d, i) => {
    const o = T.meubles.get(ident(d, i))!
    o.position.y += d.y ?? 0
    o.racine.scale.setScalar(d.echelle ?? 1)
    if (d.sur) {
      // Accroché : enfant de l'objet qui le porte, au point et dans le sens déclarés par l'atelier.
      const p = T.meubles.get(d.sur) ?? T.objets.get(d.sur)      // un objet aussi : les aiguilles d'une montre qu'on tient
      const a = p?.fiche.accroches?.find((x) => x.nom === d.accroche)
      if (!p || !a) throw new Error(`« ${ident(d, i)} » : pas d'accroche « ${d.accroche} » sur « ${d.sur} »`)
      p.racine.add(o.racine)
      o.position.set(...a.centre)
      orienter(o.racine.quaternion, a)
      if (d.lacet) o.racine.rotateY(d.lacet)          // tourné autour de l'accroche (l'heure d'une aiguille)
      o.racine.scale.setScalar((d.echelle ?? 1) / (p.racine.scale.x || 1))
    }
    return { d, o, y: o.position.y, phase: i * 1.7 }
  })
}

/** Ce qui, dans le décor posé, a le droit de s'effacer quand il gêne la caméra (`cache`) ; ceux d'un même nom, ensemble. */
export function cachables(liste: Pose[]): (Object3D | Object3D[])[] {
  const seuls: Object3D[] = [], ensemble = new Map<string, Object3D[]>()
  for (const { d, o } of liste) {
    if (typeof d.cache === 'string') ensemble.set(d.cache, [...(ensemble.get(d.cache) ?? []), o.racine])
    else if (d.cache) seuls.push(o.racine)
  }
  return [...seuls, ...ensemble.values()]
}

const FLOTTE = new Set(['quai_barque', 'quai_bouee_eau', 'quai_voilier'])
/** Ce qui pend du plafond, et la hauteur où il est accroché (m) : il se balance autour de ce point. */
const PEND: Record<string, number> = { poste_suspension: 1.9 }
/** Le décor vit un peu (t : l'horloge de la page) ; `decale` déplace ce qui est sur l'eau (le bateau qui avance) ;
 *  `agite` (0 à 1, le vent de src/meteo.ts) : ce qui flotte tangue plus fort, ce qui pend se balance plus. */
export function animer(liste: Pose[], t: number, decale?: (p: Pose) => [number, number], agite = 0): void {
  const fort = 1 + 5 * agite
  for (const p of liste) {
    const { d, o, y, phase } = p
    const [dx, dz] = decale?.(p) ?? [0, 0]
    if (FLOTTE.has(d.objet)) {
      o.position.set(d.en[0] + dx, y + Math.sin(t * (1.1 + agite) + phase) * 0.012 * fort, d.en[1] + dz)
      o.racine.rotation.z = Math.sin(t * (0.8 + agite) + phase) * 0.03 * fort
    } else if (d.objet === 'quai_mouette_loin') {
      const a = t * 0.35 + phase
      o.position.set(d.en[0] + dx + Math.cos(a) * 2.2, y + Math.sin(t * 0.9 + phase) * 0.15, d.en[1] + dz + Math.sin(a) * 1.2)
      o.racine.rotation.set(Math.sin(a) * 0.25, -a - Math.PI / 2, 0)
    } else if (PEND[d.objet]) {
      const h = PEND[d.objet], a = Math.sin(t * (0.8 + 2 * agite) + phase) * 0.02 * fort
      o.racine.rotation.z = a
      o.position.set(d.en[0] + dx + h * Math.sin(a), y + h * (1 - Math.cos(a)), d.en[1] + dz)
    } else if (dx || dz) {
      o.position.set(d.en[0] + dx, y, d.en[1] + dz)
    }
  }
}

/** Montre ce qui appartient à l'état `etat` du lieu (et ce qui est de tous les états), cache le reste. */
export function montrer(liste: Pose[], etat: string): void {
  for (const p of liste) p.o.racine.visible = !p.d.etats || p.d.etats.includes(etat)
}

/** Le sens d'un objet accroché (fiche.accroches, atelier o.accroche) : son dessus (+y) sur la normale, son haut (-z) sur « haut ». */
export function orienter(q: Quaternion, a: NonNullable<FicheObjet['accroches']>[number]): Quaternion {
  const n = new Vector3(...a.normale).normalize(), h = new Vector3(...a.haut).normalize()
  return q.setFromRotationMatrix(new Matrix4().makeBasis(h.clone().cross(n), n, h.clone().negate()))
}

/** Un drapeau de boîte aux lettres (ou tout ce qui pivote sur son accroche) : `k` de 0 (baissé) à 1 (levé).
 *  L'objet accroché tourne autour de son origine, l'axe x de l'accroche ; l'atelier le fabrique baissé. */
export function lever(p: Pose, k: number, angle = Math.PI / 2): void {
  if (!p.d.sur) return
  p.o.racine.rotation.x = angle * Math.min(1, Math.max(0, k))
}
