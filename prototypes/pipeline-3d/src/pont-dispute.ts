// Au pont : la dispute d'Augustin et de Firmin, les grosses poutres qu'on tire chacun de son côté, Lola à la lucarne du moulin (lot J1).
import { Vector3 } from 'three'
import { EAU, hauteur } from './riviere-relief'
import type { PagePont } from './pont-page'

/** Le jeu de chaque réplique de la dispute (à l'arrivée, puis de près) : on voit qui parle, et à qui. `pose` : tenue
 *  pendant toute la réplique (le tas est à la gauche d'Augustin, à la droite de Firmin) ; `geste` : joué une fois ; `vue` : la caméra glisse vers celui qui parle. */
interface JeuDispute { vers: 'autre' | 'plume'; pose?: string; geste?: string; vue?: string }

export function monterDispute(page: PagePont) {
  function bout(id: 'augustin' | 'firmin', nom: 'bout.haut' | 'bout.bas'): Vector3 {
    const o = page.M(`poutre.${id}`)
    const a = o.fiche.accroches!.find((x) => x.nom === nom)!
    o.racine.updateMatrixWorld(true)
    return o.racine.localToWorld(new Vector3(...a.centre))
  }
  const axePoutre = (id: 'augustin' | 'firmin') => bout(id, 'bout.bas').sub(bout(id, 'bout.haut')).setY(0).normalize()
  /** Une place de la fiche du moulin (« lola » à la lucarne, « seuil » devant la porte), dans le monde. */
  function placeMoulin(nom: 'lola' | 'seuil'): { p: Vector3; lacet: number } {
    const m = page.M('moulin')
    const pl = (m.fiche as unknown as { places: Record<string, { en: [number, number]; lacet: number; sol?: number }> }).places[nom]
    m.racine.updateMatrixWorld(true)
    const p = m.racine.localToWorld(new Vector3(pl.en[0], pl.sol ?? 0, pl.en[1]))
    if (pl.sol === undefined) p.y = hauteur(p.x, p.z)
    return { p, lacet: m.racine.rotation.y + pl.lacet }
  }
  /** Lola à la lucarne (la lueur violette derrière elle) tant que le vieux plan n'est pas recollé ; sinon avec les autres. */
  function lolaALaLucarne(oui: boolean): void {
    if (oui) { const L = placeMoulin('lola'); page.amener('lola', 'riviere.rive-ouest', L.p, L.lacet) }
    else page.amener('lola', 'riviere.rive-ouest', new Vector3(page.PLACES.enfants[1][0], page.PASSE_Y, page.PLACES.enfants[1][1]), 0.82)
    page.lucarneVise = oui ? 1 : 0
    page.monde.lueur = oui
  }

  /** Arrivée revue (21/12, puis 22/12) : où Plume s'arrête au bout du chemin, puis pour écouter la dispute de près ; les
   *  deux voisins FACE À FACE sur la berge, chacun au bout haut de sa poutre (avant, Firmin parlait caché dans l'eau). */
  const PRES_DES_POUTRES: [number, number] = [-8.1, 3.0]
  /** Lili quitte sa place au garde-corps et y revient par le milieu du passage : pas au travers de Léo et de Lola. */
  const DEVANT_LES_AUTRES = () => [new Vector3(page.PLACES.enfants[2][0], page.PASSE_Y, 0.72), new Vector3(-5.3, page.PASSE_Y, 0.72)]
  /** Lili rejoint Plume, d'où qu'elle parte. `liliArrive` : son trajet, commencé pendant que Lola parle à la lucarne. */
  const AU_BAS_DU_PASSAGE: [number, number] = [-6.2, 1.1]
  async function liliVersPlume(chemin: Vector3[]): Promise<void> {
    const lili = page.B('lili'), pl = page.plume.racine.position
    await page.sautiller(lili, [...chemin, page.auSol(pl.x + 0.45, pl.z + 0.3)], 0.3)
    page.tourner(lili, pl)
  }
  const AU_BOUT_DU_CHEMIN: [number, number] = [-8.3, 0.95]
  const AUX_POUTRES: Record<'augustin' | 'firmin', [number, number]> = { augustin: [-6.75, 2.7], firmin: [-6.75, 3.95] }
  function auxPoutres(): void {
    for (const id of ['augustin', 'firmin'] as const) page.amener(id, 'riviere.rive-ouest', page.auSol(...AUX_POUTRES[id]), 0)
    faceAFace()
  }
  function faceAFace(): void { page.tourner(page.augustin, page.auSol(...AUX_POUTRES.firmin)); page.tourner(page.firmin, page.auSol(...AUX_POUTRES.augustin)) }
  const DISPUTE: Record<string, JeuDispute> = {
    'Non, Firmin ! Ce sont mes poutres !': { vers: 'autre', pose: 'montrerL', geste: 'trepigner', vue: 'querelle-augustin' },
    'Si, Augustin ! Je les prends !': { vers: 'autre', pose: 'montrerR', geste: 'trepigner', vue: 'querelle-firmin' },
    'Non ! Tu ne les prends pas !': { vers: 'autre', geste: 'battre', vue: 'querelle-augustin' },
    'Mon pont… La crue l’a emporté !': { vers: 'plume', pose: 'triste' },
    'Un pont ? Moi je fais ça en une heure !': { vers: 'autre', geste: 'diriger' },
    'Toi, tu vas encore boucher ma rivière avec ton barrage !': { vers: 'autre', pose: 'montrerL' },
    'Ces poutres sont à mon pont !': { vers: 'autre', pose: 'montrerL', geste: 'trepigner' },
    'Non, il me les faut pour mon barrage !': { vers: 'autre', geste: 'battre' },
    'Avec les poutres, je refais mon pont. Le petit train pourra passer !': { vers: 'autre', pose: 'montrerL' },
    'Avec les poutres, je refais mon barrage. Ma hutte sera au sec !': { vers: 'autre', pose: 'montrerR' },
  }
  /** Dit une réplique de la dispute : celui qui parle se tourne vers l'autre (ou vers Plume) et joue ; l'autre fait non. */
  async function direDispute(qui: 'augustin' | 'firmin', texte: string, d: JeuDispute): Promise<void> {
    const vie = page.gens.get(qui)!.vie
    faceAFace()
    if (d.vers === 'plume') page.tourner(page.B(qui), page.plume.racine.position)
    else void page.gens.get(qui === 'augustin' ? 'firmin' : 'augustin')!.vie.jouer('non', 0.8)
    if (d.vue) void page.voir(d.vue, 0.7)
    if (d.pose) vie.tenir(d.pose, 1, 0.3)
    if (d.geste) void vie.jouer(d.geste)
    await page.dire(qui, texte)
    if (d.pose) vie.tenir(d.pose, 0)
  }
  /** Firmin, s'il est sur la berge, retourne à l'eau (avant de nager ailleurs). */
  async function firminALEau(): Promise<void> {
    if (page.nageurs.has('firmin') || !page.ICI(page.firmin)) return
    // Il contourne le tas de poutres par l'aval (22/12 : il passait au travers).
    await page.sautiller(page.firmin, [page.auSol(-6.7, 4.75), page.auSol(-5.75, 4.75)], 0.3)
    page.amener('firmin', 'riviere.rive-ouest', new Vector3(-5.3, EAU, 4.75), page.lacets.get(page.firmin) ?? 0, true)
  }

  return { AU_BOUT_DU_CHEMIN, liliVersPlume, DEVANT_LES_AUTRES, AU_BAS_DU_PASSAGE, PRES_DES_POUTRES, auxPoutres, bout, axePoutre, lolaALaLucarne, DISPUTE, direDispute, firminALEau, placeMoulin }
}
