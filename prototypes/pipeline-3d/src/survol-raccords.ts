// Les raccords entre les lieux (carte à survoler, src/survol.ts) : ce que chaque décor MONTRE au loin, et le côté par où l'on
// en SORT, comparés à la vraie place des choses sur l'île. Tout se calcule depuis les fichiers du jeu : un décor corrigé, et
// l'écart disparaît d'ici tout seul. Pas de three : essayé par src/survol.test.ts.
import { LAC } from './murmures-relief'
import { riviereX as riviereGrottes, SOMMET as SOMMET_GROTTES } from './grottes-relief'
import { riviereX as riviereHalte } from './halte-relief'
import { CHEMINS, PHARE } from './ile-plan'
import { centre, SOMMET } from './riviere-relief'
import { AU_LOIN, DECORS, parId, surIle, type EntreeDecor, type P2 } from './survol-lieux'

const FICHIERS = import.meta.glob('../scene/{place,rue,quai,ponton,jardin,riviere-ouest,train,berge,hutte,grottes-entree,halte,plage,murmures,observatoire,alpage,sentier,sommet}.decor.json', { import: 'default', eager: true }) as Record<string, { decor?: EntreeDecor[] }>
const TABLEAUX = import.meta.glob('../scene/{quai,ponton,plage,hutte}.json', { import: 'default', eager: true }) as Record<string, { meubles?: EntreeDecor[] }>
const LIEUX_JEU = import.meta.glob('../scene/{place,rue,quai,ponton,berge,hutte,grottes-entree,halte,lisiere,plage,murmures,observatoire,alpage,sentier,sommet}.lieu.json', { import: 'default', eager: true }) as Record<string, { touchables?: { vers?: string; chemin?: P2[] }[] }>

/** Tout ce que les fichiers d'un décor posent. */
export const entrees = (fichiers: string[]): EntreeDecor[] => fichiers.flatMap((f) => [...(FICHIERS[`../scene/${f}.json`]?.decor ?? []), ...(TABLEAUX[`../scene/${f}.json`]?.meubles ?? [])])

/** L'angle (degrés) entre deux directions, et le cap d'une direction en mots (le nord est vers -z). */
const angle = (a: P2, b: P2): number => { const d = Math.abs(Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])) * 180 / Math.PI; return d > 180 ? 360 - d : d }
const VENTS = ["à l'est", 'au sud-est', 'au sud', 'au sud-ouest', "à l'ouest", 'au nord-ouest', 'au nord', 'au nord-est']
export const vent = ([x, z]: P2): string => VENTS[(Math.round(Math.atan2(z, x) / (Math.PI / 4)) + 8) % 8]
const moins = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]]
const long = (a: P2): number => Math.hypot(...a)

export interface Vu { decor: string; quoi: string; depuis: P2; montre: P2; vrai: P2; angle: number; loinMontre: number; loinVrai: number; grave: boolean }
const vu = (decor: string, quoi: string, depuis: P2, montre: P2, vrai: P2): Vu => {
  const m = moins(montre, depuis), v = moins(vrai, depuis), a = angle(m, v), lm = long(m), lv = long(v)
  // de loin, l'enfant voit surtout le CÔTÉ ; la distance compte quand elle va du simple au double (un phare qu'on touche presque)
  return { decor, quoi, depuis, montre, vrai, angle: a, loinMontre: lm, loinVrai: lv, grave: a > 25 || lm > 2 * lv || lv > 2 * lm }
}
const VRAIS: Record<string, [string, () => P2]> = {
  halte_lanterne: ['la Grande Lanterne', () => [SOMMET.x, SOMMET.z]],
  quai_phare: ['le phare', () => [PHARE.x, PHARE.z]],
  halte_observatoire: ["l'observatoire", () => parId('observatoire').en],
  halte_alpage: ["la ferme de l'alpage", () => surIle(parId('alpage'), [-4, -3.4])],
}
/** Ce que chaque décor montre au loin. */
export function vus(): Vu[] {
  const l: Vu[] = []
  for (const d of DECORS) for (const e of entrees(d.fichiers)) {
    if (!AU_LOIN.test(e.objet) || !VRAIS[e.objet] || !e.en || e.scene === 'mer') continue
    const [quoi, ou] = VRAIS[e.objet]
    l.push(vu(d.id, quoi, d.en, surIle(d, e.en), ou()))
  }
  // Mirabou, vu du pont (une toile au bout du chemin) : le milieu de la vraie rue
  for (const e of entrees(parId('rive-ouest').fichiers)) if (e.objet === 'riviere_village') l.push(vu('rive-ouest', 'le village', [0, 0], e.en!, surIle(parId('rue'), [0, 0])))
  const g = parId('grottes'), h = parId('halte'), m = parId('murmures')
  l.push(vu('grottes', 'la Grande Lanterne', g.en, surIle(g, [SOMMET_GROTTES.x, SOMMET_GROTTES.z]), [SOMMET.x, SOMMET.z]))
  // la rivière, au plus près
  l.push(vu('grottes', 'la rivière du moulin', g.en, surIle(g, [riviereGrottes(0), 0]), [centre(g.en[1]), g.en[1]]))
  l.push(vu('halte', 'la rivière du moulin', h.en, surIle(h, [riviereHalte(0), 0]), [centre(0), 0]))
  l.push(vu('murmures', 'le lac du barrage', m.en, surIle(m, [LAC.x, LAC.z]), parId('hutte').en))
  return l
}

/** Où l'on arrive, sur l'île, quand on va `vers` un lieu du jeu. */
const ARRIVEES: Record<string, () => P2> = {
  'village.place': () => parId('place').en,
  'village.rue-de-mirabou': () => surIle(parId('rue'), [0, 0]),
  'port.quai': () => parId('quai').en,
  'port.ponton': () => parId('ponton').en,
  'riviere.rive-ouest': () => [-6.5, 1.5],
  'riviere.rive-est': () => surIle(parId('halte'), [1, 0]),
  'riviere.berge-aux-saules': () => [-4, 11.8],
  'riviere.hutte': () => surIle(parId('hutte'), [-4.4, 0]),
  'grottes.entree': () => parId('grottes').en,
  'foret.lisiere': () => surIle(parId('halte'), [14, -2.8]),
  'foret.plage-est': () => parId('plage').en,
  'foret.murmures': () => surIle(parId('murmures'), [1.5, 13]),
  'montagne.observatoire': () => parId('observatoire').en,
  'montagne.alpage': () => parId('alpage').en,
  'montagne.sentier': () => [62, -90.5],
  'montagne.sommet': () => parId('sommet').en,
}
export interface SortieVue { decor: string; lieu: string; vers: string; depuis: P2; bout: P2; vrai: P2; angle: number; grave: boolean }
/** Par où l'on sort de chaque lieu, et où est vraiment le lieu suivant. */
export function sortiesVues(): SortieVue[] {
  const l: SortieVue[] = []
  for (const [chemin, f] of Object.entries(LIEUX_JEU)) {
    const nom = chemin.slice('../scene/'.length, -'.lieu.json'.length)
    const d = DECORS.find((x) => x.id === { 'grottes-entree': 'grottes', lisiere: 'halte' }[nom]) ?? DECORS.find((x) => x.id === nom)
    if (!d) continue
    for (const t of f.touchables ?? []) {
      if (!t.vers || !ARRIVEES[t.vers] || !t.chemin || t.chemin.length < 2) continue
      const depuis = surIle(d, t.chemin[0]), bout = surIle(d, t.chemin[t.chemin.length - 1]), vrai = nom === 'quai' && t.vers === 'village.place' ? CHEMINS.port[1] : ARRIVEES[t.vers]()       // (du quai, on monte à la place par la route, à l'ouest)
      const a = angle(moins(bout, depuis), moins(vrai, depuis))
      l.push({ decor: d.id, lieu: nom, vers: t.vers, depuis, bout, vrai, angle: a, grave: a > 75 })
    }
  }
  return l
}

/** Les mêmes objets, dans le plan de l'île et dans le vrai décor : de combien ils se ratent (m). */
export function memesObjets(batiments: { o: string; en: P2 }[]): { decor: string; objet: string; plan: P2; vrai: P2; ecart: number }[] {
  const l = []
  for (const d of DECORS) for (const e of entrees(d.fichiers)) {
    if (!e.en || AU_LOIN.test(e.objet) || long(e.en) > 59) continue
    const plan = batiments.filter((b) => b.o === e.objet)
    if (plan.length !== 1) continue
    const vrai = surIle(d, e.en)
    l.push({ decor: d.id, objet: e.objet, plan: plan[0].en, vrai, ecart: long(moins(vrai, plan[0].en)) })
  }
  // la gare au bout de la rue (décor de la rue) et la gare du petit train : la même gare, dans deux décors
  const gare = (id: string, o: string) => { const d = parId(id), e = entrees(d.fichiers).find((x) => x.objet === o); return e?.en && surIle(d, e.en) }
  const a = gare('rue', 'train_gare'), b = gare('train', 'train_gare')
  if (a && b) l.push({ decor: 'rue', objet: 'gare_de_la_rue', plan: b, vrai: a, ecart: long(moins(a, b)) })
  return l
}
