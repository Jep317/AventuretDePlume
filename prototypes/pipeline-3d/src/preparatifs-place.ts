// La place du village, le jour des préparatifs (lot JF1, 24/12), PILOTÉE par preparatifs.html : le gâteau de Rosalie, les
// caisses, la charrette (avec le pont) ou les castors, leur brancard et leur chaise ; les lumières de la Lanterne sur la table
// du Capitaine. Plume prend une caisse (`prendre`), l'enfant touche le chargement, elle l'y pose (`charger`, src/porter.ts).
// Tout prêt, Barnabé monte (`installer`). La page du moteur décide ce qui se touche et ce qui est choisi.
// Personnages : Plume, Barnabé et le Capitaine entiers ; tous les autres légers (src/foule.ts).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Color, Fog, Vector3, type DirectionalLight, type Object3D } from 'three'
import { separerArbres } from './arbres'
import { Camera } from './camera'
import { ajouter, lire, placer, type Decor } from './decor'
import { ecrire as ecriteaux } from './ecriteaux'
import { Bocal, eclats, rouler } from './fete-objets'
import { Foule } from './foule'
import { ecrire } from './lire'
import { LieuPilote, type Place } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import type { Cote, Personnage } from './personnage'
import { monterVie } from './place-vie'
import { chargerPolices } from './polices'
import { PorterPoser } from './porter'
import { octets, rendu } from './rendu'
import { detailsDuSol } from './sol-village'
import { RUE_DANS_PLACE, surIle } from './survol-lieux'
import { lointainDuVillage, PORTEE } from './village-lointain'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Vivant } from './vie'
import PLACE from '../scene/place.decor.json'
import LIEU from '../scene/place.lieu.json'
import RUE from '../scene/rue.decor.json'
import TEXTES from '../scene/fete.textes.json'
import './page.css'
import './gestes-pont.css'

const GLB = { ...import.meta.glob(['../modele/{plume,barnabe,capitaine}/{plume,barnabe,capitaine}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{place,rue,village,auberge}_*.glb', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre,train_gare,boulangerie,table_basse,poste_fauteuil,poste_tabouret,fete_charrette,fete_roue,fete_chaise_porteurs,fete_brancard,fete_gateau,fete_lentille,fete_miroir,fete_lucioles,fete_guirlande_eclats}.glb', '../modele/objets/fete_caisse_*.glb'], { query: '?inline', import: 'default', eager: true }),
  ...import.meta.glob('../modele/{rosalie,gisele,firmin,copeau,brindille,augustin,mila,milo,lola,leo}/{rosalie,gisele,firmin,copeau,brindille,augustin,mila,milo,lola,leo}.glb', { query: '?leger', import: 'default', eager: true }) } as Record<string, string>
const PNG = { ...import.meta.glob(['../modele/{plume,barnabe,capitaine}/{plume,barnabe,capitaine}.png', '../modele/barnabe/platre.png', '../modele/objets/{place,rue,village,auberge}_*.png', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre,train_gare,boulangerie,table_basse,poste_fauteuil,poste_tabouret,fete_charrette,fete_roue,fete_chaise_porteurs,fete_brancard,fete_gateau,fete_lentille,fete_miroir,fete_lucioles,fete_guirlande_eclats}.png', '../modele/objets/fete_caisse_*.png'], { query: '?inline', import: 'default', eager: true }),
  ...import.meta.glob('../modele/{rosalie,gisele,firmin,copeau,brindille,augustin,mila,milo,lola,leo}/{rosalie,gisele,firmin,copeau,brindille,augustin,mila,milo,lola,leo}.png', { query: '?leger', import: 'default', eager: true }) } as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,barnabe,capitaine,rosalie,gisele,firmin,copeau,brindille,augustin,mila,milo,lola,leo}/{plume,barnabe,capitaine,rosalie,gisele,firmin,copeau,brindille,augustin,mila,milo,lola,leo}.json', '../modele/barnabe/platre.json', '../modele/objets/{place,rue,village,auberge}_*.json', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre,train_gare,boulangerie,table_basse,poste_fauteuil,poste_tabouret,fete_charrette,fete_roue,fete_chaise_porteurs,fete_brancard,fete_gateau,fete_lentille,fete_miroir,fete_lucioles,fete_guirlande_eclats}.json', '../modele/objets/fete_caisse_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolices({ Andika: andika })

// ─── La place, et ce qu'on y a apporté ───
const LUM = { x: -2.2, z: 1.55, taille: 1.6 }, HAUT = 0.34 * LUM.taille
const CHAR = { x: 1.55, z: 1.15 }, CIVIERE = { x: 1.95, z: 1.35 }, CHAISE = { x: 2.3, z: 0.15 }, GATEAU = { x: 3.55, z: -0.75 }
const FAUTEUIL = { x: -0.55, z: 0.45, lacet: 0.35 }
/** Le tabouret devant le fauteuil, comme à la poste (scene/tri.json). */
const devantLui = (de: number, cote: number): [number, number] => { const { x, z, lacet: l } = FAUTEUIL; return [x + de * Math.sin(l) + cote * Math.cos(l), z + de * Math.cos(l) - cote * Math.sin(l)] }
const LUMIERES = ['lentille', 'miroir', 'lucioles'] as const
const CAISSES = { vaisselle: 'vaisselle', musique: 'instruments', decorations: 'decorations' } as const
type Caisse = keyof typeof CAISSES
const PAR_TERRE: Record<Caisse, [number, number]> = { vaisselle: [-1.05, 1.75], musique: [-0.5, 1.85], decorations: [0.05, 1.75] }
/** Entre la poste et l'auberge, la rue et la gare au bout : ses sols et ses maisons (scene/rue.decor.json), pour le regard seulement. */
const rueAuFond = lire(RUE).filter((d) => /^(rue_sol|rue_gare_sol|train_gare)$/.test(d.objet) || (/^rue_maison_[abc]$/.test(d.objet) && d.en[1] === -2.3))
  .map((d): Decor => ({ objet: d.objet, en: surIle(RUE_DANS_PLACE, d.en), lacet: (d.lacet ?? 0) + RUE_DANS_PLACE.lacet }))
const DECOR: Decor[] = [
  ...lire(PLACE), ...rueAuFond,
  { id: 'fauteuil', objet: 'poste_fauteuil', en: [FAUTEUIL.x, FAUTEUIL.z], lacet: FAUTEUIL.lacet },
  { id: 'tabouret', objet: 'poste_tabouret', en: devantLui(0.395, -0.105) },
  { id: 'table', objet: 'table_basse', en: [LUM.x, LUM.z], echelle: LUM.taille },
  ...LUMIERES.map((l, k): Decor => ({ id: l, objet: `fete_${l}`, en: [LUM.x + (k - 1) * 0.36, LUM.z + 0.02], y: HAUT })),
  { id: 'eclats', objet: 'fete_guirlande_eclats', en: [LUM.x, LUM.z + 0.35], y: HAUT - 0.02 },
  { id: 'table.gateau', objet: 'table_basse', en: [GATEAU.x, GATEAU.z], echelle: 1.5 },
  { id: 'gateau', objet: 'fete_gateau', en: [GATEAU.x, GATEAU.z], y: 0.51 },
  { id: 'charrette', objet: 'fete_charrette', en: [CHAR.x, CHAR.z] },
  ...[0, 1, 2, 3].map((k): Decor => ({ id: `roue.${k}`, objet: 'fete_roue', en: [0, 0] })),
  { id: 'brancard', objet: 'fete_brancard', en: [CIVIERE.x, CIVIERE.z] },
  { id: 'chaise', objet: 'fete_chaise_porteurs', en: [CHAISE.x, CHAISE.z], lacet: Math.PI / 2 },
]
const ATTENTE: Place = [0.75, 2.05, -0.35]
/** Les légers : où ils sont, selon qui monte les provisions (`avec` : sans, toujours là). */
const LEGERS: { id: string; en: Place; avec?: 'charrette' | 'castors' | 'deux' | 'eclats' }[] = [
  { id: 'rosalie', en: [GATEAU.x - 0.05, GATEAU.z - 0.62, -0.25] },
  { id: 'mila', en: [-3.25, 0.55, 0.7] }, { id: 'milo', en: [-3.5, 1.15, 0.95] },
  { id: 'gisele', en: [LUM.x - 0.05, LUM.z - 0.8, 0.25], avec: 'eclats' },
  { id: 'augustin', en: [CHAR.x + 1.95, CHAR.z + 0.1, -1.2], avec: 'charrette' },
  { id: 'lola', en: [CHAR.x + 0.55, CHAR.z - 0.95, -0.3], avec: 'charrette' }, { id: 'leo', en: [CHAR.x - 0.1, CHAR.z - 1.0, 0.2], avec: 'charrette' },
  { id: 'firmin', en: [CHAISE.x + 1.14, CHAISE.z, Math.PI / 2], avec: 'castors' }, { id: 'copeau', en: [CHAISE.x - 0.86, CHAISE.z, Math.PI / 2], avec: 'castors' },
  { id: 'brindille', en: [CIVIERE.x + 1.35, CIVIERE.z + 0.15, -0.9], avec: 'castors' },
]
const DEF = {
  nom: 'Les préparatifs, sur la place', jeu: 0.002, meubles: [],
  objets: (Object.keys(CAISSES) as Caisse[]).map((c) => ({ id: `caisse.${c}`, objet: `fete_caisse_${CAISSES[c]}`, en: PAR_TERRE[c] })),
  personnages: [
    { id: 'plume', modele: 'plume', en: [ATTENTE[0], ATTENTE[1]], lacet: ATTENTE[2] },
    { id: 'barnabe', modele: 'barnabe', porte: ['platre'], sur: 'fauteuil', place: 'assis', pieds: { R: 'tabouret' } },
    { id: 'capitaine', modele: 'capitaine', en: [LUM.x + 0.95, LUM.z - 0.42], lacet: 0.1 },
    ...LEGERS.map((p) => ({ id: p.id, modele: p.id, en: [p.en[0], p.en[1]], lacet: p.en[2] })),
  ],
} as unknown as DefTableau
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 32, 75)
R.camera.far = PORTEE
R.camera.updateProjectionMatrix()
R.monde.traverse((o: Object3D) => {
  const l = o as DirectionalLight
  if (!l.isDirectionalLight || !l.castShadow) return
  Object.assign(l.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6, near: 1, far: 30 })
  l.shadow.camera.updateProjectionMatrix()
  l.position.set(-6, 9, 6)
  l.target.position.set(0, 0, 0)
  R.monde.add(l.target)
})
const T = await Tableau.monter(ajouter(DEF, DECOR), res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
R.monde.add(detailsDuSol('place')!, lointainDuVillage('place'))
separerArbres(R.monde)
const M = (id: string) => T.meubles.get(id) ?? T.objets.get(id)!
ecriteaux(R.renderer, (id) => T.meubles.get(id))
for (const c of Object.keys(CAISSES) as Caisse[]) ecrire(R.renderer, M(`caisse.${c}`), 'nom', TEXTES.caisses[CAISSES[c]], { matiere: 'papier', ecriture: 'imprimerie' }, 1, Object.values(TEXTES.caisses))
rouler(M('charrette'), [0, 1, 2, 3].map((k) => M(`roue.${k}`)), 0)
const guirlande = eclats([M('eclats')], R.monde), bocal = new Bocal(M('lucioles'))
guirlande.force = 0.5
bocal.force = 0.7
R.monde.add(guirlande.o)
const vieDuVillage = monterVie(poses)

// ─── Les gens ───
const P = (id: string) => T.persos.get(id)!
const plume = P('plume'), barnabe = P('barnabe')
const foule = new Foule(R.monde, LEGERS.map(({ id }, k) => ({ b: P(id), vie: new Vivant(P(id), { graine: 21 + k * 3, calme: 6 }), premier: false, regard: new Vector3(0.3, 0.8, 1.6), humeur: { content: 0.7 } })))
/** Les deux mains d'un porteur sous les bras de la chaise (le banc des objets de la fête, src/fete.ts). */
function tenirLaChaise(b: Personnage, nom: string): void {
  for (const c of ['L', 'R'] as Cote[]) {
    const prise = M('chaise').priseMonde(`${nom}.${c}`).centre, s = c === 'L' ? 1 : -1
    b.poserMain(c, b.duMonde(prise).add(new Vector3(0, -b.fiche.mains[c].demiEpaisseur, 0)), b.repereMain(new Vector3(0, 0, 1), new Vector3(0, 1, 0)), new Vector3(s * 0.6, 0.3, -0.5))
    b.fermer(c, { doigts: b.fiche.mains[c].chaine.map(() => 0.75), pouce: 0.5 })
  }
}

const cam = new Camera(R)
const VUES: Record<string, number[]> = {
  large: [0.3, 3.3, 9.1, 0.3, 0.55, 0.3],
  lumieres: [-1.85, 1.6, 4.5, -1.95, 0.7, 1.2],
  charger: [0.75, 2.2, 6.6, 0.75, 0.45, 1.1],
  barnabe: [1.9, 1.7, 5.4, 1.5, 0.75, 0.8],
}
// Un écran moins large (ordinateur, tablette) recule : la table des lumières et Augustin restent dans l'image.
const large = () => { VUES.large = innerWidth / innerHeight < 2 ? [0.12, 3.5, 10, 0.12, 0.5, 0.3] : [0.3, 3.3, 9.1, 0.3, 0.55, 0.3] }
large()
addEventListener('resize', large)
const DECL = LIEU as unknown as DeclLieu
const provisions = { castors: false, partagee: false }
const chargement = () => (provisions.castors ? 'brancard' : 'charrette')
/** Ce qui se touche pour charger, puis pour partir : la charrette et ses roues, ou le brancard. */
const charge = () => (provisions.castors ? ['brancard'] : ['charrette', ...[0, 1, 2, 3].map((k) => `roue.${k}`)])
const L = new LieuPilote({
  R, cam, plume, sol: () => 0, M,
  lieu: { ...DECL, plume: ATTENTE, touchables: [] },
  choses: {
    ...Object.fromEntries(LUMIERES.map((l) => [`lumiere.${l}`, { objets: [l], repere: false }])), lumieres: { objets: [...LUMIERES], repere: false },
    ...Object.fromEntries((Object.keys(CAISSES) as Caisse[]).map((c) => [`caisse.${c}`, { objets: [`caisse.${c}`], repere: false }])),
    chargement: { objets: charge(), repere: false },
  },
  vues: VUES, autres: { barnabe, capitaine: P('capitaine') }, image: monde,
})
cam.poser(VUES.large)
L.poser(ATTENTE)

// ─── Les caisses ───
/** Où va chaque caisse, dans l'ordre où on les charge (repère du chargement) ; à la charrette, elle passe par l'ouverture puis glisse. */
const AU_FOND: [number, number][] = [[0.7, -0.2], [0.7, 0.2], [0.29, 0.02]]
const chargees: Caisse[] = []
const glisses: { o: Object3D; de: Vector3; a: Vector3; t: number; tenir: () => void }[] = []
const sauts = new Map<string, number>()
let porte: { g: PorterPoser; c: Caisse; t: number } | null = null
/** La place de la caisse de rang `k`, dans le monde. */
function placeDuRang(k: number): Vector3 {
  if (provisions.castors) return M('brancard').emplacement(`place.${2 - k}`).pos
  return new Vector3(AU_FOND[k][0], M('charrette').emplacement('charger').pos.y, AU_FOND[k][1]).add(new Vector3(CHAR.x, 0, CHAR.z))
}
function jouerAnim(g: PorterPoser, de: number, a: number): Promise<void> {
  let t = de
  return new Promise((tenir) => {
    L.menerEtToucher = false
    L.mener = (dt) => {
      t = Math.min(a, t + dt)
      g.jouer(t)
      if (t < a) return
      if (a < g.duree) { L.mener = () => void g.jouer(a); L.menerEtToucher = true } else { L.mener = null; L.lacet = plume.racine.rotation.y }
      tenir()
    }
  })
}

let horloge = 0
function monde(t: number, dt: number): void {
  horloge = t
  vieDuVillage.image(t)
  guirlande.avancer(t)
  bocal.avancer(t)
  foule.image(t, dt)
  if (provisions.castors) { tenirLaChaise(P('firmin'), 'avant'); tenirLaChaise(P('copeau'), 'arriere') }
  for (const g of [...glisses]) {
    g.t = Math.min(1, g.t + dt / 0.55)
    g.o.position.lerpVectors(g.de, g.a, g.t * g.t * (3 - 2 * g.t))
    if (g.t >= 1) { glisses.splice(glisses.indexOf(g), 1); g.tenir() }
  }
  for (const [l, depuis] of sauts) {
    const k = (t - depuis) / 0.9
    M(l).racine.position.y = HAUT + (k < 1 ? 0.22 * Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) : 0)
    if (k >= 1) sauts.delete(l)
  }
}
L.demarrer()

function asseoirBarnabe(ou: 'fauteuil' | 'depart'): void {
  const d = T.def.personnages.find((p) => p.id === 'barnabe')!, siege = ou === 'fauteuil' ? 'fauteuil' : provisions.castors ? 'chaise' : 'charrette'
  Object.assign(d, { sur: siege, place: ou === 'fauteuil' ? 'assis' : 'barnabe', pieds: { R: ou === 'fauteuil' ? 'tabouret' : siege } })
  T.placer('barnabe', 0)
}
/** Un fondu au blanc très court, le temps que quelqu'un change de place. */
async function fondu(faire: () => void): Promise<void> {
  const v = document.createElement('div')
  Object.assign(v.style, { position: 'fixed', inset: '0', background: '#F4EAD6', opacity: '0', transition: 'opacity .35s', zIndex: '4', pointerEvents: 'none' })
  document.body.append(v)
  void v.offsetWidth
  v.style.opacity = '1'
  await new Promise((r) => setTimeout(r, 380))
  faire()
  await new Promise((r) => setTimeout(r, 120))
  v.style.opacity = '0'
  setTimeout(() => v.remove(), 450)
}
let installe = false
function installer(): void {
  installe = true
  asseoirBarnabe('depart')
  M('fauteuil').racine.visible = M('tabouret').racine.visible = false
}

L.piloter({
  regler(e) {
    provisions.castors = e.provisions === 'castors'
    provisions.partagee = e.provisions === 'deux-familles'
    const la = (id: string, oui: boolean) => { M(id).racine.visible = oui }
    la('charrette', !provisions.castors)
    la('brancard', provisions.castors)
    la('chaise', provisions.castors)
    la('miroir', !!e.miroir)
    la('lucioles', !!e.lucioles)
    la('eclats', !!e.eclats)
    guirlande.o.visible = !!e.eclats
    L.o.choses.chargement = { objets: charge(), repere: false }
    for (const p of LEGERS) P(p.id).racine.visible = !p.avec || (p.avec === 'eclats' ? !!e.eclats : p.avec === 'castors' ? provisions.castors : !provisions.castors)
    if (provisions.partagee) { const b = P('firmin'); b.racine.visible = true; b.racine.position.set(CHAR.x + 2.05, 0, CHAR.z - 0.45); b.racine.rotation.y = -1.1 }
    for (const c of (e.chargees as Caisse[] | undefined) ?? []) {
      if (chargees.includes(c)) continue
      M(`caisse.${c}`).position.copy(placeDuRang(chargees.length))
      chargees.push(c)
    }
    if (e.installe && !installe) installer()
  },
  async arriver() { L.poser(ATTENTE); await L.attendre(0.5) },
  toucher(ids: string[]) {
    void L.voir(ids.every((i) => i.startsWith('lumiere')) ? 'lumieres' : ids.every((i) => i === 'chargement') && !installe ? 'charger' : ids[0] === 'chargement' ? 'barnabe' : 'large', 1.4)
    return L.toucher(ids, false)
  },
  cesser: () => L.cesser(),
  async temps(montre) {
    if (montre.startsWith('sur la place')) { void L.voir('large', 1.6); await L.attendre(3.0); void L.voir('lumieres', 1.6) }
    else if (montre.startsWith('à côté de la lentille') || montre.startsWith('la flûte de Pépin') || montre.startsWith('Gisèle a enfilé')) {
      sauts.set(montre.startsWith('à côté') ? 'miroir' : montre.startsWith('la flûte') ? 'lucioles' : 'lentille', horloge)
      if (montre.startsWith('Gisèle')) { sauts.clear(); void foule.membres.find((m) => m.b === P('gisele'))?.vie.jouer('montrerR') }
      await L.attendre(1.9)
    } else if (montre.startsWith('Augustin et Firmin')) { void L.voir('barnabe', 1.4); foule.ensemble('joie'); await L.attendre(2.2) }
    else await L.attendre(1.0)
  },
  /** Plume va à la caisse et la prend ; elle attend, la caisse dans les ailes. */
  async prendre(c: Caisse) {
    void L.voir('charger', 1.4)
    const [x, z] = PAR_TERRE[c]
    await L.allerA([x, z + 0.46, Math.PI])
    plume.racine.position.set(x, 0, z + 0.46)
    plume.racine.rotation.y = Math.PI
    const k = chargees.length, m = chargement()
    T.def.geste = { qui: 'plume', fait: 'porter-poser', objet: `caisse.${c}`, main: 'L', dans: m, fente: provisions.castors ? `place.${2 - k}` : 'charger', par: [[x + 0.3, 2.45], [provisions.castors ? 1.2 : 1.1, 2.4]] }
    const g = new PorterPoser(T)
    porte = { g, c, t: g.T.leve }
    await jouerAnim(g, 0, g.T.leve)
  },
  /** … puis elle la porte au chargement et l'y pose ; à la charrette, la caisse glisse à sa place. */
  async charger() {
    const { g, c } = porte!
    porte = null
    await jouerAnim(g, g.T.leve, g.duree)
    const k = chargees.length, o = M(`caisse.${c}`).racine
    chargees.push(c)
    void foule.ensemble('applaudir', { poids: 0.8 })
    void L.vies.get(plume)!.jouer('joie', 0.7)
    if (!provisions.castors) await new Promise<void>((tenir) => glisses.push({ o, de: o.position.clone(), a: placeDuRang(k), t: 0, tenir }))
    void L.allerA(ATTENTE)
  },
  /** La lumière choisie fait un petit bond. */
  choisie(l: string) { sauts.set(l, horloge) },
  async installer() { void L.voir('barnabe', 1.2); await L.attendre(0.6); await fondu(installer); void L.vies.get(barnabe)!.jouer('hmpf'); await L.attendre(0.6) },
  /** On part : tout le monde salue, l'œil se lève vers la montagne. */
  async partirTous() { foule.ensemble('saluer', { retard: 0.6 }); void L.vies.get(plume)!.jouer('saluer'); await L.voir([1.2, 2.6, 7.6, 1.6, 2.2, -4], 2.4) },
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, chargees: [...chargees], porte: porte?.c ?? null, installe }),
  essai: { voir: (vue: string | number[]) => cam.poser(typeof vue === 'string' ? VUES[vue] : vue) },
})
