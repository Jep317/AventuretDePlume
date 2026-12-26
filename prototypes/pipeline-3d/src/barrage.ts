// Le barrage des castors et son eau, au lieu de la hutte (lot PD du pont). Ce que l'histoire en dit
// (monde.ts, élément « barrage ») : ouvert, cran-1, cran-2, ferme, avec-passe. Ici, chaque état se VOIT :
//   - les crans de fagots posés (meubles « cran.1 » à « cran.3 ») et leurs bouts gauches (« bout.1 » à « bout.3 ») ;
//   - « avec-passe » : les bouts s'en vont, la passe (« passe ») apparaît, l'eau y coule en un filet ;
//   - le lac monte à chaque cran (il affleure le haut du barrage), la chute passe par-dessus ;
//   - « bas-avec-passe » (lot T1, voie partagée du pont en trois voies) : les poutres ont été partagées, le barrage n'a
//     qu'un cran, sans son bout gauche ; la passe basse (« passe.basse ») laisse couler l'eau vers le moulin ; petit lac ;
//   - « ferme » : plus rien ne passe, l'eau en aval baisse et ralentit (« l'eau n'arrive plus jusqu'à ma roue »).
// Les mesures viennent de l'atelier (objets/_hutte.py) : on les recopie une fois ici, au même nom.
// Tout l'état tient dans `montrer(etat)` ; l'horloge de la page fait couler l'eau (`couler(t)`).
// Le chantier d'après le plan de Firmin (lot T2, voie B : « grosse poutre en bas, fagots dessus, boue entre, pierres
// devant ») : `chantier(posees)` montre les couches posées (meubles « rang.<place> » de la page) et monte le lac d'un cran
// à chaque bonne pose ; la boue rend le barrage étanche (fermé dès que poutre, fagots et boue y sont).
// La crue (lot TH, nuit de tempête) : `inonder(k)` (0 à 1) monte toute l'eau (lac et aval) jusqu'à CRUE m de plus, la
// rend brune et rapide ; même un barrage fermé déborde alors (l'eau passe par-dessus). L'état du barrage ne change pas :
// la crue se pose par-dessus le dernier `montrer` ou `chantier`.
import { Color, Vector3, type MeshStandardMaterial, type Object3D } from 'three'
import { Eau } from './eau'
import type { Tableau } from './tableau'

/** Les mesures du lieu (atelier/objets/_hutte.py). */
export const HUTTE = { RIV: 2.6, FOND: -0.95, AVAL: -0.6, BZ: -2.6, PZ: 2.5, LAC_X: 6.0, SEUIL: -0.55, CRAN: 0.16, PASSE: [-2.3, -1.3] as const,
  ROCHERS: [[-1.1, 1.0, 0.32], [1.4, 5.6, 0.38], [-0.4, 8.4, 0.3]] as const, RAPIDE: 6.8 }
/** Le chantier (atelier/objets/_hutte.py : POUTRE_H, RANG_H, DESSUS_BOUE - DESSUS_FAGOTS) : les quatre places, de bas en haut et d'amont en aval. */
export const CHANTIER = { POUTRE_H: 0.26, RANG_H: 0.16, BOUE_H: 0.08, PLACES: ['en-bas', 'dessus', 'entre', 'devant'] as const }
export type PlaceChantier = (typeof CHANTIER.PLACES)[number]
export const ETATS_BARRAGE = ['ouvert', 'cran-1', 'cran-2', 'ferme', 'avec-passe', 'bas-avec-passe'] as const
export type EtatBarrage = (typeof ETATS_BARRAGE)[number]

const { RIV, AVAL, BZ, SEUIL, CRAN, PASSE, LAC_X, ROCHERS, RAPIDE } = HUTTE
const BAS = AVAL - 0.18          // l'eau en aval quand le barrage est fermé : il ne reste qu'un filet entre les galets
/** De combien l'eau monte au plus fort de la crue (atelier/objets/_tempete.py, CRUE). */
export const CRUE = 0.5
/** Le plus haut où monte l'eau : au ras des berges (y = 0), un peu dessous. */
const BORD = -0.04
const BLANC = new Color('#FFFFFF'), BRUN = new Color('#B08A62')

export class Barrage {
  readonly eaux: Eau[] = []
  private readonly lac: Eau
  private readonly aval: Eau
  private readonly chute: Eau
  private readonly ecume: Eau
  /** L'écume du rapide (la marche de pierres en aval) et celle qui se brise derrière chaque rocher. */
  private readonly remous: Eau[] = []
  /** Ce qui suit le niveau de l'eau : les roseaux et les nénuphars du lac et de l'aval, la réserve de branches (origine au niveau de l'eau). */
  private readonly flotte: { o: Object3D; lac: boolean }[] = []
  etat: EtatBarrage = 'ouvert'
  niveauLac = SEUIL + 0.03
  niveauAval = AVAL
  /** La crue : 0 (eau ordinaire) à 1 (au plus fort de la tempête). */
  crue = 0
  private refaire: () => void = () => {}

  constructor(private readonly T: Tableau, monde: Object3D) {
    this.lac = new Eau([new Vector3(1.7, 0, -30), new Vector3(1.7, 0, BZ - 0.1)], { largeur: LAC_X - -RIV + 1.0, vitesse: 0.06, motif: 2.0, couleur: '#4A8CAE' })
    this.aval = new Eau([new Vector3(0, 0, BZ + 0.3), new Vector3(0, 0, 16)], { largeur: 2 * RIV + 0.9, vitesse: 0.4 })
    this.chute = new Eau([new Vector3(), new Vector3(0, -1, 0)], { genre: 'chute', largeur: 1, travers: new Vector3(1, 0, 0) })
    this.ecume = new Eau([new Vector3(), new Vector3(0, 0, 1)], { genre: 'ecume', largeur: 1, travers: new Vector3(1, 0, 0) })
    for (let i = 0; i <= ROCHERS.length; i++) this.remous.push(new Eau([new Vector3(), new Vector3(0, 0, 1)], { genre: 'ecume', largeur: 1, travers: new Vector3(1, 0, 0), vitesse: 0.5, opacite: 0.95 }))
    this.eaux.push(this.lac, this.aval, this.chute, this.ecume, ...this.remous)
    for (const e of this.eaux) monde.add(e.mesh)
    for (const [id, o] of T.meubles) if (['hutte_roseaux', 'hutte_reserve', 'hutte_nenuphars'].includes(o.fiche.id) || /^(roseaux|nenuphars|flotte)\./.test(id)) this.flotte.push({ o: o.racine, lac: o.position.z < BZ })
    this.montrer('ouvert')
  }

  private voir(id: string, oui: boolean): void {
    const o = this.T.meubles.get(id)
    if (o) o.racine.visible = oui
  }

  /** Montre un état du barrage (celui des fiches) : crans, passe, niveaux, chute. */
  montrer(etat: EtatBarrage): void {
    this.refaire = () => this.montrer(etat)
    this.etat = etat
    const crans = { ouvert: 0, 'cran-1': 1, 'cran-2': 2, ferme: 3, 'avec-passe': 3, 'bas-avec-passe': 1 }[etat]
    const avecPasse = etat === 'avec-passe' || etat === 'bas-avec-passe'
    for (let i = 1; i <= 3; i++) {
      this.voir(`cran.${i}`, i <= crans)
      this.voir(`bout.${i}`, i <= crans && !avecPasse)
    }
    this.voir('passe', etat === 'avec-passe')
    this.voir('passe.basse', etat === 'bas-avec-passe')
    this.voir('poutre.basse', etat === 'bas-avec-passe')
    for (const p of CHANTIER.PLACES) this.voir(`rang.${p}`, false)
    this.niveaux(SEUIL + crans * CRAN, etat === 'ferme' ? 'ferme' : avecPasse ? 'passe' : 'dessus')
  }

  /** Le barrage bas en train de se faire (le chantier à trois, 23/12) : `crans` 0, rien ; 1, la grosse poutre et le cran de
   *  fagots, l'eau file par le trou où viendra la passe ; 2, la passe y est (« bas-avec-passe »). */
  bas(crans: number): void {
    if (crans >= 2) return this.montrer('bas-avec-passe')
    this.montrer('ouvert')
    if (crans < 1) return
    this.refaire = () => this.bas(crans)
    this.voir('cran.1', true)
    this.voir('poutre.basse', true)
    this.niveaux(SEUIL + CRAN * 0.6, 'passe')
  }

  /** Le chantier d'après le plan : les couches posées se voient, le lac monte d'un cran par bonne pose. La poutre
   *  (en bas) et les fagots (dessus) montent le barrage ; la boue (entre) bouche les jours : l'eau ne passe plus. Les
   *  pierres (devant) ne changent pas l'eau : elles tiennent le pied du barrage. Les crans de fagots du défi des fagots
   *  sont cachés (le chantier les remplace). */
  chantier(posees: Iterable<PlaceChantier>): void {
    const p = new Set(posees)
    this.refaire = () => this.chantier(p)
    for (let i = 1; i <= 3; i++) { this.voir(`cran.${i}`, false); this.voir(`bout.${i}`, false) }
    this.voir('passe', false)
    this.voir('passe.basse', false)
    this.voir('poutre.basse', false)
    for (const x of CHANTIER.PLACES) this.voir(`rang.${x}`, p.has(x))
    const haut = SEUIL + (p.has('en-bas') ? CHANTIER.POUTRE_H : 0) + (p.has('dessus') ? CHANTIER.RANG_H : 0) + (p.has('entre') ? CHANTIER.BOUE_H : 0)
    const ferme = p.has('en-bas') && p.has('dessus') && p.has('entre')
    this.etat = ferme ? 'ferme' : 'ouvert'
    this.niveaux(haut, ferme ? 'ferme' : 'dessus')
  }

  /** Pose l'eau d'après le haut du barrage : elle passe par-dessus, par la passe seule, ou plus du tout (fermé). */
  /** La crue monte (k de 0 à 1) : toute l'eau plus haute, brune, plus rapide ; le barrage garde son état. */
  inonder(k: number): void {
    this.crue = Math.max(0, Math.min(1, k))
    const teinte = BLANC.clone().lerp(BRUN, this.crue)
    for (const e of this.eaux) (e.mesh.material as MeshStandardMaterial).color.copy(e.o.genre === 'ecume' ? BLANC : teinte)
    this.refaire()
  }

  private niveaux(haut: number, eau: 'dessus' | 'passe' | 'ferme'): void {
    // En crue, même un barrage fermé ou à passe déborde : l'eau passe par-dessus tout le barrage.
    const c = this.crue * CRUE
    if (c > 0.05) eau = 'dessus'
    const etat = eau === 'ferme' ? 'ferme' : eau === 'passe' ? 'avec-passe' : 'ouvert'
    // Le lac affleure le haut du barrage quand l'eau passe par-dessus ; fermé, il reste 3 cm sous le bord.
    // (en crue, l'eau monte jusqu'au ras des berges, pas plus : le haut des berges est y = 0)
    this.niveauLac = Math.min((eau !== 'dessus' ? haut - 0.03 : haut + 0.025) + c, BORD)
    this.niveauAval = Math.min((eau === 'ferme' ? BAS : AVAL) + c * 0.9, BORD - 0.04)
    this.lac.poser([new Vector3(1.7, this.niveauLac, -30), new Vector3(1.7, this.niveauLac, BZ - 0.1)])
    // En aval, l'eau descend d'une marche (le rapide) : on la voit couler, même de loin.
    const a0 = this.niveauAval, a1 = a0 - (etat === 'ferme' ? 0.08 : 0.15)
    this.aval.poser([new Vector3(0, a0, BZ + 0.3), new Vector3(0, a0, RAPIDE - 0.15), new Vector3(0, a0 - 0.02, RAPIDE + 0.05), new Vector3(0, a1, RAPIDE + 0.35), new Vector3(0, a1, 16)])
    this.remous[0].o.largeur = 2 * RIV
    this.remous[0].poser([new Vector3(0, a0 + 0.01, RAPIDE - 0.05), new Vector3(0, a0 - 0.03, RAPIDE + 0.15), new Vector3(0, a1 + 0.012, RAPIDE + 0.4), new Vector3(0, a1 + 0.012, RAPIDE + 1.2)])
    ROCHERS.forEach(([x, z, r], i) => {
      const e = this.remous[i + 1], y = (z > RAPIDE ? a1 : a0) + 0.012
      e.o.largeur = r * 2.6
      e.poser([new Vector3(x, y, z - r * 1.1), new Vector3(x, y, z + r * 3)])
      e.mesh.visible = etat !== 'ferme'
    })
    this.aval.o.vitesse = etat === 'ferme' ? 0.08 : 0.4 + this.crue * 1.1
    this.lac.o.vitesse = 0.06 + this.crue * 0.5
    // La chute : par-dessus tout le barrage, ou par la passe seule ; rien quand il est fermé.
    const passe = eau === 'passe'
    const x0 = passe ? PASSE[0] + 0.12 : -RIV + 0.1, x1 = passe ? PASSE[1] - 0.12 : RIV - 0.1
    const xc = (x0 + x1) / 2, l = x1 - x0
    this.chute.mesh.visible = this.ecume.mesh.visible = etat !== 'ferme'
    this.chute.o.largeur = this.ecume.o.largeur = l
    const n = this.niveauLac, a = this.niveauAval
    // en crue, l'aval monte presque au haut du barrage : la lame qui passe par-dessus reste au-dessus de l'eau d'aval
    const crete = Math.max(haut, a + 0.05)
    this.chute.poser(passe
      ? [new Vector3(xc, n + 0.005, BZ - 0.45), new Vector3(xc, SEUIL + 0.085, BZ - 0.12), new Vector3(xc, SEUIL + 0.08, BZ + 0.36), new Vector3(xc, a + 0.01, BZ + 0.5)]
      : [new Vector3(xc, n + 0.005, BZ - 0.4), new Vector3(xc, crete + 0.02, BZ + 0.05), new Vector3(xc, crete - 0.03, BZ + 0.26), new Vector3(xc, (crete + a) / 2, BZ + 0.36), new Vector3(xc, a + 0.01, BZ + 0.42)])
    // plus la chute est haute, plus elle va vite
    this.chute.o.vitesse = 0.6 + Math.max(0, haut - a) * 2.2 + this.crue * 1.2
    this.ecume.poser([new Vector3(xc, a + 0.012, BZ + 0.4), new Vector3(xc, a + 0.012, BZ + 1.5)])
    for (const f of this.flotte) f.o.position.y = f.lac ? this.niveauLac : this.niveauAval
  }

  couler(t: number): void {
    for (const e of this.eaux) e.couler(t)
  }
}
