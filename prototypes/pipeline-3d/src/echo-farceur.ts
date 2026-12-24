// Jeu annexe 9, l'écho farceur (les grottes, Mamie Bérénice ; lot JA11). L'écho renvoie trois phrases de Mamie avec un mot changé d'un
// son : l'enfant l'écoute, et retrouve le vrai mot parmi trois plaques qu'il lit. À la fin, l'écho dit le nom de la mascotte ; il le
// redira à chaque passage dans la galerie (src/grottes-jeu.ts). Les textes : echo-farceur.textes.ts.
import { Color, Vector3 } from 'three'
import { chargerPolice, DEBOUT, PageAnnexe, type Replique } from './annexe-page'
import { annexes } from './annexes'
import { Camera } from './camera'
import { ajouter, lire as lireDecor, placer } from './decor'
import { ACCUEIL, APPRIVOISE, AUTRE_MOT, BIEN, CONSIGNE, ECHO_NOM, FIN, INDICE, JE_CRIE, MOT_DE_L_ECHO, PARTIES, phraseDe, REDIT } from './echo-farceur.textes'
import { Echo, tinter } from './echo'
import { jouerSon } from './farces'
import { monterEntree, monterGalerie } from './grottes-monde'
import { aZ, CHEMINS, le_long } from './grottes-relief'
import { pourHeros } from './heros-textes'
import type { ObjetLieu } from './navigation'
import { Plaques } from './plaques'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER_ENTREE from '../scene/grottes-entree.decor.json'
import FICHIER_GALERIE from '../scene/galerie.decor.json'

const GLB = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.glb', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.glb', '../modele/objets/grottes_*.glb', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.glb', '../modele/objets/grenier_chauve_souris*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.png', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.png', '../modele/objets/grottes_*.png', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.png', '../modele/objets/grenier_chauve_souris*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.json', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.json', '../modele/objets/grottes_*.json', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.json', '../modele/objets/grenier_chauve_souris*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolice()

// ─── La galerie, juste avant le carrefour ; la lumière de Mamie ; les trois plaques ──────────────────
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.orbit.enabled = false
R.camera.fov = 50
R.camera.updateProjectionMatrix()
R.monde.background = new Color('#040306')
const DECOR = [...lireDecor(FICHIER_ENTREE), ...lireDecor(FICHIER_GALERIE)]
const MAMIE = 'mamie-berenice'
const T = await Tableau.monter(ajouter({ nom: 'echo', meubles: [], objets: [], jeu: 0.002, personnages: [
  { id: 'plume', modele: 'plume', en: [0, 0] }, { id: 'berenice', modele: 'berenice', en: [0, 0] },
] } as unknown as DefTableau, DECOR), res)
placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string): Objet => T.meubles.get(id)!
const plume = T.persos.get('plume')!, mamie = T.persos.get('berenice')!
monterEntree(R, M)              // (elle range les modèles qu'elle sème ; on ne la montre pas)
const G = monterGalerie(R, M, plume.racine)
R.monde.add(G.groupe)
G.entrer(true)
G.derouler(0)
G.lumiere.cible = null
;(G.lumiere.o as { force?: number }).force = 15
G.lumiere.lumiere.position.set(0.3, 1.75, -7.6)
const sol = (_x: number, z: number) => le_long(CHEMINS.entree, aZ(CHEMINS.entree, z)).p.y
const P3 = new Plaques(R, 3, { largeur: 0.68, hauteur: 0.34, haut: 0.92 })
// (Téléphone debout : l'image est étroite, les trois plaques sont l'une au-dessus de l'autre sur le même poteau.)
P3.poser(DEBOUT ? [0.36, -0.09, -0.54].map((y, i) => [0.34, sol(0.34, -9.6) + y, -9.6 + i * 0.012, 0]) : ([[-0.34, -9.6, 0.16], [0.44, -9.75, 0], [1.22, -9.6, -0.16]] as const).map(([x, z, l]) => [x, sol(x, z), z, l]))
const echo = new Echo(plume.racine)
for (const l of [G.groupe, P3.groupe]) echo.brancher(l)

const P = new PageAnnexe({
  jeu: 'echo', titre: 'L’écho farceur', telles: true, place: [-0.2, -7.9, 2.9], R, cam: new Camera(R), plume, autres: { [MAMIE]: mamie }, sol, M: (id) => T.meubles.get(id),
  image: (t, dt) => { G.image(t, dt); echo.image(dt); P3.image(dt) },
  vues: { large: [0.45, 1.55, -5.3, 0.35, 0.75, -9.2], plaques: [0.44, 1.5, -7.1, 0.44, 0.98, -9.7] },
  vuesDebout: { large: [0.4, 1.5, -5.6, 0.35, 0.95, -9.2], plaques: [0.42, 1.5, -6.5, 0.34, 1.12, -9.6] },
  choses: Object.fromEntries([0, 1, 2].map((i) => [`plaque.${i}`, { objets: [`plaque.${i}`] }])),
})
const { L } = P
for (let i = 0; i < 3; i++) L.enPlus[`plaque.${i}`] = { racine: P3.planches[i] } as ObjetLieu
P.poser(MAMIE, 0.95, -8.2, -2.7)
const vieMamie = L.vies.get(mamie)!, viePlume = L.vies.get(plume)!
const FOND = new Vector3(0.3, 1.2, -11.6)

/** L'écho : le tintement, l'onde qui revient du fond, puis sa voix. Le mot changé ne s'écrit pas. */
async function lEcho(r: Replique, ecrit?: string): Promise<void> {
  if (P.sons) tinter(620, 0.3, 0.5, 2)
  echo.sonner(FOND, plume.racine.position)
  await L.attendre(0.5)
  await P.dire(r, false, ecrit)
}
/** Une phrase : l'enfant touche une plaque, jusqu'au vrai mot. */
async function unePhrase(k: number): Promise<void> {
  const p = PARTIES[P.fois % PARTIES.length][k], dit: Replique = { qui: 'echo', texte: phraseDe(p, p.echo) }
  const ecrire = () => lEcho(dit, phraseDe(p, '……'))
  // Les plaques changent de place d'une phrase à l'autre (jamais la bonne deux fois au même endroit).
  const mots = [p.vrai, p.echo, p.autre], ordre = mots.map((_, i) => mots[(i + k + P.fois + 1) % 3])
  await P3.ecrire(ordre)
  P.noter(`plaques : ${ordre.join(', ')}`)
  await ecrire()
  await L.voir('plaques', 1.2)
  if (!k) await P.dire(CONSIGNE, true)
  const reste = [0, 1, 2]
  for (let essais = 0; ;) {
    const attente = L.toucher(reste.map((i) => `plaque.${i}`), false)
    relancer(attente, DELAIS.map((apres) => ({ apres, dire: () => P.dire(REDIT, true).then(ecrire) })), () => !!L.parle)
    const i = Number((await attente).slice(7)), mot = ordre[i]
    P.voix.couper()
    P.noter(`touché : ${mot}`)
    if (mot === p.vrai) { P3.bouger(i, 'juste'); break }
    essais++
    P3.bouger(i, 'non')
    if (P.sons) jouerSon('toc')
    void vieMamie.jouer('non')
    await P.dire(mot === p.echo ? MOT_DE_L_ECHO : AUTRE_MOT)
    if (essais > 1) { reste.splice(reste.indexOf(i), 1); P3.ranger(i) } else await P.dire(INDICE)
    await ecrire()
  }
  if (P.sons) jouerSon('scintille')
  void viePlume.jouer('joie')
  await P.dire(BIEN[k])
  await P.dire({ qui: MAMIE, texte: phraseDe(p, p.vrai) })
}

P.demarrer('large', async () => {
  await P.direTout(ACCUEIL)
  for (let k = 0; k < 3; k++) await unePhrase(k)
  await P3.ecrire(['', '', ''])
  await L.voir('large', 1.4)
  await P.direTout(FIN)
  void viePlume.jouer('saluer')
  await P.dire(JE_CRIE)
  await lEcho({ ...ECHO_NOM, texte: pourHeros(ECHO_NOM.texte) })
  void vieMamie.jouer('joie')
  await P.dire(APPRIVOISE)
  annexes.noter('echo', true)
  await P.gagner()
  return true
})
P.robot(() => ({ phrases: PARTIES[P.fois % PARTIES.length], plaques: P3.mots }))
