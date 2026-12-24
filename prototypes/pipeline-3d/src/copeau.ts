// Jeu annexe 22, « Que dit Copeau ? » (le barrage des castors ; lot JA11, refait le 24/12). Copeau ne dit que « Hm. », mais il dit ce
// qu'il FAIT : il ronge, il porte, il nage. L'enfant le regarde, lit trois phrases et choisit celle qui va avec ce qu'il voit. Copeau
// continue tant que les phrases sont là : l'indice reste sous les yeux. Raté : la phrase essayée est mise de côté, Plume dit où
// regarder, Copeau recommence. À la fin, il parle. Les textes : copeau.textes.ts.
import { BoxGeometry, CanvasTexture, Color, DirectionalLight, Fog, Mesh, MeshStandardMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three'
import { chargerPolice, PageAnnexe } from './annexe-page'
import { annexes } from './annexes'
import { Camera } from './camera'
import { choisirCarte } from './cartes'
import { ACCUEIL, CONSIGNE, FIN, HM, HM_NON, IL_PARLE, PAS_CA, PRENDRE, SCENES, TITRE, type Scene } from './copeau.textes'
import { mainVers } from './deux-mains'
import { jouerSon } from './farces'
import { monterHutte } from './hutte-monde'
import { octets, rendu } from './rendu'
import type { Personnage } from './personnage'
import type { Ressources } from './tableau'

const GLB = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.glb', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche,pomme,nature_flaque}.glb', '../modele/objets/{hutte,barrage}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.png', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche,pomme,nature_flaque}.png', '../modele/objets/{hutte,barrage}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.json', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche,pomme,nature_flaque}.json', '../modele/objets/{hutte,barrage}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolice()

// ─── La berge des castors : la poutre que Copeau ronge, la planche de Brindille ─────────────────────
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.orbit.enabled = false
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 22, 85)
R.camera.far = 140
R.camera.fov = 45
R.camera.updateProjectionMatrix()
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
soleil.position.set(-3, 10, 8)
Object.assign(soleil.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 })
soleil.shadow.camera.updateProjectionMatrix()
const W = await monterHutte(R, res, (c) => PNG['../modele/' + c], {
  meubles: [
    { id: 'poutre', objet: 'barrage_poutre', en: [-3.05, 3.75], lacet: Math.PI / 2 },
    { id: 'planche', objet: 'pont_planche', en: [-2.9, 1.2], lacet: 0 },
    { id: 'pomme.L', objet: 'pomme', en: [-2.9, 1.2], lacet: 0 },
    { id: 'pomme.R', objet: 'pomme', en: [-2.9, 1.2], lacet: 2 },
    { id: 'flaque', objet: 'nature_flaque', en: [-2.9, 1.2], lacet: 0 },
  ],
  personnages: ['plume', 'firmin', 'brindille', 'copeau'].map((id) => ({ id, modele: id, en: [-3, 0] as [number, number] })),
})
W.barrage.etat = 'ferme'
const B = (id: string) => W.T.persos.get(id)!, copeau = B('copeau'), brindille = B('brindille')
const M = (id: string) => W.T.meubles.get(id)!, poutre = M('poutre'), planche = M('planche'), flaque = M('flaque'), pommes = [M('pomme.L'), M('pomme.R')]
poutre.position.y = W.sol(-3.05, 1.6) + 0.06
for (const o of pommes) o.racine.scale.setScalar(1.25)
flaque.racine.scale.setScalar(1.3)

// ─── Ce qui vole : les copeaux de bois, les gouttes d'eau ──────────────────────────────────────────
const grains: { m: Mesh; v: Vector3; sol: number; reste: number }[] = []
const BOIS = { g: new BoxGeometry(0.045, 0.008, 0.02), m: new MeshStandardMaterial({ color: '#E3D3A6', roughness: 0.9 }) }
const EAU = { g: new SphereGeometry(0.02, 6, 5), m: new MeshStandardMaterial({ color: '#9FD3EA', roughness: 0.2, transparent: true, opacity: 0.85 }) }
function eclater(de: Vector3, vers: Vector3, quoi: typeof BOIS | typeof EAU, n: number): void {
  for (let i = 0; i < n; i++) {
    const m = new Mesh(quoi.g, quoi.m), h = (k: number) => Math.sin(i * 12.9898 + k * 78.233 + grains.length) // des grains de hasard, toujours les mêmes
    m.position.copy(de)
    m.rotation.set(h(1) * 3, h(2) * 3, 0)
    R.monde.add(m)
    grains.push({ m, v: vers.clone().add(new Vector3(h(3) * 0.5, h(4) * 0.4, h(5) * 0.5)), sol: W.sol(de.x, de.z) + 0.005, reste: quoi === EAU ? 1.4 : 9 })
  }
}
// ─── Ce que Copeau est en train de faire, et qui dure ──────────────────────────────────────────────
/** null : rien, il vit comme les autres. */
let fait: Scene['id'] | null = null
let prochaine = 0
const matieres = new Map<MeshStandardMaterial, Color>()
copeau.racine.traverse((o) => { for (const m of [(o as Mesh).material ?? []].flat() as MeshStandardMaterial[]) if (m.color) matieres.set(m, m.color.clone()) })
/** Le poil et le pull trempés sont plus foncés. */
const tremper = (oui: boolean) => matieres.forEach((c, m) => m.color.copy(c).multiplyScalar(oui ? 0.62 : 1))
/** Un point devant lui (repère de Copeau), dans le monde. */
const devantLui = (x: number, y: number, z: number) => copeau.versMonde(new Vector3(x, y, z))

function image(t: number, dt: number): void {
  W.image(t)
  for (const x of [...grains]) {
    if ((x.reste -= dt) <= 0) { R.monde.remove(x.m); grains.splice(grains.indexOf(x), 1); continue }
    if (x.m.position.y <= x.sol) continue
    x.v.y -= 4.5 * dt
    x.m.position.addScaledVector(x.v, dt)
    x.m.rotation.x += dt * 5
    x.m.position.y = Math.max(x.sol, x.m.position.y)
  }
  if (fait === 'nage') copeau.racine.position.x = -1.5 + 0.12 * Math.sin(t * 0.8)
  for (const [i, z] of zzz.entries()) {
    const u = (t / 2.7 + i / 3) % 1
    z.visible = fait === 'dort'
    z.position.copy(devantLui(0.16 + 0.16 * u, 0.88 + 0.26 * u, 0.1))
    z.scale.setScalar(0.09 + 0.08 * u)
    z.material.opacity = Math.min(1, 5 * u, 4 * (1 - u))
  }
  if (t < prochaine) return
  if (fait === 'ronge') { prochaine = t + 0.36; eclater(devantLui(0, 0.3, 0.32), new Vector3(0, 0.9, 0.1), BOIS, 2) }
  // Il goutte : de la tête, des bras, du pull.
  if (fait === 'mouille') { prochaine = t + 0.07; const k = Math.sin(t * 47.3), h = Math.sin(t * 31.7); eclater(devantLui(0.21 * k, 0.55 + 0.25 * h, 0.17), new Vector3(0, -0.1, 0), EAU, 1) }
}
/** « z z z » qui montent de sa tête quand il dort. */
const zzz = [0, 1, 2].map(() => {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  Object.assign(g, { font: 'bold 60px Andika', textAlign: 'center', textBaseline: 'middle', lineWidth: 8, lineJoin: 'round', strokeStyle: '#2B4A6B', fillStyle: '#FFFFFF' })
  g.strokeText('z', 32, 28)
  g.fillText('z', 32, 28)
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  const s = new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }))
  s.visible = false
  R.monde.add(s)
  return s
})
const PENTE = 0.6
/** Dans ses mains, une fois le corps posé pour cette image. */
function mains(): void {
  const o = copeau.racine.rotation.y
  if (fait === 'planche') {
    planche.position.copy(devantLui(0, 0.41, 0.365))
    planche.racine.rotation.set(-PENTE, o + Math.PI, 0, 'YXZ')      // un peu dressée : on voit que c'est une planche
    planche.racine.updateMatrixWorld(true)
    for (const [c, s] of [['L', 1], ['R', -1]] as const) mainVers(copeau, c, devantLui(s * 0.17, 0.408 + 0.05 * Math.sin(PENTE), 0.365 - 0.05 * Math.cos(PENTE)), new Vector3(0, Math.cos(PENTE), Math.sin(PENTE)), new Vector3(0, -Math.sin(PENTE), Math.cos(PENTE)), 1)
  }
  if (fait === 'pommes') {
    for (const [i, [c, s]] of ([['L', 1], ['R', -1]] as const).entries()) {
      const paume = devantLui(s * 0.2, 0.46, 0.3)
      pommes[i].position.copy(paume).setY(paume.y + 0.05)
      mainVers(copeau, c, paume, new Vector3(0, 1, 0), new Vector3(s * 0.15, 0, 1), 1)
    }
  }
}
/** Il dort : la tête tombe ; il nage : ses bras tournent dans l'eau. */
function tenue(id: string): { humeur?: Record<string, number>; fond?: string; regard?: Vector3 } | null {
  if (id !== 'copeau' || !fait) return null
  if (fait === 'dort') return { humeur: { endormi: 1 }, regard: devantLui(0.1, 0.42, 0.9) }
  if (fait === 'ronge') return { humeur: { content: 0.8 }, regard: devantLui(0, 0.3, 0.8) }
  if (fait === 'nage') return { humeur: { content: 0.8 }, fond: 'nager' }
  return { humeur: fait === 'mouille' ? { fache: 0.35 } : { content: 0.8 }, regard: R.camera.position }
}

const P: PageAnnexe = new PageAnnexe({
  jeu: 'copeau', titre: 'Que dit Copeau ?', telles: true, place: [-3.98, 0.95, 1.0], R, cam: new Camera(R), plume: B('plume'), autres: { firmin: B('firmin'), brindille, copeau },
  sol: W.sol, M: (id) => W.T.meubles.get(id), image, apres: mains, tenue,
  // Penché sur le bois, il ronge sans se relever : le milieu du geste, en aller et retour.
  plus: (id) => (id === 'copeau' && fait === 'ronge' ? [{ nom: 'ronger', t: 1.65 + 0.7 * Math.sin(L.horloge * 2.2) }] : []),
  // `copeau`, `eau` : il est tout entier à gauche des phrases (téléphone debout : au-dessus).
  vues: { large: [-1.9, 1.35, 3.6, -3.3, 0.38, 0], copeau: [-2.15, 0.95, 2.9, -2.35, 0.4, 0.2], eau: [-1.35, 0.95, 1.95, -0.85, 0.05, -0.5] },
  vuesDebout: { large: [-1.8, 1.7, 5.0, -3.35, 0.45, 0], copeau: [-2.2, 1.1, 3.4, -3.1, -0.1, 0.4], eau: [-1.35, 1.2, 2.4, -1.45, -0.75, 0.1] },
  choses: {},
})
const { L } = P
const vie = (id: string) => L.vies.get(B(id))!
/** Il s'arrête : plus rien dans les mains, sec, sur la berge. */
function cesser(): void {
  fait = null
  for (const o of [planche, flaque, ...pommes]) o.racine.visible = false
  tremper(false)
  vie('copeau').tenir('balancer', 0, 0.02)
}
/** Chacun à sa place, au début d'une scène ; la poutre n'est là que s'il la ronge. */
function placer(poutreLa = true): void {
  cesser()
  poutre.racine.visible = poutreLa
  P.poser('copeau', -3.1, 0.55, 0.15)
  P.poser('firmin', -3.85, -0.35, 0.6)
  P.poser('brindille', -2.15, -0.45, -0.9)
  L.poser([-3.98, 0.95, 1.0])
}
const seTourner = (b: Personnage, vers: Vector3) => { const r = b.racine; r.rotation.y = Math.atan2(vers.x - r.position.x, vers.z - r.position.z) }

/** Il ronge sans s'arrêter, tant que la scène dure. */
async function ronger(): Promise<void> {
  if (fait === 'ronge') return
  fait = 'ronge'
  copeau.racine.rotation.y = 0
  while (fait === 'ronge') { if (P.sons) jouerSon('toc'); await L.attendre(1.1) }
}
/** Il arrive avec quelque chose dans les mains. */
async function apporter(quoi: 'planche' | 'pommes'): Promise<void> {
  if (fait === quoi) return
  P.poser('copeau', -3.15, -0.85, 0)
  for (const o of quoi === 'planche' ? [planche] : pommes) o.racine.visible = true
  fait = quoi
  await P.marcher('copeau', [[-3.1, 0.55]], 0.25)
}
/** Ce qui se passe, avec la réplique d'avant. Rejoué après une erreur, sans elle : ce qui dure déjà continue. */
const GESTES: Record<Scene['id'], (dire: () => Promise<void>) => Promise<void>> = {
  async ronge(dire) { void ronger(); await dire(); await L.attendre(0.8) },
  async mouille(dire) {
    await dire()
    seTourner(brindille, new Vector3(-1.2, 0, -1.6))
    const fin = vie('brindille').jouer('queue')
    await L.attendre(0.45)
    if (P.sons) jouerSon('plouf')
    const de = brindille.racine.position.clone().add(new Vector3(-0.15, 0.12, 0.3))
    eclater(de, copeau.racine.position.clone().sub(de).multiplyScalar(1.1).setY(2.0), EAU, 34)
    await L.attendre(0.5)
    fait = 'mouille'
    tremper(true)
    const { x, z } = copeau.racine.position
    flaque.position.set(x, W.sol(x, z) + 0.006, z)
    flaque.racine.visible = true
    void vie('copeau').jouer('non')
    await fin
    seTourner(brindille, copeau.racine.position)
  },
  async pommes(dire) { await Promise.all([apporter('pommes'), dire()]) },
  async planche(dire) { await Promise.all([apporter('planche'), dire()]) },
  async dort(dire) {
    void vie('firmin').jouer('montrerR')
    fait = 'dort'
    vie('copeau').tenir('balancer', 0.5, 1)
    await dire()
  },
  async nage(dire) {
    if (fait !== 'nage') { copeau.racine.position.set(-1.5, W.barrage.niveauAval, -0.3); copeau.racine.rotation.y = -0.3; fait = 'nage' }
    await dire()
    await L.attendre(0.6)
  },
}

async function jouerScene(s: Scene, k: number): Promise<void> {
  const ecartees: string[] = [], vue = s.id === 'nage' ? 'eau' : 'copeau'
  const tour = (P.fois + k) % 3, phrases = [...s.phrases.slice(tour), ...s.phrases.slice(0, tour)]
  if (k) await P.fondu(1)
  placer(s.id === 'ronge')
  P.o.cam.poser(L.o.vues.large, true)
  if (k) void P.fondu(0)
  for (;;) {
    P.noter(`scène : ${s.id}`)
    if (s.id === 'nage') void L.voir(vue, 1.4)
    await GESTES[s.id](() => (ecartees.length ? Promise.resolve() : P.dire(s.avant)))
    await L.voir(vue, 1.1)
    await P.dire(HM)
    if (!k && !ecartees.length) await P.dire(CONSIGNE, true)
    const c = await choisirCarte({ titre: TITRE, cartes: phrases, prendre: PRENDRE, classe: 'titres a-cote-de-lui', classeCarte: 'titre-journal', lireEnsemble: (t) => P.lireEnsemble(t), dire: P.direPanneau, ecartees })
    if (!c) return void P.finir(false)
    P.voix.couper()
    P.noter(`choisi : ${c.texte}`)
    if (c.id === 'juste') break
    ecartees.push(c.id)
    await P.dire(HM_NON)
    await P.dire(PAS_CA)
    await P.dire(s.regarde, true)
  }
  if (fait === 'pommes' || fait === 'planche' || fait === 'mouille') void vie('copeau').jouer('oui')
  if (P.sons) jouerSon('scintille')
  await P.dire(HM)
  await L.voir('large', 1)
  void vie(s.apres.qui).jouer(s.apres.emotion.nom === 'surprise' ? 'sursauter' : 'joie')
  await P.dire(s.apres)
}

const N = SCENES.length
const LES_MIENNES = [0, 1, 2].map((k) => SCENES[(P.fois * 3 + k) % N])
placer()
P.demarrer('large', async () => {
  await P.direTout(ACCUEIL)
  for (const [k, s] of LES_MIENNES.entries()) { await jouerScene(s, k); if (P.arretee) return false }
  await P.fondu(1)
  placer()
  P.o.cam.poser(L.o.vues.copeau, true)
  void P.fondu(0)
  await P.dire(HM)
  await L.attendre(0.8)
  void vie('copeau').jouer('saluer')
  await P.dire(IL_PARLE)
  await L.voir('large', 1)
  void vie('firmin').jouer('non')
  await P.dire(FIN[0])
  void vie('brindille').jouer('joie')
  await P.dire(FIN[1])
  annexes.noter('copeau', true)
  await P.gagner()
  return true
})
P.robot(() => ({ scenes: LES_MIENNES }))
