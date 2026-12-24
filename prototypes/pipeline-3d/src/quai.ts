// Les objets du quai du port (scene/quai.json), posés : le décor, les caisses, le bateau des loutres
// (sans les loutres : seule Margot est autorisée, et elle vit dans son propre fil), la lettre violette
// posée sur une caisse. Plume est là pour l'échelle. Pas encore de geste : c'est l'atelier qu'on regarde.
// Le texte de la lettre vient des fiches de l'histoire (défi lettre-violette-1) ; il est écrit par le jeu
// sur l'étiquette vierge que l'atelier a déclarée (fiche.etiquettes, « texte »).
import { BoxGeometry, CapsuleGeometry, Color, Fog, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three'
import { HISTOIRE as H } from '../../../src/adventure/ecran/partie'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { ECRITURE_DE_BERENICE, ENCRE_DE_BERENICE } from '../../../src/adventure/histoire/gardiens'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { plaque, poser } from './etiquette'
import { POLICES } from './lire'
import { octets, rendu } from './rendu'
import { Releve, Tableau, type DefTableau, type Ressources } from './tableau'
import { separerArbres } from './arbres'
import { ajouter as ajouterDecor, animer as animerDecor, lire as lireDecor, placer as placerDecor } from './decor'
import { Lanterne } from './lanterne'
import { Meteo, TEMPS } from './meteo'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette,lettre,grenier_lanterne}.glb', '../modele/objets/{quai,ile}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette,lettre,grenier_lanterne}.png', '../modele/objets/{quai,ile}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette,lettre,grenier_lanterne}.json', '../modele/objets/{quai,ile}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DEF = (await import('../scene/quai.json')).default as unknown as DefTableau
// Le décor autour de la zone de jeu (scene/quai.decor.json) : des meubles de plus, jamais surveillés
// (aucun volume de contrôle). Ceux marqués « scene: mer » sont pour l'ouverture en mer.
const DECOR = lireDecor((await import('../scene/quai.decor.json')).default)
const avant = DEF.meubles.length
DEF.meubles = ajouterDecor(DEF, DECOR).meubles
// Au bout du quai, la lettre prise dans le grand filet (tableau T5) : le filet déclare où (fiche.accroches).
DEF.objets = [...DEF.objets, { id: 'lettre_filet', objet: 'lettre', en: [0, 0] }, { id: 'lanterne', objet: 'grenier_lanterne', en: [0, 0] }]
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const f = new FontFace(POLICES[ECRITURE_DE_BERENICE], octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

// ─── Le rendu : dehors, le ciel et la mer (le quai apporte son sol) ──────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 20, 75)          // le lointain (phare, îlots, voiliers) est entre 13 et 45 m
R.camera.far = 150
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 40
const T = await Tableau.monter(DEF, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const decors = placerDecor(T, DECOR)
separerArbres(R.monde)          // aucun arbre dans un autre
const quaiSeul = [...T.meubles.values()].slice(0, avant)
const plume = T.persos.get('plume')!
const bateau = T.meubles.get('bateau')!
const lettre = T.objets.get('lettre')!

// ─── Le temps qu'il fait (src/meteo.ts, lot TA) : #temps=nuit, tempete, matin… ; la lanterne de Plume la nuit ─────
const meteo = new Meteo(R, { cap: -0.5 })
meteo.plierDecor(decors)
const lanterne = new Lanterne(T.objets.get('lanterne')!)
lanterne.porter(plume)
R.monde.add(lanterne.lumiere.lumiere)
meteo.regler((params.get('temps') ?? 'jour') as 'jour', true)
let tAvant = 0

// ─── Le bout du quai : la lettre accrochée au filet, à la place que le filet déclare ─────────────
const filet = decors.find((x) => x.d.objet === 'quai_filet_lettre')!.o
const acc = filet.fiche.accroches!.find((a) => a.nom === 'lettre')!
const lettreFilet = T.objets.get('lettre_filet')!
{
  // La lettre est à plat (dessus +y, haut de l'enveloppe vers -z) : son dessus va sur la normale, son haut sur « haut ».
  const n = new Vector3(...acc.normale).normalize(), h = new Vector3(...acc.haut).normalize()
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(h.clone().cross(n), n, h.clone().negate()))
  filet.racine.updateMatrixWorld(true)
  lettreFilet.racine.position.copy(new Vector3(...acc.centre).applyMatrix4(filet.racine.matrixWorld))
  lettreFilet.racine.quaternion.copy(filet.racine.getWorldQuaternion(new Quaternion()).multiply(q))
}

// ─── La lettre : le texte du défi, écrit par le jeu sur l'étiquette « texte » ───────────────────
const defi = indexOf(H).defis.get('lettre-violette-1')!
const VERSIONS = (['P1', 'P3', 'P5'] as const).filter((v) => defi.versions[v]?.texte)
let version = Math.max(0, VERSIONS.indexOf((params.get('version') ?? 'P1') as 'P1'))
let ecrit: Mesh | null = null
function ecrire(): void {
  if (ecrit) lettre.racine.remove(ecrit)
  const e = lettre.fiche.etiquettes!.find((x) => x.nom === 'texte')!
  const v = VERSIONS[version]
  const texte = defi.versions[v]!.texte!
  ecrit = poser(plaque(R.renderer, texte, POLICES[ECRITURE_DE_BERENICE], e.largeur, e.hauteur, ENCRE_DE_BERENICE, null, 6), e)
  lettre.racine.add(ecrit)
  $('#texte').textContent = `Texte ${v}`
}

// ─── Les volumes surveillés, pour qui veut voir dessous ──────────────────────────────────────────
const releve = new Releve(T)
const volumes = new Group()
volumes.visible = false
R.monde.add(volumes)
const verre = (c: string) => new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false })
const tampon = new Float32Array(releve.taille)
const _a = new Vector3(), _b = new Vector3(), _y = new Vector3(0, 1, 0)
const formes = releve.desc.map((d) => {
  const m = d.k === 'e' ? new Mesh(new SphereGeometry(1, 16, 10), verre(d.genre === 'objet' ? '#D0462F' : '#2F6FD0')) : d.k === 'c' ? new Mesh(new CapsuleGeometry(1, 1, 4, 10), verre('#2FA36B')) : new Mesh(new BoxGeometry(2, 2, 2), verre('#8A6A3A'))
  volumes.add(m)
  return m
})
function montrerVolumes(): void {
  releve.ecrire(tampon)
  releve.desc.forEach((d, i) => {
    const o = i * 10, m = formes[i]
    if (d.k === 'c') {
      _a.set(tampon[o], tampon[o + 1], tampon[o + 2])
      _b.set(tampon[o + 3], tampon[o + 4], tampon[o + 5])
      m.geometry.dispose()
      m.geometry = new CapsuleGeometry(tampon[o + 6], _a.distanceTo(_b), 4, 10)
      m.position.copy(_a).add(_b).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(_y, _b.sub(_a).normalize())
    } else {
      m.position.set(tampon[o], tampon[o + 1], tampon[o + 2])
      m.quaternion.set(tampon[o + 3], tampon[o + 4], tampon[o + 5], tampon[o + 6])
      m.scale.set(tampon[o + 7], tampon[o + 8], tampon[o + 9])
    }
  })
}

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string]> = {
  large: [[0.2, 2.9, 6.2, 0.0, 0.0, -1.2], 'Le quai du port : tout le décor, la mer et le lointain'],
  jeu: [[0.5, 1.9, 3.2, -0.15, 0.0, -0.85], 'La zone de jeu, cadrée comme le tableau de l\'arrivée'],
  gauche: [[-0.9, 1.1, 2.0, -2.0, 0.25, -0.2], 'Le coin du pêcheur : cabane, filet, casiers, tonneaux'],
  droite: [[1.3, 1.4, 3.2, 3.0, 0.4, -0.9], 'Vers la poste : réverbère, poteau indicateur, paniers, banc'],
  loin: [[0.0, 0.9, 1.5, 0.5, 1.2, -20], 'Le large : phare, îlots, voiliers, nuages'],
  mer: [[1.4, 0.95, 2.8, 0, 0.7, -28], 'L\'ouverture en mer : l\'île vue de loin'],
  caisses: [[1.15, 0.85, 0.75, 0.75, 0.22, -0.6], 'Les caisses : la lettre violette posée dessus, le jour entre les deux du bas'],
  lettre: [[1.08, 0.72, -0.12, 1.04, 0.28, -0.5], 'La lettre violette : le texte du défi, écrit par le jeu'],
  bateau: [[1.0, 0.45, -3.0, -0.35, -0.1, -1.58], 'Le bateau des loutres (sans les loutres)'],
  bout: [[-2.3, 1.7, 3.6, -4.7, 0.3, -0.2], 'Le bout du quai : la jetée, le grand filet, le banc du capitaine, la corde'],
  filet: [[-3.35, 0.85, 1.25, -3.62, 0.62, -0.45], 'Le grand filet : une lettre s\'est prise dans les mailles'],
  capitaine: [[-4.6, 1.0, 1.6, -5.75, 0.35, -0.35], 'Le banc du capitaine Écaille, sa lanterne, sa longue-vue'],
}
let enMer = false
const fondBateau = { x: bateau.position.x, z: bateau.position.z }
/** L'ouverture en mer : le quai disparaît, le bateau est au large, l'île au loin. */
function mer(on: boolean): void {
  enMer = on
  for (const o of quaiSeul) if (o !== bateau) o.racine.visible = !on
  for (const x of decors) x.o.racine.visible = (x.d.scene === 'mer') === on
  lettre.racine.visible = !on
  lettreFilet.racine.visible = !on
  bateau.position.x = on ? 0 : fondBateau.x
  bateau.position.z = on ? 0 : fondBateau.z
  if (on) plume.racine.position.set(0.25, -0.1, 0)
  else plume.racine.position.set(DEF.personnages[0].en![0], 0, DEF.personnages[0].en![1])
}
function cadrer(nom: string): void {
  if ((nom === 'mer') !== enMer) mer(nom === 'mer')
  const [v, quoi] = VUES[nom] ?? VUES.large
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── L'animation : Plume respire, le bateau se balance sur l'eau ──────────────────────────────
const fond = bateau.position.y
function poser_(t: number): void {
  plume.mouvoir(t)
  meteo.avancer(t)
  // le bateau tangue, beaucoup plus par gros temps
  const houle = 1 + 6 * meteo.souffle
  bateau.position.y = fond + Math.sin(t * (1.3 + meteo.souffle)) * 0.008 * houle
  bateau.racine.rotation.x = Math.sin(t * (0.9 + meteo.souffle)) * 0.012 * houle
  bateau.racine.rotation.z = Math.sin(t * 0.7 + 1) * 0.01 * (houle - 1)
  animerDecor(decors, t, undefined, Math.min(1, meteo.souffle))        // le décor vit un peu : ce qui flotte tangue, les mouettes tournent au loin
  for (const x of decors) if (x.d.objet === 'quai_mouette_loin') x.o.racine.visible = !enMer && meteo.actuel.nuit < 0.5 && meteo.actuel.pluie < 0.3
  lanterne.o.racine.visible = meteo.actuel.nuit > 0.3 && plume.racine.visible
  lanterne.lumiere.allumee = lanterne.o.racine.visible
  lanterne.avancer(t, Math.min(0.1, Math.max(0, t - tAvant)), meteo)
  tAvant = t
  if (volumes.visible) montrerVolumes()
}

document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
$('#texte').onclick = () => { version = (version + 1) % VERSIONS.length; ecrire() }
$<HTMLButtonElement>('[data-voir="plume"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="plume"]').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$<HTMLButtonElement>('[data-voir="volumes"]').onclick = (e) => { volumes.visible = !volumes.visible; (e.target as HTMLElement).classList.toggle('actif', volumes.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
const ligne = (id: string) => {
  const fi = (FICHES[`../modele/objets/${id}.json`] as { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] }; prises: { nom: string; genre: string }[]; appuis: { nom: string; hauteur: number }[] })
  return `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td><td>${[...fi.prises.map((p) => `${p.nom} (${p.genre})`), ...fi.appuis.map((a) => `${a.nom} à ${a.hauteur.toFixed(2)} m`)].join(', ') || '—'}</td></tr>`
}
$('#mesures').innerHTML = `
  <p><b>${DEF.nom}</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th><th>Prises, appuis</th></tr>
  ${['quai', 'caisses', 'bateau_loutres', 'lettre_violette', 'lettre', ...new Set(DECOR.map((d) => d.objet))].map(ligne).join('')}</table>
  <p>Plume (épaule à 0,48 m) est là pour l'échelle. Le texte de la lettre vient des fiches (défi lettre-violette-1), rien n'est peint.</p>`

const tempsBoutons = () => document.querySelectorAll<HTMLButtonElement>('[data-temps]').forEach((b) => b.classList.toggle('actif', Object.entries(meteo.cible).every(([k, v]) => TEMPS[b.dataset.temps!][k as 'nuit'] === v)))
document.querySelectorAll<HTMLButtonElement>('[data-temps]').forEach((b) => (b.onclick = () => { meteo.regler(b.dataset.temps as 'jour'); tempsBoutons() }))
tempsBoutons()
ecrire()
mer(false)
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  poser_(Math.max(0, (performance.now() - debut) / 1000))     // jamais négatif (Android)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); poser_(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'volumes') { volumes.visible = on; poser_(0) } },
  regler() {},
  /** Le temps tout de suite (captures) ; `foudre` : un éclair à la prochaine image. */
  temps(nom: string, foudre = false) { meteo.regler(nom as 'jour', true); if (foudre) meteo.foudre(); tempsBoutons() },
}
