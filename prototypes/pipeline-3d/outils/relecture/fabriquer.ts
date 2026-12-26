// Fabrique la page de relecture (adresse et marche à suivre : README, « La page de relecture ») :
// tout ce qui se dit, se lit, s'entend et se touche dans l'histoire, rangé par tableau (histoire.ts).
// Usage, depuis prototypes/pipeline-3d : npx tsx outils/relecture/fabriquer.ts <relevés des robots> <site>
//   relevés : le dossier de jouer.sh (une voie rejouée remplace la sienne) ; site : le dossier à publier.
// Lancé par maj.sh, qui dit quoi publier.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { AVENTURE } from '../../../../src/adventure/histoire'
import { CARACTERES } from '../../../../src/adventure/histoire/caracteres'
import { MOMENTS_FETE } from '../../../../src/adventure/histoire/fete'
import { MOMENTS_HORLOGE } from '../../../../src/adventure/histoire/horloge'
import { ECRITEAUX } from '../../../../src/adventure/histoire/monde'
import { chooseVersion, VERSIONS } from '../../../../src/adventure/noyau/textes'
import { startOf } from '../../../../src/adventure/socle/palier'
import { MOMENTS_MYSTERE } from '../../../../src/adventure/histoire/mystere'
import { DEFAULT_DICTEES } from '../../../../src/data/dictees'
import { collisions } from './collisions'
import { groupes } from './defis'
import { COURRIER_DU_JEU } from '../../../../src/adventure/courrier/jeu'
import { LIEUX_SONORES } from '../../src/ambiance-lieux'
import { MASCOTTES } from '../../src/heros'
import { pourHeros } from '../../src/heros-textes'
import { CASES, CHAPITRES } from './histoire'

const require = createRequire(import.meta.url)
const RELEVES = path.resolve(process.argv[2]), SITE = path.resolve(process.argv[3])
const ICI = path.resolve('.'), VOIX = path.join(ICI, 'apercus/prologue/voix'), SONS = path.join(ICI, 'apercus/prologue/sons')
const HEROS = Object.keys(MASCOTTES)
type O = Record<string, any>
const net = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim()
/** Pour comparer un texte lu à l'écran à celui des fiches : la ponctuation et les espaces ne comptent pas. */
const plat = (s: string) => net(s).toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}']+/gu, '')
const cle = (qui: string, texte: string) => {
  let h = 0x811c9dc5
  const s = qui + '|' + texte
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(16).padStart(8, '0')
}

// ─── Les fichiers du site : des paquets, réécrits seulement s'ils changent ───
const ecrits = new Set<string>(), changes: string[] = []
function ecrire(nom: string, contenu: Buffer | string): void {
  const f = path.join(SITE, nom), b = Buffer.from(contenu as never)
  ecrits.add(nom)
  if (existsSync(f) && readFileSync(f).equals(b)) return
  mkdirSync(path.dirname(f), { recursive: true })
  writeFileSync(f, b)
  changes.push(nom)
}
class Paquets {
  private p = new Map<string, { b: Buffer[]; n: number }>()
  private ou = new Map<string, [string, number, number]>()
  /** Range un fichier dans le paquet `nom` (une seule fois) ; rend [paquet, début, longueur]. */
  poser(nom: string, fichier: string): [string, number, number] {
    const contenu = readFileSync(fichier), h = createHash('md5').update(contenu).digest('hex')
    const deja = this.ou.get(h)
    if (deja) return deja
    const p = this.p.get(nom) ?? { b: [], n: 0 }
    this.p.set(nom, p)
    const r: [string, number, number] = [nom, p.n, contenu.length]
    p.b.push(contenu); p.n += contenu.length
    this.ou.set(h, r)
    return r
  }
  finir(): void { for (const [nom, p] of this.p) ecrire(nom, Buffer.concat(p.b)) }
}
const paquets = new Paquets()

// ─── Les voix ───
const index: Record<string, O> = { plume: JSON.parse(readFileSync(`${VOIX}/index.json`, 'utf8')) }
for (const h of HEROS) index[h] = existsSync(`${VOIX}/${h}/index.json`) ? JSON.parse(readFileSync(`${VOIX}/${h}/index.json`, 'utf8')) : {}
const voix: Record<string, O> = {}
/** Les voix de Plume vont par tableau, celles des sept autres en trois parts : un paquet reste léger au téléphone. */
function voixDe(qui: string, texte: string, emotion: O | undefined, c: string): string {
  const ch = CASES.find((x) => x.id === c)!.chapitre, partie = /^(prologue|pont)$/.test(ch) ? 'debut' : /^(rive|nuit|lahaut|mystere|horloge|fete)$/.test(ch) ? 'suite' : 'a-cote'
  const id = cle(qui, texte)
  if (voix[id]) return id
  const v: O = { q: qui, t: texte }
  if (emotion) v.e = [lisible(emotion.nom).toLowerCase(), emotion.nuance].filter(Boolean).join(' : ')
  const son = (h: string, k: string) => { const e = index[h][k]; if (!e) return undefined; const f = path.join(VOIX, h === 'plume' ? '' : h, e.fichier); return existsSync(f) ? paquets.poser(`voix/${h}-${h === 'plume' ? c : partie}.mp3`, f) : undefined }
  v.a = son('plume', id)
  for (const h of HEROS) {
    const t = pourHeros(texte, h), a = son(h, cle(qui === 'plume' ? h : qui, t)), commun = t !== texte ? son('plume', cle(qui, t)) : undefined
    if (t !== texte || a) (v.h ??= {})[h] = { ...(t !== texte ? { t } : {}), ...(a ?? commun ? { a: a ?? commun } : {}), ...(a ? { sien: 1 } : {}) }
  }
  voix[id] = v
  return id
}

// ─── Les fiches, tableau par tableau ───
const caseDe = new Map<string, string>()       // moment → case
const oublies: string[] = []
/** Les trois derniers chapitres se jouent lot par lot : un moment sans case y est « à venir », il ne fait pas échouer la page. */
const A_VENIR = new Set([...MOMENTS_MYSTERE, ...MOMENTS_HORLOGE, ...MOMENTS_FETE].map((m) => m.id))
let aVenir = 0
for (const m of AVENTURE.moments) {
  const c = CASES.find((x) => x.moments?.test(m.id))
  if (c) caseDe.set(m.id, c.id); else if (A_VENIR.has(m.id)) aVenir++; else oublies.push(`moment « ${m.id} » (${m.lieu ?? 'partout'})`)
}
const textes: Record<string, O> = {}
for (const f of readdirSync('src').filter((x) => x.endsWith('.textes.ts'))) {
  textes[f.slice(0, -10)] = await import(path.join(ICI, 'src', f))
  if (!CASES.some((c) => c.textes?.some((t) => t.split('#')[0] === f.slice(0, -10)))) oublies.push(`textes « src/${f} »`)
}
const fiches: Record<string, O> = {}
for (const f of ['prologue', 'pont', 'rive-est', 'tempete', 'montagne', 'train']) fiches[f] = await import(path.join(ICI, `../../src/adventure/histoire/${f}.ts`))

const FAITS_DITS: Record<string, string> = {
  'riviere.voie=augustin': 'avec le pont d’Augustin', 'riviere.voie=firmin': 'avec le barrage de Firmin', 'riviere.voie=partagee': 'avec la passe', 'riviere.voie=aucune': 'rivière pas encore réglée',
  'tempete.bilan.riviere=protege': 'rivière protégée', 'tempete.bilan.riviere=abime': 'rivière abîmée',
}
const LIEU_DIT: Record<string, string> = { port: 'au port', boulangerie: 'à la boulangerie', riviere: 'à la rivière' }
/** Une condition des fiches en quelques mots ; '' si elle ne dit rien d'utile à qui relit. */
function quand(c: O | undefined): string {
  if (!c) return ''
  if (c.tous) { const l = c.tous.map(quand).filter(Boolean) as string[], oui = l.filter((x) => !/^(sans|sauf|si personne|pas encore) /.test(x)); return (l.length > 2 && oui.length ? oui : l).join(', ') }
  if (c.un) { const l = c.un.map(quand); return l.every(Boolean) ? l.join(' ou ') : '' }
  if (c.non) {
    const n = c.non, lieux = new Set((n.un ?? []).map((x: O) => (x.fait?.startsWith('tempete.place.') ? x.vaut : '')))
    if (n.un && lieux.size === 1 && !lieux.has('')) return `si personne ne va ${LIEU_DIT[[...lieux][0] as string]}`
    if (n.moment) return 'le jour'
    if (n.fait === 'riviere.voie') return 'rivière déjà réglée'
    const q = quand(n)
    return !q ? '' : q.startsWith('avec ') ? q.replace('avec', 'sans') : `sauf ${q}`
  }
  if (c.fait) {
    if (c.vaut === undefined) return ''
    const d = FAITS_DITS[`${c.fait}=${c.vaut}`]
    if (d) return d
    const b = /^tempete\.bilan\.(.+)$/.exec(c.fait)
    if (b) return `${lisible(b[1]).toLowerCase()} ${c.vaut === 'protege' ? 'protégé' : 'abîmé'} par la nuit`
    const p = /^tempete\.place\.(.+)$/.exec(c.fait)
    if (p) return `si ${AVENTURE.personnages.find((x) => x.id === p[1])?.nom ?? lisible(p[1])} ${c.vaut === 'aucun' ? 'est encore à la poste' : `va ${LIEU_DIT[c.vaut] ?? c.vaut}`}`
    if (c.fait === 'tempete.passee') return ''
    if (c.fait === 'bateau.conductrice') return `si ${lisible(c.vaut)} conduit`
    return ''
  }
  if (c.possede) return `avec ${AVENTURE.objets.find((o) => o.id === c.possede)?.nom ?? c.possede}`
  if (c.capacite === 'guide-dans-le-noir') return 'avec Mamie Bérénice'
  if (c.moment) return `le ${c.moment.join(' ou ')}`
  return ''
}
const NIVEAU: Record<string, string> = { P1: 'Texte court', P3: 'Texte moyen', P5: 'Texte long' }
const docs: Record<string, O> = {}
function doc(id: string, but: string, ecriture: string, l: [string, string][]): O { docs[id] = { b: but, w: ecriture, l }; return { k: 'd', id } }
/** Le texte que montre chaque longueur, s'il change de l'une à l'autre : [de quoi, texte]. */
type Longueurs = Record<string, [string, string][]>
const siChange = (v: Longueurs): Longueurs | undefined => (new Set(Object.values(v).map((x) => JSON.stringify(x))).size > 1 ? v : undefined)
/** Les écrits lus dans l'histoire et ce qui se dit autrement selon la longueur : l'onglet « Textes côte à côte ». */
const memes: string[] = [], variantes: O[] = []
function docDuDefi(id: string): O | null {
  const d = AVENTURE.defis.find((x) => x.id === id)
  if (!d) return null
  const l: [string, string][] = []
  for (const [n, v] of Object.entries(d.versions)) {
    if (v?.texte) l.push([NIVEAU[n], v.texte])
    for (const [o, t] of Object.entries(v?.parObjet ?? {})) l.push([`${NIVEAU[n]}, ${AVENTURE.objets.find((x) => x.id === o)?.nom ?? o}`, t])
  }
  // Le même texte à deux niveaux : une seule ligne.
  const vus = new Map<string, string>()
  for (const [n, t] of l) vus.set(t, vus.has(t) ? `${vus.get(t)}, ${n.toLowerCase()}` : n)
  if (!l.length && d.attendu.type !== 'un') return null
  if (d.attendu.type === 'un' || d.attendu.type === 'choisir') vus.set(d.attendu.parmi.join(' · '), 'Réponses proposées')
  const objets = [...new Set(VERSIONS.flatMap((n) => Object.keys(d.versions[n]?.parObjet ?? {})))]
  const v = siChange(Object.fromEntries(VERSIONS.map((n) => {
    // Comme le jeu : une longueur pas écrite prend la plus proche.
    const texte = (o?: string) => { const la = chooseVersion(d, n, o), x = la ? d.versions[la] : undefined; return (o === undefined ? x?.texte : x?.parObjet?.[o]) ?? '' }
    return [n, objets.length ? objets.map((o): [string, string] => [AVENTURE.objets.find((x) => x.id === o)?.nom ?? lisible(o), texte(o)]) : [['', texte()]]]
  })))
  const r = doc(id, d.but, d.consigne, [...vus].map(([t, n]) => [n, t]))
  if (v) docs[id].v = v
  else if (l.length && !memes.includes(id)) memes.push(id)
  return r
}

interface Bloc { titre: string; /** Le fichier src/<module>.textes.ts d'où il vient : les voix d'un jeu se comptent là. */ module?: string; si?: string; l: O[]; /** Un moment des fiches : il se joue ici et nulle part ailleurs. */ moment?: boolean }
const blocs = new Map<string, Bloc[]>(CASES.map((c) => [c.id, []]))
// Les noms du code n'ont pas d'accents : ceux qui servent de titres les retrouvent ici.
const ACCENTS: Record<string, string> = Object.fromEntries('arrivee fenetre/fenêtre peche/pêche repare/réparé recolle/recollé entree apres/après arrivees/arrivées general/général envoye/envoyé dabord/d’abord tournee deja/déjà pret/prêt prete/prête regle/règle ecrit/écrit ecrire/écrire ecriteau/écriteau trouve/trouvé trouves/trouvés donnee meme/même barometre/baromètre tempete/tempête berenice/Bérénice riviere/rivière prevenir/prévenir prevenus/prévenus protege/protégé abime/abîmé perchee deuxieme/deuxième enquete/enquête poeme/poème mure/mûre fermee oubliee gisele/Gisèle crete/crête reveiller/réveiller reveille/réveille reveil/réveil telescope/télescope tot/tôt hector/Hector rosalie/Rosalie anatole/Anatole milo/Milo mila/Mila perle/Perle ondine/Ondine saulet/Saulet firmin/Firmin augustin/Augustin margot/Margot lucie/Lucie pepin/Pépin chevrette/Chevrette gouters/goûters gouts/goûts gouter/goûter heros/héros piece/pièce problemes/problèmes preferee/préférée etonnes/étonnés reactions/réactions reve/rêve reves/rêves droles/drôles presentations/présentations presentation/présentation etiquettes/étiquettes dictees/dictées gagne/gagné attachees/attachées etoiles/étoiles recoit/reçoit controle/contrôle gardee/gardée boites/boîtes dechire/déchiré reverbere/réverbère bouee/bouée jetee/jetée balancoire/balançoire araignee/araignée herisson/hérisson colere/colère fierte/fierté curiosite/curiosité determination/détermination inquietude/inquiétude gene/gêne echo/écho ile/île'.split(' ').map((x) => { const [k, v] = x.split('/'); return [k, v ?? k.replace(/ee$/, 'ée')] }))
function lisible(id: string): string {
  const t = id.replace(/[.-]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase().replace(/\bl(\d)\b/g, 'la lettre $1').replace(/\b(prologue|pont)$/, (x) => (/^(arrivees|buts|relances|paroles)/i.test(id) ? '' : x)).trim()
    .replace(/[a-z]+/g, (x) => ACCENTS[x] ?? x).replace(/(^| )([ldnsc]) (?=[aeiouyéèêîh])/g, '$1$2’').replace(/^a (?=la|l’|qui|table)/, 'à ').replace(/^ou (?=aller|va)/, 'où ').replace(/ ou$/, ' où').replace(/ la haut$/, ' là-haut')
  return t[0].toUpperCase() + t.slice(1)
}
for (const m of AVENTURE.moments) {
  const id = caseDe.get(m.id)
  if (!id) continue
  // Une parole qui change avec la longueur : la fiche donne les deux dans son « temps » (src/grottes-jeu.ts, envieDeMamie).
  for (const p of m.pas as O[]) if (p.t === 'temps' && /versions? courte.*version longue/.test(p.montre)) {
    const [a, b] = [...p.montre.matchAll(/«\s*([^»]+?)\s*»/g)].map((x: string[]) => x[1])
    variantes.push({ c: id, b: 'Mamie Bérénice dit où elle veut aller', v: { P1: [['', a]], P3: [['', a]], P5: [['', b]] } })
    const relis = /salleLongue: '([^']+)'/.exec(readFileSync('src/grottes-jeu.ts', 'utf8'))?.[1]
    if (!relis) oublies.push('la parole « salleLongue » de src/grottes-jeu.ts')
    else variantes.push({ c: id, b: 'Mamie Bérénice, si l’enfant se trompe de plaque', v: { P1: [['', textes.guide.PAS_LA_SALLE.texte]], P3: [['', textes.guide.PAS_LA_SALLE.texte]], P5: [['', relis]] } })
  }
  const ch = id, l: O[] = [], vusDocs = new Set<string>()
  const poserDoc = (d?: string) => { if (!d || vusDocs.has(d)) return; vusDocs.add(d); const x = docDuDefi(d); if (x) l.push(x) }
  const dit = (qui: string, texte: string, emotion?: O, si?: string) => {
    // QUI_CASE : la même phrase, dite par chacun de ceux qui en ont une voix.
    const qui2 = qui === 'case' ? Object.keys(index.plume).filter((k) => index.plume[k].texte === texte).map((k) => index.plume[k].qui) : [qui]
    for (const q of qui2) l.push({ k: 'v', id: voixDe(q, texte, emotion, ch), ...(si ? { si } : {}) })
  }
  const debut = CASES.find((c) => c.debutDe?.[0] === m.id)
  for (const p of m.pas as O[]) {
    if (debut && p.t === 'temps' && debut.debutDe![1].test(p.montre) && l.length) blocs.get(debut.id)!.push({ titre: lisible(m.id), l: l.splice(0), moment: true })
    const si = quand(p.si)
    if (p.t === 'temps') l.push({ k: 'm', t: p.montre, ...(si ? { si } : {}) })
    if (p.t === 'dit') dit(p.qui, p.texte, p.emotion, si)
    if (p.t === 'defi') poserDoc(p.defi)
    if (p.t === 'a-ecrire') l.push({ k: 'm', t: 'À écrire : ' + p.quoi })
    if (p.t === 'choix') l.push({ k: 'b', t: p.options.map((o: O) => o.bouton) })
    if (p.t === 'geste') {
      poserDoc(p.defi)
      l.push({ k: 'g', t: `${lisible(p.geste)} : ${lisible(p.sur).replace(/^[A-ZÉÈ](?=[^ ]* )|^(?!Rosalie|Anatole|Gisèle)./, (x) => x.toLowerCase())}${p.objet ? `, avec ${AVENTURE.objets.find((o) => o.id === p.objet)?.nom ?? p.objet}` : ''}` })
      for (const i of p.issues as O[]) {
        if (i.montre) l.push({ k: 'm', t: i.montre, si: i.aide ? 'si l’enfant se trompe' : quand(i.si) || undefined })
        if (i.dit) dit(i.dit.qui, i.dit.texte, i.dit.emotion, i.aide ? 'si l’enfant se trompe' : quand(i.si))
      }
    }
  }
  // Le matin d'après la tempête : une seule phrase par lieu ; elles se lisent mieux ensemble.
  const avant = blocs.get(id)!.at(-1)
  if (l.length === 1 && /^matin-/.test(m.id.replace(/\./g, '-'))) { l[0].si = lisible(m.id).toLowerCase(); if (avant?.titre === 'Ce que chacun raconte le matin') { avant.l.push(...l); continue } }
  if (l.length) blocs.get(id)!.push({ titre: l[0].si && l.length === 1 ? 'Ce que chacun raconte le matin' : lisible(m.id), si: quand(m.si) || undefined, l, moment: true })
}
/** Toutes les répliques d'un export, dans l'ordre du fichier. */
function repliques(x: unknown, ch: string, l: O[] = [], lieu?: RegExp): O[] {
  if (Array.isArray(x)) { x.forEach((y) => repliques(y, ch, l, lieu)); return l }
  if (!x || typeof x !== 'object') return l
  const o = x as O
  if (lieu && typeof o.lieu === 'string' && !lieu.test(o.lieu)) return l
  if (typeof o.qui === 'string' && typeof o.texte === 'string') { l.push({ k: 'v', id: voixDe(o.qui, o.texte, o.emotion, ch) }); return l }
  Object.values(o).forEach((y) => repliques(y, ch, l, lieu))
  return l
}
/** Ce qui est écrit à l'écran dans un export, sans être dit : {court, long}, une table de textes, une liste. */
function ecritures(x: unknown, l: [string, string][] = [], nom = ''): [string, string][] {
  if (typeof x === 'string') { if (/[a-zà-ÿ]{2}/i.test(x) && !/^[a-z0-9.-]+$/.test(x)) l.push([nom, x]); return l }
  if (Array.isArray(x)) { x.forEach((y) => ecritures(y, l, nom)); return l }
  if (!x || typeof x !== 'object' || x instanceof RegExp) return l
  const o = x as O
  if (typeof o.qui === 'string' && typeof o.texte === 'string') return l
  for (const [k, v] of Object.entries(o)) if (!['emotion', 'id', 'qui'].includes(k)) ecritures(v, l, nom ? `${nom}, ${lisible(k).toLowerCase()}` : lisible(k))
  return l
}
const MODULES: Record<string, string> = {
  guide: 'Si l’enfant attend',
  aides: 'Après plusieurs erreurs', passages: 'Le passage', poteau: 'Au poteau et à la longue-vue', 'objets-trouves': 'Les objets trouvés', 'carte-postale': 'La carte postale', pelotes: 'Les pelotes', 'bateau-papier': 'Le bateau en papier', bateau: 'Au ponton',
  'mot-doux': 'Les mots doux', ardoise: 'L’ardoise de Suzette', gouter: 'Le goûter', theatre: 'Le théâtre', jardin: 'Le jardin des mots', reves: 'Les rêves de Lucien', facades: 'Les façades', souhaits: 'Les souhaits', reporter: 'La gazette de Margot', 'photos-capitaine': 'L’album du Capitaine', 'lino-lit': 'Lino lit', blagues: 'Les blagues de Lino', marelle: 'La marelle',
  'echo-farceur': 'L’écho farceur', copeau: 'Que dit Copeau ?', bouteilles: 'Les bouteilles à la mer', siestes: 'Les siestes du chat',
  'chef-de-halte': 'Le chef de halte', 'vide-grenier': 'Le vide-grenier', 'heure-du-bain': 'L’heure du bain', 'regler-heure': 'Régler l’heure',
  etoiles: 'Les étoiles', panneaux: 'Les pancartes', machine: 'La machine à inventions', chanson: 'La chanson de Pépin', 'chemins-dits': 'Les chemins', drole: 'Répliques drôles et présentations', attente: 'Pendant l’attente', 'fin-journee': 'La fin de journée', annexes: 'L’album de timbres', preparatifs: 'Les préparatifs de la fête', horloge: 'L’horloge détraquée', guet: 'Les cachettes du guet', 'fete-sommet': 'Le sommet de la fête',
}
for (const c of CASES) {
  const vus = new Set(blocs.get(c.id)!.flatMap((b) => b.l.map((x) => x.id)))
  for (const [mod, exp, lieu] of c.hors ?? []) {
    const x = fiches[mod][exp]
    if (!x) { oublies.push(`${mod}.${exp} n'existe plus (case ${c.id})`); continue }
    // Un même but sert à plusieurs lieux : le dernier tableau (le soir) ne reprend que ce que personne n'a pris.
    const l = repliques(x, c.id, [], lieu).filter((y) => !vus.has(y.id))
    if (l.length) blocs.get(c.id)!.push({ titre: lisible(exp), l })
    l.forEach((y) => vus.add(y.id))
  }
  for (const t of c.textes ?? []) {
    const [mod, noms] = t.split('#')
    const tout: O[] = []
    for (const [exp, x] of Object.entries(textes[mod] ?? {})) {
      if (typeof x === 'function' || (noms && !noms.split(',').includes(exp))) continue
      const l = repliques(x, c.id).filter((y) => !vus.has(y.id))
      l.forEach((y) => vus.add(y.id))
      const e = ecritures(x)
      if (e.length) {
        l.push(doc(`${mod}.${exp}`, `Écrit à l’écran : ${lisible(exp).toLowerCase()}`, '', e.map(([a, b]) => [a, b])))
        // Un passage n'a que deux textes : le moyen est le court (`VERSION === 'P5' ? long : court`, dans les pages).
        const { court, long } = x as O
        if (typeof court === 'string' && typeof long === 'string') docs[`${mod}.${exp}`].v = { P1: [['', court]], P3: [['', court]], P5: [['', long]] }
      }
      // Le nom de la liste dit quand la phrase sert (« relance », « plus tard ») : une fois, sur la première.
      if (l.length && l[0].k === 'v') l[0].si = lisible(exp).toLowerCase()
      tout.push(...l)
    }
    if (tout.length) blocs.get(c.id)!.push({ titre: MODULES[mod] ?? lisible(mod), module: mod, l: tout })
    if (!textes[mod]) oublies.push(`src/${mod}.textes.ts n'existe plus (case ${c.id})`)
  }
}
// Le courrier du jour : ses 38 lettres et petits mots, puis ce qui s'y dit.
{
  const b = blocs.get('courrier')!, nom = (id: string) => AVENTURE.personnages.find((p) => p.id === id)?.nom ?? lisible(id)
  const lieuDit = (l: string) => lisible(l.split('.').pop()!).toLowerCase()
  b.push({ titre: 'Les lettres à porter', l: COURRIER_DU_JEU.flatMap((x) => (x.sorte === 'a-porter' ? [doc(`courrier.${x.lettre.id}`, `Pour ${nom(x.pour)}`, x.ecriture ?? 'attachee', [['Lettre', x.lettre.texte]])] : [])) })
  b.push({ titre: 'Les petits mots', l: COURRIER_DU_JEU.flatMap((x) => (x.sorte === 'petit-mot' ? [doc(`courrier.${x.lettre.id}`, `Il faut toucher : ${nom(x.sur).toLowerCase()} (${lieuDit(x.ou)})${x.jour ? `, ${x.jour}` : ''}${x.quand ? `, ${x.quand.join(' ou ')}` : ''}`, x.ecriture ?? 'attachee', [['Petit mot', x.lettre.texte]])] : [])) })
  const P = await import(path.join(ICI, '../../src/adventure/courrier/jeu.textes.ts')) as O, C = await import(path.join(ICI, '../../src/adventure/courrier/colis.textes.ts')) as O
  const vus = new Set<string>(), tout: O[] = []
  for (const [exp, x] of [...Object.entries(P), ...Object.entries(C)]) {
    if (typeof x === 'function') continue
    const l = repliques(x, 'courrier').filter((y) => !vus.has(y.id))
    l.forEach((y) => vus.add(y.id))
    if (exp === 'DICTEES') { b.push({ titre: 'Les mots dictés pour les colis', l }); continue }
    if (l.length) l[0].si = lisible(exp).toLowerCase()
    tout.push(...l)
  }
  b.push({ titre: 'Ce qui se dit pendant le courrier', l: tout })
}
// Le petit train : ses répliques et ses wagons.
{
  const b = blocs.get('train')!, F = fiches.train
  const l = repliques(F.REPLIQUES, 'train')
  for (const [, v] of Object.entries(F.REPLIQUES)) if (typeof v === 'string') l.push({ k: 'v', id: voixDe('plume', v as string, undefined, 'train') })
  if (l.length) b.push({ titre: 'Ce qui se dit', l })
  b.push({ titre: 'Les wagons', l: [doc('train.wagons', 'Le mot écrit sur chaque wagon, par gare', 'imprimerie', Object.entries(F.WAGONS as O).map(([g, w]) => [lisible(g), (w as O[]).map((y) => y.mot).join(' · ')]))] })
}
// Ce qui est écrit dans les décors : l'enseigne d'un lieu, les cases, les bras d'un poteau.
for (const e of AVENTURE.elements) {
  const t = e.cases?.map((x) => x.etiquette).filter(Boolean).join(' · ')
  if (!t) continue
  const c = CASES.find((x) => x.sons?.includes(e.lieu ?? '') && ['prologue', 'pont', 'rive', 'nuit', 'lahaut', 'mystere', 'horloge', 'fete'].includes(x.chapitre) && (x.id !== 'enquete' || e.id.includes('enquete')) && (e.lieu !== 'village.poste' || x.id !== 'poste' || !/enquete|plan|nuit/.test(e.id)))
  if (c) {
    const l = blocs.get(c.id)!, b = l.find((x) => x.titre === 'Écrit dans le décor') ?? (l.push({ titre: 'Écrit dans le décor', l: [] }), l.at(-1)!)
    b.l.push(doc(`decor.${e.id}`, lisible(e.id), e.ecriture ?? 'imprimerie', [['', t]]))
  }
}
blocs.get('chemins')!.push({ titre: 'Écrit sur les enseignes et le poteau de la place', l: [doc('ecriteaux', 'Les noms des lieux', 'imprimerie', Object.entries(ECRITEAUX).map(([k, v]) => [lisible(k.split('.').pop()!), v]))] })

// Les personnages : leur nom, et la fiche de caractère qui guide leurs répliques.
blocs.get('noms')!.push({ titre: 'Tous les personnages', l: CARACTERES.map((c) => ({ k: 'n', id: c.id, t: `${c.traits.join(', ')}. ${c.parle}.` })) })

// ─── Ce que les robots ont vu ───
interface Releve { voie: string; n: number; t: number; genre: string; page: string; lieu: string; etape: string; moment?: string; qui?: string; texte: string; images: string[]; case?: string; heros: string }
const voies = readFileSync(path.join(ICI, 'outils/relecture/voies.txt'), 'utf8').trim().split('\n').map((l) => l.split('|'))
const releves: Releve[] = []
for (const [v, , h] of voies) {
  const f = path.join(RELEVES, v + '.jsonl')
  if (!existsSync(f)) { console.log('  pas encore jouée :', v); continue }
  // Un robot qui rouvre la page recommence : ses relevés restent, dans l'ordre.
  for (const l of readFileSync(f, 'utf8').trim().split('\n')) { try { const r = JSON.parse(l); releves.push({ ...r, texte: net(r.texte), heros: h || 'plume' }) } catch { /* ligne coupée */ } }
}
// Un texte vu à l'écran → la voix qui le dit.
const parTexte = new Map<string, string[]>()
const noter = (t: string, id: string) => { const k = plat(t), l = parTexte.get(k) ?? []; if (!l.includes(id)) l.push(id); parTexte.set(k, l) }
for (const [id, v] of Object.entries(voix)) { noter(v.t, id); for (const h of HEROS) if (v.h?.[h]?.t) noter(v.h[h].t, id) }
const parNom = new Map<string, string>([['plume', 'plume'], ...AVENTURE.personnages.map((p): [string, string] => [plat(p.nom), p.id]), ...CARACTERES.map((c): [string, string] => [plat((c as O).nom ?? c.id), c.id]), ...HEROS.map((h): [string, string] => [plat(MASCOTTES[h]), 'plume'])])
const casesDuTexte = new Map<string, string[]>()
for (const [c, l] of blocs) for (const b of l) if (b.moment || !/^(prologue|pont|rive|nuit|lahaut|mystere|horloge|fete)$/.test(CASES.find((x) => x.id === c)!.chapitre)) for (const x of b.l) if (x.k === 'v') casesDuTexte.set(x.id, [...(casesDuTexte.get(x.id) ?? []), c])
const PARTOUT = new Set(['chemins', 'toucher', 'attente'])
/** `large` : sans regarder l'étape. */
const seJoue = (c: (typeof CASES)[number], r: Pick<Releve, 'page' | 'lieu' | 'voie' | 'etape'>, large = false): boolean => !!c.vu?.some((v) => v.page.test(r.page) && (!v.lieu || v.lieu.test(r.lieu)) && (!v.voie || v.voie.test(r.voie)) && (large || !v.etape || v.etape.test(r.etape ?? '')))
/** La case d'un relevé : d'après la page et le lieu, sauf si sa phrase n'est dite que dans une autre case de l'histoire. */
const derniere: Record<string, string> = {}
for (const r of releves) {
  const ids = r.genre === 'dit' ? parTexte.get(plat(r.texte)) ?? [] : [], ici = CASES.find((c) => seJoue(c, r))
  const dites = [...new Set(ids.flatMap((i) => casesDuTexte.get(i) ?? []))].filter((c) => !PARTOUT.has(c) && CASES.find((x) => x.id === c)!.vu?.some((v) => v.page.test(r.page)))
  const exacte = dites.length === 1 ? dites[0] : dites.includes(ici?.id ?? '') ? ici!.id : undefined
  // Un écrit, un choix, une phrase sans fiche : là où l'on était juste avant, dans la même page et le même lieu.
  const cle2 = `${r.voie}|${r.page}|${r.lieu}`
  r.case = exacte ?? derniere[cle2] ?? ici?.id
  if (exacte) derniere[cle2] = exacte
}
const imageDe = new Map<string, [string, number, number]>()
const image = (f: string, c: string) => { let i = imageDe.get(f); if (!i) imageDe.set(f, i = paquets.poser(`images/${c}.webp`, path.join(RELEVES, 'images', f))); return i }
const existe = (f?: string) => !!f && existsSync(path.join(RELEVES, 'images', f))

// L'image de chaque réplique : prise dans la case, sinon ailleurs ; avec Plume, ou la mascotte dont c'est le passage.
for (const [c, l] of blocs) for (const qui of [CASES.find((x) => x.id === c)!.heros ?? 'plume']) for (const b of l) for (const x of b.l) {
  const memes = releves.filter((r) => existe(r.images[0]) && (x.k === 'v' ? r.genre === 'dit' && (parTexte.get(plat(r.texte)) ?? []).includes(x.id) : x.k === 'd' ? r.genre === 'ecrit' && docs[x.id].l.some(([, t]: [string, string]) => plat(t) === plat(r.texte)) : x.k === 'b' ? r.genre === 'choix' && x.t.every((t: string) => r.texte.split(' | ').some((y) => plat(y) === plat(t))) : false))
  const r = memes.find((y) => y.case === c && y.heros === qui) ?? memes.find((y) => y.case === c) ?? memes.find((y) => y.heros === qui) ?? memes[0]
  if (r) x.i = image(r.images[0], c)
  // La même réplique vue avec une autre mascotte.
  for (const h of HEROS) { const y = memes.find((z) => z.heros === h && z.case === c); if (y && y !== r) (x.ih ??= {})[h] = image(y.images[0], `${c}-${h}`) }
  if (x.k === 'v' && memes.length) x.v = [...new Set(memes.map((y) => y.voie))]
}
// Ce que les robots ont entendu là et qu'aucune fiche du tableau ne dit : relances, indices, noms des lieux.
for (const c of CASES) {
  const deja = new Set(blocs.get(c.id)!.flatMap((b) => b.l.map((x) => x.id))), l: O[] = [], choix: O[] = []
  for (const r of releves.filter((y) => y.case === c.id)) {
    if (r.genre === 'dit') {
      const qui = parNom.get(plat(r.qui ?? '')) ?? 'plume', connus = parTexte.get(plat(r.texte)) ?? []
      const id = connus.find((i) => voix[i].q === qui) ?? connus[0] ?? voixDe(qui, r.texte.replace(/'/g, '’'), undefined, c.id)
      if (!connus.length) noter(r.texte, id)
      // Une bulle sans un mot (« … ! … ! ») n'est pas une voix.
      if (deja.has(id) || !/\p{L}/u.test(r.texte)) continue
      deja.add(id)
      // Entendue seulement avec une autre mascotte que Plume : c'est elle qui la dit, quelle que soit celle qu'on relit.
      const seule = releves.some((y) => y.genre === 'dit' && y.heros === 'plume' && plat(y.texte) === plat(r.texte)) ? undefined : r.heros
      l.push({ k: 'v', id, v: [r.voie], ...(seule ? { h: seule } : {}), ...(existe(r.images[0]) ? { i: image(r.images[0], c.id) } : {}) })
    } else if (r.genre === 'choix') {
      const t = r.texte.split(' | ')
      if (choix.some((x) => x.t.join() === t.join()) || choix.length > 11) continue
      choix.push({ k: 'b', t, ...(existe(r.images[0]) ? { i: image(r.images[0], c.id) } : {}) })
    }
  }
  if (l.length) blocs.get(c.id)!.push({ titre: 'Dit aussi ici', si: 'relances, indices, noms des lieux', l })
  if (choix.length) blocs.get(c.id)!.push({ titre: 'Boutons proposés', l: choix })
}

// Le dernier tableau de la tournée ramasse les buts qu'aucun autre ne dit : ceux que les robots ont entendus ailleurs n'y restent pas.
for (const b of blocs.get('soir')!) if (/^Buts/.test(b.titre)) {
  b.titre = 'Autres buts de la tournée'
  b.l = b.l.filter((x) => { const la = releves.filter((r) => r.genre === 'dit' && (parTexte.get(plat(r.texte)) ?? []).includes(x.id)); return !la.length || la.some((r) => r.case === 'soir') })
}

// ─── Les vues de la caméra : une fois chaque cadrage ───
/** Une case et une mascotte, « case|mascotte » → ses images. Les tableaux de tous montrent Plume ; un passage, sa mascotte. */
const parCase = new Map<string, string[]>()
for (const c of CASES) for (const h of ['plume', ...HEROS]) {
  const l = [...new Set(releves.filter((r) => r.case === c.id && r.heros === h && r.genre !== 'farce').flatMap((r) => r.images))].filter(existe)
  if (l.length) parCase.set(`${c.id}|${h}`, l)
}
const tmp = `/tmp/relecture-${process.pid}`
const demander = (l: [string, string][]): O => { writeFileSync(tmp + '.json', JSON.stringify(l)); execFileSync('python3', [path.join(ICI, 'outils/relecture/images.py'), tmp + '.json', tmp + '.sortie.json']); return JSON.parse(readFileSync(tmp + '.sortie.json', 'utf8')) }
const abs = (f: string) => path.join(RELEVES, 'images', f)
const empreintes = demander([...parCase.values()].flat().map((f) => [abs(f), 'vue']))
const cameras = new Map<string, O[]>()
for (const [k, l] of parCase) {
  const [c, h] = k.split('|')
  const gardees: { h: number[]; f: string }[] = []
  for (const f of l) {
    const e = empreintes[abs(f)].hash as number[], moyenne = e.reduce((a, b) => a + b, 0) / e.length
    if (moyenne < 14) continue           // le noir d'un fondu
    if (gardees.some((g) => g.h.reduce((s, v, i) => s + Math.abs(v - e[i]), 0) / e.length < 9)) continue
    gardees.push({ h: e, f })
  }
  cameras.set(k, gardees.slice(0, h === 'plume' ? 16 : 8).map((g) => ({ i: image(g.f, h === 'plume' ? c : `${c}-${h}`), f: g.f })))
}
for (const c of CASES) {
  const autre = [c.heros, ...HEROS].map((h) => cameras.get(`${c.id}|${h}`)).find((l) => l?.length)
  cameras.set(c.id, (c.heros ? undefined : cameras.get(`${c.id}|plume`)) ?? autre ?? cameras.get(`${c.id}|plume`) ?? [])
  // Une réplique du tableau redite ailleurs n'en montre pas le lieu : dès qu'une image vient du tableau lui-même, elle passe seule.
  const ici = c.vu ? cameras.get(c.id)!.filter((g) => releves.some((r) => r.images.includes(g.f) && seJoue(c, r))) : []
  if (ici.length) cameras.set(c.id, ici)
}
const sansImage = CASES.filter((c) => !cameras.get(c.id)!.length)
for (const c of sansImage) {           // un tableau que les robots ne montrent pas à part : les images de ses propres répliques
  const l = [...new Set(blocs.get(c.id)!.flatMap((b) => b.l).filter((x) => x.i).map((x) => x.i as [string, number, number]))].slice(0, 8)
  cameras.set(c.id, l.map((i) => ({ i, f: [...imageDe].find(([, x]) => x === i)![0] })))
}
/** L'image du chemin : une réplique dite sur place plutôt qu'un papier lu de près, et pas la toute première (la caméra arrive). */
const affiche = new Map(CASES.map((c) => {
  const l = cameras.get(c.id)!, bonnes = l.filter((g) => releves.some((r) => r.images[0] === g.f && r.genre === 'dit' && seJoue(c, r)))
  const heure = (g?: O) => releves.find((r) => r.images[0] === g?.f)?.moment, deux = heure(bonnes[1]) === heure(bonnes[0]) ? bonnes[1] : undefined
  return [c.id, (deux ?? bonnes[0] ?? l[1] ?? l[0])?.f as string | undefined]
}))
const vignettes = demander([...affiche.values()].filter((f): f is string => !!f).map((f) => [abs(f), 'vignette']))

// ─── Les animations au toucher ───
const FARCES_DITES: Record<string, string> = { ricochet: 'fait des ricochets', filer: 'file se cacher', balancer: 'se balance', nuage: 'fait un nuage', glisser: 'glisse', clignoter: 'clignote', gicler: 'gicle', bourdonner: 'bourdonne', battant: 's’ouvre et se ferme', refermer: 'se referme', basculer: 'bascule', plouf: 'plonge', trou: 'sort et rentre', tourner: 'tourne', sautiller: 'sautille', culbute: 'fait une culbute', envoler: 's’envole', vaciller: 'vacille', retourner: 'se retourne', emporter: 's’envole au vent', claquer: 'claque', fuite: 'fuit', peche: 'pêche', piquer: 'pique du bec', sautEau: 'saute hors de l’eau', tomber: 'tombe', rebondir: 'rebondit', rentrer: 'rentre dans sa coquille', secouer: 'se secoue', ploc: 'fait ploc', luire: 's’allume', culEnLair: 'plonge la tête', cubes: 's’empilent', toupie: 'tourne', diable: 'sort comme un diable', araignee: 'descend de son fil', 'chauve-souris': 's’envole' }
const farcesTs = readFileSync('src/farces.ts', 'utf8')
const farces = new Map<string, O[]>()
for (const c of CASES) farces.set(c.id, (c.farces ?? []).flatMap((f) => {
  const j = JSON.parse(readFileSync(`scene/${f}.decor.json`, 'utf8')) as O
  return ((j.farces ?? []) as O[]).map((x) => {
    const r = releves.filter((y) => y.genre === 'farce' && y.texte === x.id && y.images.filter(existe).length > 2)
    // Le même nom sert dans plusieurs lieux (crabe) : le relevé doit venir d'une page de ce tableau.
    const ici = r.find((y) => y.case === c.id) ?? r.find((y) => c.vu?.some((v) => v.page.test(y.page) && (!v.lieu || v.lieu.test(y.lieu))))
    const son = x.son ?? new RegExp(`['"]?${x.anim}['"]?: \\{[^}]*son: '([\\w-]+)'`).exec(farcesTs)?.[1]
    return { id: `${f}/${x.id}`, n: lisible(x.id), a: FARCES_DITES[x.anim] ?? x.anim, ...(son ? { s: son } : {}), ...(ici ? { i: ici.images.filter(existe).map((g) => image(g, `farces-${c.chapitre}`)) } : {}) }
  })
}))

// ─── Les sons ───
const NOMS_SONS: Record<string, string> = { port: 'Le port', mer: 'La mer', riviere: 'La rivière', ruisseau: 'Le ruisseau, la fontaine', vent: 'Le vent', feu: 'Le four, le feu', pendule: 'La pendule', grotte: 'La grotte', glisse: 'La glisse de la luge', grillon: 'Le grillon', pluie: 'La pluie', hurlement: 'Le vent de la tempête', crue: 'La rivière en crue', 'musique-arrivee': 'Musique de l’arrivée', 'musique-traversee': 'Musique de la traversée', 'musique-soir': 'Musique de fin de journée', 'musique-tempete': 'Musique de la tempête', 'musique-luge': 'Musique de la luge', 'musique-vol': 'Musique du vol', 'flute-pepin': 'La flûte de Pépin', accoste: 'Le bateau accoste', ailes: 'Les ailes', saut: 'Un saut', rafale: 'Le coup de vent' }
const sonsLa = new Set(readdirSync(SONS).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)))
for (const s of sonsLa) ecrire(`sons/${s}.mp3`, readFileSync(path.join(SONS, s + '.mp3')))
// Quelques petits bruits tirent au hasard : on garde ceux d'avant tant que leur code n'a pas changé.
const petits = path.join(RELEVES, 'petits-bruits'), recette = createHash('md5').update(farcesTs.slice(farcesTs.indexOf('function note('), farcesTs.indexOf('/** Joue un petit bruit'))).digest('hex')
if (!existsSync(path.join(petits, recette))) { await require('./petits-bruits.cjs')(petits); writeFileSync(path.join(petits, recette), '') }
const bruits: Record<string, [string, number, number]> = Object.fromEntries(readdirSync(petits).filter((f) => f.endsWith('.mp3')).sort().map((f) => [f.slice(0, -4), paquets.poser('sons/petits-bruits.mp3', path.join(petits, f))]))
const nomSon = (s: string) => NOMS_SONS[s] ?? lisible(s.replace(/-(\d)$/, ' $1'))
function sonsDe(c: (typeof CASES)[number]): O[] {
  const l: O[] = []
  for (const cleLieu of c.sons ?? []) {
    const s = LIEUX_SONORES[cleLieu]
    if (!s) { oublies.push(`son du lieu « ${cleLieu} » (case ${c.id})`); continue }
    for (const [n, v] of Object.entries(s.fond)) if (!l.some((x) => x.f === n)) l.push({ f: n, n: nomSon(n), g: 'Ambiance', v })
    for (const x of s.semis ?? []) for (const n of x.noms) if (!l.some((y) => y.f === n)) l.push({ f: n, n: nomSon(n), g: 'De temps en temps', v: x.volume ?? 0.3 })
  }
  for (const n of c.musiques ?? []) { if (!sonsLa.has(n)) oublies.push(`son « ${n} » (case ${c.id})`); l.push({ f: n, n: nomSon(n), g: /^musique|^flute/.test(n) ? 'Musique' : 'Bruitage', v: 0.5 }) }
  return l
}

// ─── La page ───
const tousLesBlocs = [...blocs.values()].flat().flatMap((b) => b.l)
const donnees = {
  commit: execFileSync('git', ['log', '-1', '--format=%h', '--', 'src', '../../src/adventure', 'apercus/prologue', 'scene']).toString().trim(),
  fait: new Date().toISOString(),
  etoile: process.env.ETOILE ?? execFileSync('git', ['log', '-1', '--format=%H', '--', 'apercus/prologue']).toString().trim(),
  mascottes: ['plume', ...HEROS].map((h) => ({ id: h, n: MASCOTTES[h] ?? 'Plume', taux: Number(new RegExp(`VOIX_HEROS.*\\b${h}: ([\\d.]+)`).exec(readFileSync('src/voix.ts', 'utf8'))?.[1] ?? 1) })),
  noms: Object.fromEntries([...AVENTURE.personnages.map((p) => [p.id, p.nom]), ...CARACTERES.map((c) => [c.id, (c as O).nom ?? lisible(c.id)]), ['plume', 'Plume']]),
  chapitres: CHAPITRES,
  cases: CASES.map((c) => ({
    id: c.id, ch: c.chapitre, titre: c.titre, resume: c.resume, essai: c.essai, heros: c.heros, tronc: c.tronc, suites: c.suites ?? [],
    vues: cameras.get(c.id)!.map(({ i }) => i), vuesDe: Object.fromEntries(HEROS.filter((h) => h !== c.heros && cameras.get(`${c.id}|${h}`)?.length).map((h) => [h, cameras.get(`${c.id}|${h}`)!.map(({ i }) => i)])), vignette: vignettes[abs(affiche.get(c.id) ?? '')]?.vignette,
    blocs: blocs.get(c.id)!.filter((b) => b.l.length).map(({ titre, si, module, l }) => ({ titre, si, module, l })), sons: sonsDe(c), farces: farces.get(c.id),
  })),
  jeux: groupes((id) => AVENTURE.personnages.find((p) => p.id === id)?.nom ?? lisible(id), (d, m) => DEFAULT_DICTEES.find((x) => x.id === d)?.words.find((w) => w.id === m)?.text ?? m),
  voix, docs, bruits, memes, variantes, seuils: { P3: startOf('P3'), P5: startOf('P5') },
  collisions: collisions(path.join(RELEVES, 'collisions'), voies, { cases: CASES, seJoue: seJoue as never, heros: HEROS, lisible, oiseau: (id) => /chouette|hibou|duc|mouette|héron|hirondelle|moineau|oiseau/i.test(AVENTURE.personnages.find((p) => p.id === id)?.espece ?? ''), nom: (id) => (id === 'plume' ? 'Plume' : AVENTURE.personnages.find((p) => p.id === id)?.nom ?? lisible(id)), poser: (nom, f) => paquets.poser(nom, f) }),
}
for (const g of donnees.jeux) for (const d of g.l) if (!CASES.some((c) => c.id === d.tableau)) oublies.push(`défi « ${d.titre} » → tableau « ${d.tableau} »`); else if (d.module && !blocs.get(d.tableau)!.some((b) => b.module === d.module)) oublies.push(`défi « ${d.titre} » : le tableau « ${d.tableau} » n'a pas les textes « ${d.module} »`)
for (const c of CASES) for (const s of c.suites ?? []) if (!CASES.some((x) => x.id === s.vers)) oublies.push(`flèche ${c.id} → ${s.vers}`)
if (aVenir) console.log(`${aVenir} moments des derniers chapitres sont encore sans case (à venir)`)
if (oublies.length) { console.error('Rien n’est écrit : à ranger dans outils/relecture/histoire.ts\n  ' + oublies.join('\n  ')); process.exit(1) }
paquets.finir()
ecrire('donnees.json', JSON.stringify(donnees))
for (const f of ['index.html']) ecrire(f, readFileSync(path.join(ICI, 'outils/relecture/page.html')))
for (const f of readdirSync(SITE, { recursive: true, withFileTypes: true })) { const n = path.relative(SITE, path.join(f.parentPath, f.name)); if (f.isFile() && !ecrits.has(n)) { rmSync(path.join(SITE, n)); changes.push('- ' + n) } }
for (const f of [tmp + '.json', tmp + '.sortie.json']) rmSync(f, { recursive: true, force: true })
const v = Object.values(voix)
console.log(`${CASES.length} tableaux, ${v.length} répliques (${v.filter((x) => !x.a).length} sans voix enregistrée), ${Object.keys(docs).length} écrits, ${tousLesBlocs.filter((x) => x.k === 'v' && !x.i).length} répliques sans image, ${[...farces.values()].flat().length} animations (${[...farces.values()].flat().filter((x) => x.i).length} filmées)`)
{ const n = CASES.filter((c) => blocs.get(c.id)!.some((b) => b.l.some((x) => x.k === 'v' && !voix[x.id].a))).length; console.log(`voix de synthèse : encore dans ${n} tableaux`) }
console.log(`sans image de caméra : ${CASES.filter((c) => !cameras.get(c.id)!.length).map((c) => c.id).join(', ') || 'aucun'}`)
console.log(`${changes.length} fichiers réécrits dans ${SITE}`)
