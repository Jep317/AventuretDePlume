// Dans la tournée, sur la place : l'ardoise de l'auberge, qui est à table et ce qu'on y sert (ardoise.ts).
import { ecrit, jouerArdoise, menuDuJour, type Menu } from './ardoise'
import { teinter } from './objets-volants'
import { plaque, poser as poserPlaque } from './etiquette'
import { Group, Mesh, Vector3 } from 'three'
import { AUBERGISTE } from '../../../src/adventure/histoire/prologue'
import { jalonner } from './navigation'
import { obstaclesDes } from './tableau'
import { BOULANGERIE, ENQUETE, PLACE, type PageTournee } from './tournee-page'

export function monterArdoise(page: PageTournee) {

  // L'auberge de la place : la table et l'ardoise, à gauche de sa porte. Vues du plan large, elles sont à droite de la
  // fontaine (qui cache ce qui est derrière elle, x < 1,2) et laissent la porte libre : Milo s'assoit à gauche.
  const A_TABLE: Record<string, [number, number, number]> = { hector: [2.22, -2.85, -1.35], milo: [0.66, -2.65, 1.3] }          // à un bras de la table, l'un et l'autre
  const LARGE_FONTAINE = [new Vector3(1.9, 0, -0.1), new Vector3(2.2, 0, -1.2)]
  /** De la porte du théâtre à la table, pour Hector : devant Lucien et les tonneaux. */
  const HECTOR_A_TABLE = [new Vector3(5.0, 0, -2.55), new Vector3(3.4, 0, -2.55), new Vector3(2.85, 0, -2.9)]
  /** Hector et Milo attendent leur menu. Quand la troupe est là, c'est elle qui les a empruntés à la rue : Milo vient à la
   *  table, Hector reste devant son théâtre et ne rejoint Milo que le temps du menu (jouerLArdoise). */
  async function mettreATable(): Promise<void> {
    page.aTable.clear()
    // (De la boulangerie aussi : la table se voit au fond.)
    if (!page.attendentLeMenu() || (page.ici.lieu === PLACE ? page.etat.enCours : page.ici.lieu !== BOULANGERIE)) return
    const rue = await page.decorDe('village.rue-de-mirabou'), place = await page.decorDe(PLACE)
    for (const [id, [x, z, l]] of Object.entries(A_TABLE)) {
      const ou = new Vector3(x, 0, z)
      if (!page.theatre?.a(id)) { if (!page.inviter(id, rue, place, ou, l)) continue } else if (id === 'hector') continue
      else preter(id, ou, l, place)
      page.aTable.add(id)
    }
  }
  /** Le soir du prologue, Rosalie est sur la place (fiches) : on peut encore lui rendre sa recette si on ne l'a pas fait. */
  async function rosalieLeSoir(): Promise<void> {
    // (Pendant l'enquête aussi, quand Plume lui rapporte le poème de Pépin.)
    if (!page.decor || page.ici.lieu !== 'village.place' || !(ENQUETE ? page.etat.moment === 'soir' && page.poemeADonner() : page.auDodo() && page.etat.sacoche.includes('lettre-recette'))) return
    page.inviter('rosalie', await page.decorDe('village.boulangerie'), page.decor, new Vector3(4.3, 0, -2.7), -0.5)
  }
  /** Plume va jusqu'à elle ; l'image s'approche de la porte. */
  async function allerALAuberge(n: number): Promise<void> {
    void page.cam.aller([1.9, 1.5, 1.2, 2.35, 0.95, -3.6], 1.6)
    await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), ...LARGE_FONTAINE, new Vector3(2.35, 0, -2.3)], 0.45))
    page.encore(n)
    const r = page.decor!.gens.get(AUBERGISTE)!.b.racine.position
    page.lacet = Math.atan2(r.x - page.plume.racine.position.x, r.z - page.plume.racine.position.z)
  }
  /** Quelqu'un de la troupe, prêté à la place (repère de la place). */
  function preter(id: string, ou?: Vector3, l?: number, d = page.decor!): void {
    const g = page.theatre!.preter(id, d.groupe)
    if (ou) g.b.racine.position.copy(ou)
    if (l !== undefined) g.b.racine.rotation.y = l
    const pres = obstaclesDes(() => [...d.T.meubles.values()].map((m) => m.racine))
    g.b.obstacles = () => pres(g.b)
    d.gens.set(id, g)
  }
  async function allerALaTable(n: number): Promise<void> {
    const ou = new Vector3(2.5, 0, -2.05), de = page.plume.racine.position.clone().setY(0)
    void page.cam.aller([1.25, 1.2, 0.2, 1.55, 0.6, -2.8], 1.4)
    await page.sautiller(jalonner([de, ...LARGE_FONTAINE, ou], 0.45))
    page.encore(n)
    page.lacet = Math.atan2(1.5 - ou.x, -2.75 - ou.z)
  }
  /** De la table à sa place dans le plan large, au large de la fontaine. */
  async function quitterLaTable(n: number): Promise<void> {
    void page.cam.aller(page.planLarge(), 0.9)
    await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), ...LARGE_FONTAINE.toReversed(), new Vector3(page.ici.plume[0], 0, page.ici.plume[1])], 0.45))
    page.encore(n)
    page.lacet = page.ici.plume[2]
  }
  /** Le menu écrit à la craie, et le plat sur la table (gardés d'une visite à l'autre). */
  let menuMontre = '', plat: Group | null = null, menuEcrit: Mesh | null = null
  function ecrireMenu(m: Menu): void {
    const o = page.decors.get('place')?.T.meubles.get('auberge.ardoise')
    if (!o) return
    const e = o.fiche.etiquettes!.find((x) => x.nom === 'menu')!
    menuEcrit?.removeFromParent()
    menuEcrit = poserPlaque(plaque(page.R.renderer, ecrit(m), 'Andika', e.largeur, e.hauteur, '#F4F1EA', null, 4, 'craie'), e)
    o.racine.add(menuEcrit)
  }
  const COULEURS_SAUCE = { miel: '#F2B233', chocolat: '#5A3018', moutarde: '#E3D21F' }
  async function dresser(m: Menu): Promise<Group> {
    const neuf = await page.lesPlats(), table = page.decors.get('place')!.T.meubles.get('auberge.table')!
    const g = neuf(`plat_${m.base}`), garni = neuf(`plat_${m.garni}`), sauce = neuf('plat_sauce'), haut = 0.075
    sauce.position.y = haut
    teinter(sauce, COULEURS_SAUCE[m.sauce])
    garni.position.y = haut + 0.004
    g.add(sauce, garni)
    g.position.set(...table.fiche.accroches!.find((a) => a.nom === 'plat')!.centre)
    g.scale.setScalar(1.45)
    plat?.removeFromParent()
    plat = g
    table.racine.add(g)
    return g
  }
  function majMenu(): void {
    const m = menuDuJour(), cle = m ? ecrit(m) : ''
    if (!m || cle === menuMontre || !page.decors.has('place')) return
    menuMontre = cle
    ecrireMenu(m)
    void dresser(m)
  }
  async function jouerLArdoise(n: number): Promise<void> {
    // Hector quitte son rideau pour la table, et y retourne après.
    const venu = !page.aTable.has('hector') && !!page.theatre?.a('hector')
    const [x, z, l] = A_TABLE.hector
    if (venu) { preter('hector'); void page.faireMarcher('hector', [...HECTOR_A_TABLE, new Vector3(x, 0, z)], l) }
    const auPas = ([x, z]: [number, number], l: number) => page.suspendre(page.faireMarcher(AUBERGISTE, [new Vector3(x, 0, z)], l))
    const pres = auPas(page.PRES_DE_L_ARDOISE, 0.05)
    const fait = await page.suspendre(jouerArdoise({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      approcher: () => page.suspendre(allerALaTable(n)),
      jour: page.etat.jour,
      ecrire: async (m) => {
        menuMontre = ecrit(m)
        plat?.removeFromParent()
        await page.cam.aller([1.2, 1.25, -2.0, 1.25, 0.68, -3.65], 1.0)
        ecrireMenu(m)
        await page.attendre(2.6)
        await page.cam.aller([1.25, 1.35, -0.35, 1.5, 0.66, -2.8], 1.0)   // Suzette parle : la main ne passe pas devant le menu
      },
      servir: async (m) => {
        const g = await dresser(m), y = g.position.y
        void page.cam.aller([1.25, 1.35, -0.35, 1.5, 0.66, -2.8], 1.0)
        await page.volants.animer(0.7, (u) => { g.scale.setScalar(1.45 * Math.max(0.01, 1 - (1 - u) ** 3)); g.position.y = y + 0.25 * (1 - u) ** 2 })
      },
      gouter: async (qui) => {
        const g = page.decor?.gens.get(qui)
        g?.vie.tenir('pencher', 0.8, 0.25)
        await page.attendre(0.7)
        g?.vie.tenir('pencher', 0, 0.25)
        await page.attendre(0.35)
      },
    }))
    page.encore(n)
    page.noter(fait ? 'le menu du jour est écrit' : 'l’ardoise : une autre fois')
    const retour = venu ? page.suspendre(page.faireMarcher('hector', [...HECTOR_A_TABLE.toReversed(), page.theatre!.devantLaPorte()], 0.12).then(() => { page.encore(n); page.marches.delete('hector'); page.theatre!.reprendre('hector') })) : null
    const chezElle = pres.then(() => auPas(page.SEUIL_AUBERGE, -0.35)).then(() => { page.marches.delete(AUBERGISTE) })
    await quitterLaTable(n)
    await retour
    await chezElle
  }

  return { jouerLArdoise, allerALaTable, quitterLaTable, preter, mettreATable, rosalieLeSoir, majMenu, allerALAuberge }
}
