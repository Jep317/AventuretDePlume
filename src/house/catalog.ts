/**
 * Boutique de la maison des compagnons : chaque meuble a plusieurs modèles, chaque modèle
 * plusieurs couleurs. Le modèle et la couleur d'origine (`def`) sont donnés.
 *
 * Prix (en gemmes) : le premier achat d'un modèle coûte son `price` ; une autre couleur d'un
 * modèle déjà acheté (ou du modèle d'origine) coûte HOUSE_COLOR_PRICE.
 *
 * Sauvegarde : `houseOwned` (clés « meuble:modèle:couleur » achetées) et `houseChosen`
 * (meuble → « modèle:couleur »). Ne jamais changer un `id` : il est dans les sauvegardes.
 */

export interface Pal {
  id: string
  /** Prononcé : « le canapé nuage rose ». */
  word: string
  /** Couleur principale, plus foncée, plus claire. */
  main: string
  dark: string
  light: string
}

export interface Model {
  id: string
  name: string
  price: number
  colors: Pal[]
}

export interface Furniture {
  id: FurnitureId
  /** Avec l'article : « le canapé ». */
  name: string
  /** Pièce, pour ranger la boutique. */
  place: 'dehors' | 'jardin' | 'étage' | 'rez-de-chaussée'
  /** Cadre de la vignette dans le repère de la maison (x, y, largeur, hauteur). */
  box: [number, number, number, number]
  /** Modèle et couleur donnés au départ : « modèle:couleur ». */
  def: string
  models: Model[]
}

export type FurnitureId =
  | 'walls'
  | 'roof'
  | 'tree'
  | 'swing'
  | 'pond'
  | 'bed'
  | 'armchair'
  | 'wp-bedroom'
  | 'wp-playroom'
  | 'sofa'
  | 'fireplace'
  | 'wp-living'
  | 'table'
  | 'stove'
  | 'wp-kitchen'

export const HOUSE_COLOR_PRICE = 6

const P = (id: string, word: string, main: string, dark: string, light: string): Pal => ({ id, word, main, dark, light })

/* Couleurs de tissu, de peinture, de bois… réutilisées par plusieurs meubles */
const C = {
  bleu: P('bleu', 'bleu', '#6FA8E8', '#4F86C6', '#9CC4F2'),
  rose: P('rose', 'rose', '#F28AB2', '#D9668F', '#F8B8D0'),
  vert: P('vert', 'vert', '#7CC35A', '#5A9E3E', '#A6DA8A'),
  jaune: P('jaune', 'jaune', '#F7C948', '#E0A82E', '#FBE08A'),
  violet: P('violet', 'violet', '#B79CF0', '#9C86E0', '#D3C4F7'),
  orange: P('orange', 'orange', '#F39C4A', '#D9823A', '#F7BE84'),
  rouge: P('rouge', 'rouge', '#EE6B6B', '#C94B4B', '#F59C9C'),
  blanc: P('blanc', 'blanc', '#F7F3EC', '#DCD3C4', '#FFFFFF'),
  menthe: P('menthe', 'menthe', '#8FD3C1', '#62B5A0', '#B9E6DA'),
  creme: P('creme', 'crème', '#F4ECDD', '#D9CDB7', '#FFF8EC'),
  noir: P('noir', 'noir', '#4A4A55', '#2D2D36', '#6E6E7A'),
  boisClair: P('bois-clair', 'bois clair', '#E2B47E', '#C98F55', '#F0CFA4'),
  boisFonce: P('bois-fonce', 'bois foncé', '#A8703F', '#7F5230', '#C98F55'),
  gris: P('gris', 'gris', '#BBA894', '#9E8C78', '#CDBBA6'),
  beige: P('beige', 'beige', '#E3D3B5', '#C7B38F', '#F0E4CC'),
  ocre: P('ocre', 'ocre', '#D9A15A', '#B07A38', '#E8BE84'),
  lilas: P('lilas', 'lilas', '#ECE3FA', '#D9CCF3', '#F6F1FD'),
}

/** Papiers peints : la couleur `main` est le fond, `dark` le motif. */
const WP = {
  rose: P('rose', 'rose', '#F9E1E8', '#F3C7D4', '#FDF0F4'),
  vert: P('vert', 'vert', '#E2F1D6', '#D3E9C2', '#EFF8E8'),
  jaune: P('jaune', 'jaune', '#FCEBCF', '#F2D6A8', '#FFF5E4'),
  bleu: P('bleu', 'bleu', '#DCEBF6', '#C5DCEE', '#EEF5FB'),
  lilas: P('lilas', 'lilas', '#ECE3FA', '#D9CCF3', '#F6F1FD'),
}
const WP_COLORS = [WP.rose, WP.vert, WP.jaune, WP.bleu, WP.lilas]
const wallpaperModels = (): Model[] => [
  { id: 'uni', name: 'uni', price: 6, colors: WP_COLORS },
  { id: 'pois', name: 'à pois', price: 10, colors: WP_COLORS },
  { id: 'rayures', name: 'à rayures', price: 10, colors: WP_COLORS },
  { id: 'feuilles', name: 'à feuilles', price: 10, colors: WP_COLORS },
  { id: 'etoiles', name: 'à étoiles', price: 12, colors: WP_COLORS },
]

export const FURNITURE: Furniture[] = [
  {
    id: 'walls',
    name: 'la couleur de la maison',
    place: 'dehors',
    box: [320, 280, 800, 580],
    def: 'peinture:bois',
    models: [
      {
        id: 'peinture',
        name: 'peinture',
        price: 0,
        colors: [
          P('bois', 'bois', '#8A6A50', '#6E5440', '#A88468'),
          P('bleu', 'bleu', '#5F8FC0', '#4A76A6', '#86ACD4'),
          P('rose', 'rose', '#D07A98', '#B05F7C', '#E3A1B8'),
          P('vert', 'vert', '#6FA36B', '#548A51', '#94C08F'),
          P('jaune', 'jaune', '#D9A63A', '#B88824', '#E8C26E'),
        ],
      },
    ],
  },
  {
    id: 'roof',
    name: 'le toit',
    place: 'dehors',
    box: [290, 60, 850, 280],
    def: 'tuiles:rouge',
    models: [
      { id: 'tuiles', name: 'en tuiles', price: 20, colors: [P('rouge', 'rouge', '#D9603A', '#A8402A', '#E57048'), P('vert', 'vert', '#5FA06A', '#457E50', '#7CB886'), P('violet', 'violet', '#8E74C9', '#6E56A8', '#A892DA')] },
      { id: 'ardoise', name: 'en ardoise', price: 20, colors: [P('bleu', 'bleu', '#5C6F8C', '#45556E', '#7C8EAA'), P('gris', 'gris', '#7B8794', '#5F6A76', '#9AA6B3')] },
      { id: 'chaume', name: 'en chaume', price: 25, colors: [P('blond', 'blond', '#E3B95A', '#C49A3E', '#F0D38E')] },
    ],
  },
  {
    id: 'tree',
    name: 'l’arbre',
    place: 'jardin',
    box: [-10, 150, 360, 700],
    def: 'pommier:rouge',
    models: [
      { id: 'pommier', name: 'pommier', price: 20, colors: [P('rouge', 'aux pommes rouges', '#EE5A5A', '#C94B4B', '#F59C9C'), P('jaune', 'aux pommes jaunes', '#F7C948', '#E0A82E', '#FBE08A')] },
      { id: 'cerisier', name: 'cerisier en fleurs', price: 25, colors: [P('rose', 'rose', '#F8B8D0', '#F28AB2', '#FDE0EA'), P('blanc', 'blanc', '#FFFFFF', '#F3E6EC', '#FFFFFF')] },
      { id: 'sapin', name: 'sapin', price: 25, colors: [P('vert', 'vert', '#4E9A5A', '#3A7A46', '#6DB36A'), P('noel', 'de Noël', '#4E9A5A', '#3A7A46', '#EE6B6B')] },
    ],
  },
  {
    id: 'swing',
    name: 'la balançoire',
    place: 'jardin',
    box: [150, 440, 200, 360],
    def: 'planche:bois',
    models: [
      { id: 'planche', name: 'à planche', price: 20, colors: [P('bois', 'en bois', '#C98F55', '#A8703F', '#E2B47E'), C.rouge, C.bleu] },
      { id: 'pneu', name: 'pneu', price: 25, colors: [C.noir, C.jaune, C.vert] },
      { id: 'nacelle', name: 'nacelle', price: 25, colors: [P('osier', 'en osier', '#D9A15A', '#B07A38', '#E8BE84'), C.rose] },
    ],
  },
  {
    id: 'pond',
    name: 'le bassin',
    place: 'jardin',
    box: [700, 930, 420, 160],
    def: 'nenuphars:gris',
    models: [
      { id: 'nenuphars', name: 'aux nénuphars', price: 20, colors: [C.gris, C.beige] },
      { id: 'fontaine', name: 'à fontaine', price: 30, colors: [C.gris, C.beige] },
      { id: 'canards', name: 'aux canards', price: 30, colors: [C.jaune, C.blanc] },
    ],
  },
  {
    id: 'bed',
    name: 'le lit',
    place: 'étage',
    box: [340, 410, 230, 160],
    def: 'bois:violet',
    models: [
      { id: 'bois', name: 'en bois', price: 25, colors: [C.violet, C.bleu, C.rose, C.vert, C.jaune] },
      { id: 'bateau', name: 'bateau', price: 30, colors: [C.bleu, C.rouge, C.vert] },
      { id: 'cabane', name: 'cabane', price: 30, colors: [C.boisClair, C.blanc, C.rose] },
    ],
  },
  {
    id: 'armchair',
    name: 'le fauteuil',
    place: 'étage',
    box: [550, 410, 150, 160],
    def: 'oreilles:orange',
    models: [
      { id: 'oreilles', name: 'à oreilles', price: 20, colors: [C.orange, C.bleu, C.vert, C.rose] },
      { id: 'pouf', name: 'pouf géant', price: 20, colors: [C.rouge, C.jaune, C.violet, C.menthe] },
    ],
  },
  { id: 'wp-bedroom', name: 'le papier peint de la chambre', place: 'étage', box: [348, 312, 342, 244], def: 'pois:rose', models: wallpaperModels() },
  { id: 'wp-playroom', name: 'le papier peint de la salle de jeux', place: 'étage', box: [770, 312, 312, 244], def: 'rayures:vert', models: wallpaperModels() },
  {
    id: 'sofa',
    name: 'le canapé',
    place: 'rez-de-chaussée',
    box: [335, 680, 240, 150],
    def: 'classique:bleu',
    models: [
      { id: 'classique', name: 'à coussins', price: 25, colors: [C.bleu, C.rose, C.vert, C.jaune, C.violet] },
      { id: 'nuage', name: 'nuage', price: 30, colors: [C.blanc, C.rose, C.bleu] },
      { id: 'banquette', name: 'banquette en bois', price: 25, colors: [C.rouge, C.vert, C.bleu] },
    ],
  },
  {
    id: 'fireplace',
    name: 'la cheminée',
    place: 'rez-de-chaussée',
    box: [570, 620, 140, 210],
    def: 'pierre:gris',
    models: [
      { id: 'pierre', name: 'en pierre', price: 30, colors: [C.gris, C.beige] },
      { id: 'briques', name: 'en briques', price: 30, colors: [P('rouge', 'rouges', '#C9653D', '#A44E2E', '#DB8460'), C.ocre] },
      { id: 'poele', name: 'poêle à bois', price: 30, colors: [C.noir, C.vert, C.bleu] },
    ],
  },
  { id: 'wp-living', name: 'le papier peint du salon', place: 'rez-de-chaussée', box: [348, 574, 342, 252], def: 'feuilles:jaune', models: wallpaperModels() },
  {
    id: 'table',
    name: 'la table',
    place: 'rez-de-chaussée',
    box: [780, 700, 170, 130],
    def: 'nappe:rouge',
    models: [
      { id: 'nappe', name: 'à nappe', price: 25, colors: [C.rouge, C.bleu, C.vert, C.jaune] },
      { id: 'ronde', name: 'ronde', price: 25, colors: [C.boisClair, C.blanc, C.boisFonce] },
    ],
  },
  {
    id: 'stove',
    name: 'la cuisinière',
    place: 'rez-de-chaussée',
    box: [980, 640, 110, 190],
    def: 'retro:creme',
    models: [
      { id: 'retro', name: 'rétro', price: 25, colors: [C.creme, C.menthe, C.rose, C.bleu] },
      { id: 'four', name: 'four à bois', price: 30, colors: [C.noir, C.rouge] },
    ],
  },
  { id: 'wp-kitchen', name: 'le papier peint de la cuisine', place: 'rez-de-chaussée', box: [770, 574, 312, 252], def: 'uni:bleu', models: wallpaperModels() },
]

export const FURNITURE_BY_ID = Object.fromEntries(FURNITURE.map((f) => [f.id, f])) as Record<FurnitureId, Furniture>

export interface Choice {
  model: Model
  color: Pal
}

export function parseChoice(f: Furniture, v: string | undefined): Choice | null {
  if (!v) return null
  const [m, c] = v.split(':')
  const model = f.models.find((x) => x.id === m)
  const color = model?.colors.find((x) => x.id === c)
  return model && color ? { model, color } : null
}

/** Modèle et couleur choisis pour chaque meuble (ceux d'origine sinon). */
export type Deco = Record<FurnitureId, Choice>

export function decoOf(chosen: Partial<Record<string, string>>): Deco {
  const out = {} as Deco
  for (const f of FURNITURE) out[f.id] = parseChoice(f, chosen[f.id]) ?? parseChoice(f, f.def)!
  return out
}

export const houseKey = (f: FurnitureId, model: string, color: string) => `${f}:${model}:${color}`

/** Ce qui est à l'enfant : le modèle et la couleur d'origine, et ce qu'il a acheté. */
export function ownsHouse(owned: string[], f: Furniture, model: string, color: string) {
  return f.def === `${model}:${color}` || owned.includes(houseKey(f.id, model, color))
}

/** Prix d'un modèle dans une couleur (0 si déjà à l'enfant). */
export function housePrice(owned: string[], f: Furniture, model: Model, color: Pal) {
  if (ownsHouse(owned, f, model.id, color.id)) return 0
  const hasModel = f.def.startsWith(`${model.id}:`) || model.colors.some((c) => owned.includes(houseKey(f.id, model.id, c.id)))
  return hasModel ? HOUSE_COLOR_PRICE : model.price
}

export function isHouseKey(k: unknown): k is string {
  if (typeof k !== 'string') return false
  const [f, m, c] = k.split(':')
  const furn = FURNITURE_BY_ID[f as FurnitureId]
  return !!furn && !!parseChoice(furn, `${m}:${c}`)
}
