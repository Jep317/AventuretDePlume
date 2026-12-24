// La poste au-dessus du trou, PILOTÉE par la page de la descente (descente.html, lot JE4, 24/12) : Plume saute dans le trou du
// plancher, en ressort de la terre plein les plumes, chuchote à l'oreille de Barnabé ; Margot passe la tête par la fenêtre ; Barnabé
// montre le poème bleu, resté au tableau. Le décor est celui du lot ED1 (poste-enquete.ts : meuble poussé, planche ouverte), le
// passage de la fenêtre celui de la nuit de tempête (qg.ts).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { DodecahedronGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, placer } from './decor'
import { LieuPilote, type Place } from './lieu-pilote'
import { ecrire, type Style } from './lire'
import { hexton } from './matieres'
import type { DeclLieu } from './navigation'
import { DECOR_ENQUETE, place, PosteEnquete, POUSSEES, SUSPECTS } from './poste-enquete'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { EnVol } from './voler'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import QG from '../scene/qg.decor.json'
import ENQUETE from '../scene/enquete.decor.json'
import TITRES from '../scene/enquete.textes.json'
import LIEU from '../scene/poste.lieu.json'
import './page.css'
import './halte.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume,margot}/{barnabe,plume,margot}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_poeme_bleu,qg_mot_attache,qg_carte_indice,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.glb', '../modele/objets/poste_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume,margot}/{barnabe,plume,margot}.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_poeme_bleu,qg_mot_attache,qg_carte_indice,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.png', '../modele/objets/poste_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume,margot}/{barnabe,plume,margot}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_poeme_bleu,qg_mot_attache,qg_carte_indice,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.json', '../modele/objets/poste_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const PORTRAITS = import.meta.glob('../modele/portraits/{gisele,flute,berenice,rosalie}.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const police = new FontFace(nom, octets(f))
  await police.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(police)
}

// ─── Le lieu ──────────────────────────────────────────────────────────────────────────────────────────
/** Ce que l'enfant a mis au tableau le soir de « Là-haut », épinglé où il l'a mis. */
const EPINGLES: Record<string, string> = { poeme: 'qui.1', mot: 'qui.2', 'carte.1': 'qui.3', lettre_violette_2: 'comment.1' }
const DE_LENQUETE = lire(ENQUETE).filter((d) => d.id === 'enquete' || EPINGLES[d.id!]).map((d) => (d.id === 'enquete' ? d : { ...d, en: [0, 0] as [number, number], lacet: 0, sur: 'enquete', accroche: EPINGLES[d.id!] }))
const DECOR = [...lire(POSTE), ...lire(QG).filter((d) => d.id === 'plan').map((d) => ({ ...d, etats: undefined })), ...DE_LENQUETE, ...DECOR_ENQUETE]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
base.personnages = [...base.personnages, { id: 'margot', modele: 'margot', en: [-3, -0.35], lacet: 1.57 }] as typeof base.personnages
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!)
const T = await Tableau.monter(ajouter(base, DECOR), res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const poste = new PosteEnquete(R, T, poses)
for (const s of SUSPECTS) poste.visage(s, await R.image(PORTRAITS[`../modele/portraits/${s}.png`]))
poste.pousser(POUSSEES, true)
poste.planche('ouverte', true)
const M = (id: string) => T.meubles.get(id)!
const CARTON: Style = { matiere: 'papier', ecriture: 'imprimerie' }
for (const [k, t] of Object.entries(TITRES.cases)) ecrire(R.renderer, M('enquete'), `enquete.${k}`, t, CARTON, 1)
const plume = T.persos.get('plume')!, barnabe = T.persos.get('barnabe')!, margot = T.persos.get('margot')!
margot.racine.visible = false
const cam = new Camera(R)

const TROU = new Vector3(-1.35, 0, 2.655), FOND = TROU.clone().setY(-1.0)
const [bx, bz] = place('descendre').en
const BORD: Place = [bx, bz, place('descendre').lacet]
const ATTENTE: Place = [-0.45, 2.2, -1.1], OREILLE: Place = [-0.22, 0.86, -2.35]
const VUES: Record<string, number[]> = {
  trou: [0.95, 1.3, 2.55, -1.1, 0.32, 1.95, 50],
  barnabe: [1.3, 1.05, 1.2, -0.45, 0.55, 0.55, 44],
  fenetre: [0.1, 1.24, -0.2, -1.75, 1.02, -0.35, 44],
  tableau: [-0.3, 1.2, 2.3, -1.6, 1.0, 1.75, 54],
}
// Margot, à la fenêtre : les battants s'ouvrent, elle passe la tête (posée sur l'appui, dehors) et y reste.
const DEHORS = new Vector3(-2.5, 0.8, -0.35), A_LA_FENETRE = new Vector3(-1.86, 0.56, -0.35)
const battants = ['fenetre.g', 'fenetre.d'].map((id) => poses.find((p) => p.d.id === id)!)
let ouverture = 0, ouvrirVers = 0

const L = new LieuPilote({
  R, cam, plume, lieu: { ...(LIEU as unknown as DeclLieu), plume: ATTENTE }, sol: () => 0, M: (id) => T.meubles.get(id), choses: {}, vues: VUES,
  autres: { barnabe, margot },
  image(t, dt) {
    animer(poses, t)
    poste.image(dt)
    ouverture += (ouvrirVers - ouverture) * Math.min(1, dt * 5)
    battants.forEach((b, i) => { b.o.racine.rotation.y = (b.d.lacet ?? 0) + (i ? -ouverture : ouverture) })
    if (margot.racine.visible) vol.image(dt)
    miettes.forEach((m) => { if (!m.o.visible) return; m.v.y -= 6 * dt; m.o.position.addScaledVector(m.v, dt); if (m.o.position.y < 0.012) { m.o.position.y = 0.012; m.v.set(0, 0, 0) } })
  },
})
const vol = new EnVol(margot, L.vies.get(margot)!)
vol.passages = [{ centre: new Vector3(-1.9, 0.8, -0.35), rayon: 0.7 }]
// « De la terre plein les plumes » : elle se secoue, des miettes de terre tombent autour d'elle.
const terre = new MeshStandardMaterial({ color: hexton('terre', 1.2), roughness: 1, flatShading: true })
const miettes = Array.from({ length: 14 }, (_, i) => { const o = new Mesh(new DodecahedronGeometry(0.009 + (i % 3) * 0.004, 0), terre); o.visible = false; R.monde.add(o); return { o, v: new Vector3() } })
async function seSecouer(): Promise<void> {
  const p = plume.racine.position
  miettes.forEach((m, i) => { const a = i * 2.4; m.o.visible = true; m.o.position.set(p.x + Math.cos(a) * 0.1, 0.25 + (i % 5) * 0.06, p.z + Math.sin(a) * 0.1); m.v.set(Math.cos(a) * 0.5, 0.5 + (i % 4) * 0.2, Math.sin(a) * 0.5) })
  void L.vies.get(plume)!.jouer('sursauter')
  await L.attendre(1.1)
}
cam.ouvrir(52)
cam.poser(VUES.trou, true)
L.poser(ATTENTE)
L.demarrer()

L.piloter({
  regler(e) {
    // Ce qui est au tableau (le texte vient des fiches) ; ce que l'enfant n'a pas trouvé n'y est pas.
    const la = (e.papiers ?? []) as { id: string; texte: string; ecriture: Style['ecriture'] }[]
    for (const id of Object.keys(EPINGLES)) {
      const p = la.find((x) => x.id === id), o = M(id)
      o.racine.visible = !!p
      if (p && !o.racine.userData.ecrit) { ecrire(R.renderer, o, 'texte', p.texte, { matiere: 'papier', ecriture: p.ecriture }, 3); o.racine.userData.ecrit = true }
    }
  },
  async arriver(depuis) {
    cam.poser(VUES.trou, true)
    if (depuis !== 'village.sous-la-poste') { L.poser(ATTENTE); void L.noir(false); return }
    plume.racine.position.copy(FOND)
    L.lacet = Math.PI / 2
    await L.noir(false)
    await L.bondir([new Vector3(BORD[0], 0, BORD[1])])
  },
  /** Quand Margot est là : on voit celui qui parle, elle à la fenêtre ou Plume près de Barnabé. */
  parle(qui) {
    L.parle = qui
    if (qui === 'plume') void L.vies.get(plume)!.jouer('oui', 0.7)
    if (margot.racine.visible && (qui === 'plume' || qui === 'margot')) void L.voir(qui === 'plume' ? 'barnabe' : 'fenetre', 1.0)
  },
  async temps(montre) {
    const s = (p: string) => montre.startsWith(p)
    if (s('Plume sort du trou')) {
      await seSecouer()
      void L.voir('barnabe', 2.0)
      await L.allerA(OREILLE)
      L.parle = 'plume'                 // elle chuchote : on voit son bec bouger, on n'entend rien
      await L.attendre(2.4)
      L.parle = null
    } else if (s('Margot passe la tête')) {
      ouvrirVers = 1.62          // grands ouverts : le bec se voit entre les deux
      void L.voir('fenetre', 1.6)
      L.tourner(A_LA_FENETRE)
      margot.racine.visible = true
      margot.racine.position.copy(DEHORS)
      vol.lacet = Math.PI / 2
      await vol.vers([DEHORS, A_LA_FENETRE], 0.8)
      vol.poser()
      margot.racine.position.copy(A_LA_FENETRE)
      margot.racine.rotation.set(0.42, Math.PI / 2 - 0.1, 0)      // penchée : la tête dedans, les pattes dehors
      await L.attendre(0.4)
    } else if (s('Barnabé montre le poème')) {
      if (margot.racine.visible) { void vol.vers([A_LA_FENETRE, DEHORS], 1.4).then(() => { vol.poser(); margot.racine.visible = false; ouvrirVers = 0 }) }
      await L.voir('tableau', 1.8)
      await L.attendre(1.6)
      await L.voir('barnabe', 1.8)
    } else await L.attendre(1.2)
  },
  async toucher(ids) {
    void L.voir('trou', 1.4)
    const id = await L.toucher(ids, false)
    if (id !== 'village.sous-la-poste') { await L.partir(id); return id }
    await L.allerA(BORD)
    await L.attendre(0.3)
    await L.bondir([FOND])
    await L.noir(true)
    return id
  },
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, lecture: false, margot: margot.racine.visible, fenetre: Math.round(ouverture * 100) / 100, plume: plume.racine.position.toArray().map((x) => Math.round(x * 100) / 100) }),
})
