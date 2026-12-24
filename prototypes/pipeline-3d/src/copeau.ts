// Jeu annexe 22, « Que dit Copeau ? » (le barrage des castors ; lot JA11). Une petite scène se joue, Copeau répond « Hm. », et l'enfant
// lit trois phrases pour trouver celle qu'il voulait dire. Copeau confirme… par un « Hm. ». Raté : la scène se rejoue, la phrase
// essayée est mise de côté. À la fin, il parle. Les textes : copeau.textes.ts.
import { BoxGeometry, Color, DirectionalLight, Fog, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'
import { chargerPolice, PageAnnexe, type Replique } from './annexe-page'
import { annexes } from './annexes'
import { Camera } from './camera'
import { choisirCarte } from './cartes'
import { ACCUEIL, CONSIGNE, FIN, HM, HM_NON, IL_PARLE, PAS_CA, PRENDRE, SCENES, TITRE, type Scene } from './copeau.textes'
import { jouerSon } from './farces'
import { monterHutte } from './hutte-monde'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'

const GLB = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.glb', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche}.glb', '../modele/objets/{hutte,barrage}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.png', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche}.png', '../modele/objets/{hutte,barrage}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.json', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche}.json', '../modele/objets/{hutte,barrage}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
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
    { id: 'planche', objet: 'pont_planche', en: [-2.9, 1.2], lacet: 0.4 },
  ],
  personnages: ['plume', 'firmin', 'brindille', 'copeau'].map((id) => ({ id, modele: id, en: [-3, 0] as [number, number] })),
})
W.barrage.etat = 'ferme'
const B = (id: string) => W.T.persos.get(id)!, copeau = B('copeau'), brindille = B('brindille')
const poutre = W.T.meubles.get('poutre')!, planche = W.T.meubles.get('planche')!
poutre.position.y = W.sol(-3.05, 1.6) + 0.06
planche.racine.visible = false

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
let porte = false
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
  if (porte) {
    planche.position.copy(brindille.racine.position).add(new Vector3(0, 0.42, 0.3).applyAxisAngle(new Vector3(0, 1, 0), brindille.racine.rotation.y))
    planche.racine.rotation.y = brindille.racine.rotation.y
  }
}

const P = new PageAnnexe({
  jeu: 'copeau', titre: 'Que dit Copeau ?', telles: true, place: [-4.25, 0.75, 1.0], R, cam: new Camera(R), plume: B('plume'), autres: { firmin: B('firmin'), brindille, copeau },
  sol: W.sol, M: (id) => W.T.meubles.get(id), image,
  vues: { large: [-1.9, 1.35, 3.6, -3.3, 0.38, 0], copeau: [-2.15, 0.95, 2.6, -2.45, 0.4, 0.2] },
  vuesDebout: { large: [-1.8, 1.7, 5.0, -3.35, 0.45, 0], copeau: [-2.2, 1.1, 3.4, -3.1, -0.1, 0.4] },
  choses: {},
})
const { L } = P
const vie = (id: string) => L.vies.get(B(id))!
/** Chacun à sa place, au début d'une scène. */
function placer(): void {
  P.poser('copeau', -3.1, 0.55, 0.15)
  P.poser('firmin', -3.85, -0.35, 0.6)
  P.poser('brindille', -2.45, -0.55, -0.2)
  L.poser([-4.25, 0.75, 1.0])
  porte = false
  planche.racine.visible = false
}
const seTourner = (id: string, vers: Vector3) => { const r = B(id).racine; r.rotation.y = Math.atan2(vers.x - r.position.x, vers.z - r.position.z) }

/** Copeau ronge le bout de la poutre, et les copeaux volent. */
async function ronger(fois: number): Promise<void> {
  copeau.racine.rotation.y = 0
  const fin = vie('copeau').jouer('ronger'), bout = copeau.racine.position.clone().add(new Vector3(0, 0.3, 0.32))
  for (let k = 0; k < fois; k++) { await L.attendre(0.33); eclater(bout, new Vector3(0, 0.9, 0.1), BOIS, 2); if (P.sons && k % 2) jouerSon('toc') }
  await fin
}
/** Ce qui se passe avant (ou pendant) les répliques d'une scène. */
const GESTES: Record<Scene['id'], (dire: () => Promise<void>) => Promise<void>> = {
  async trois(dire) { void vie('firmin').jouer('montrerL'); await dire() },
  async planche(dire) {
    P.poser('brindille', -2.3, -1.1, 0)
    planche.racine.visible = porte = true
    await P.marcher('brindille', [[-2.35, 0.1]], -0.9)
    porte = false
    planche.position.set(-2.6, W.sol(-2.6, 0.75) + 0.03, 0.85)
    planche.racine.rotation.y = 0.5
    if (P.sons) jouerSon('toc')
    await dire()
  },
  async mouille(dire) {
    await dire()
    seTourner('brindille', new Vector3(-1.2, 0, -1.6))
    const fin = vie('brindille').jouer('queue')
    await L.attendre(0.45)
    if (P.sons) jouerSon('plouf')
    const de = brindille.racine.position.clone().add(new Vector3(-0.15, 0.12, 0.3))
    eclater(de, copeau.racine.position.clone().sub(de).multiplyScalar(1.1).setY(2.0), EAU, 34)
    await L.attendre(0.5)
    void vie('copeau').jouer('non')
    await fin
    seTourner('brindille', copeau.racine.position)
  },
  async travail(dire) { const r = ronger(6); await dire(); await r },
  async hutte(dire) { L.tourner(W.T.meubles.get('hutte')?.racine.position ?? copeau.racine.position); await dire(); L.tourner(copeau.racine.position) },
  async histoire(dire) { void vie('firmin').jouer('montrerR'); await dire() },
}

async function jouerScene(s: Scene, k: number): Promise<void> {
  const ecartees: string[] = []
  const tour = (P.fois + k) % 3, phrases = [...s.phrases.slice(tour), ...s.phrases.slice(0, tour)]
  for (;;) {
    placer()
    await L.voir('large', 1.2)
    P.noter(`scène : ${s.id}`)
    await GESTES[s.id](() => P.direTout(s.avant))
    void L.voir('copeau', 1.1)
    copeau.racine.rotation.y = 0.2
    void vie('copeau').jouer('pencher')
    await P.dire(HM)
    if (!k && !ecartees.length) await P.dire(CONSIGNE, true)
    const c = await choisirCarte({ titre: TITRE, cartes: phrases, prendre: PRENDRE, classe: 'titres a-cote-de-lui', classeCarte: 'titre-journal', lireEnsemble: (t) => P.lireEnsemble(t), dire: P.direPanneau, ecartees })
    if (!c) return void P.finir(false)
    P.voix.couper()
    P.noter(`choisi : ${c.texte}`)
    if (c.id === 'juste') break
    ecartees.push(c.id)
    void vie('copeau').jouer('non')
    await P.dire(HM_NON)
    await P.dire(PAS_CA)
  }
  void vie('copeau').jouer('oui')
  if (P.sons) jouerSon('scintille')
  await P.dire(HM)
  await L.voir('large', 1)
  void vie(s.apres.qui === 'plume' ? 'plume' : s.apres.qui).jouer('joie')
  await P.dire(s.apres as Replique)
}

const N = SCENES.length
const LES_MIENNES = [0, 1, 2].map((k) => SCENES[(P.fois * 3 + k) % N])
placer()
P.demarrer('large', async () => {
  await P.direTout(ACCUEIL)
  for (const [k, s] of LES_MIENNES.entries()) { await jouerScene(s, k); if (P.arretee) return false }
  placer()
  await L.voir('copeau', 1.2)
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
