// Le courrier du jour, au port : Margot sur sa caisse, l'âne un mardi (d1-3), le cheval et le chien (d6-1).
import { params } from './page'
import { Vector3 } from 'three'
import { jourDeLaSemaine, motsFaitsAujourdhui, lettresEnMain } from '../../../src/adventure/courrier/jeu'
import { jalonner } from './navigation'
import { obstaclesDes, Tableau } from './tableau'
import { Vivant } from './vie'
import { jouerSon } from './farces'
import { type Gens, PONTON, type PageTournee } from './tournee-page'

export function monterVisiteurs(page: PageTournee) {
  /** Le mot qui les fait venir, son jour, et où ils se tiennent (repère du quai : hors des chemins, sans cacher Plume ni les caisses, qui se touchent aussi : le chien assez en avant). */
  const VISITEURS: Record<string, { mot?: string; jour?: string; en: [number, number]; y?: number; lacet: number }> = {
    // Margot guette les nouvelles, perchée sur la plus haute caisse, toute la journée (sa lettre : d9-2) ; le soir, elle n'y est plus.
    // (Sur le banc ou les tonneaux, elle cachait un chemin ; ici, on touche encore les caisses et le téléphone sous elle.)
    margot: { en: [0.694, -0.618], y: 0.56, lacet: 0.1 },
    ane: { mot: 'courrier.d1-3', jour: 'mardi', en: [-0.92, -0.25], lacet: 0.3 },
    cheval: { mot: 'courrier.d6-1', en: [1.5, 1.0], lacet: -0.35 },
    chien: { mot: 'courrier.d6-1', en: [0.85, 1.42], lacet: -0.2 },
  }
  const venus = new Map<string, Gens>()
  /** Ils ne sont fabriqués dans la page que si leur mot est là : les autres journées ne les attendent pas. */
  async function faireVenir(): Promise<void> {
    if (!page.etat.lieu.startsWith('port.') || page.etat.lieu === PONTON) return
    const la = new Set([...lettresEnMain(page.etat), ...motsFaitsAujourdhui(page.etat)]), quai = await page.decorDe('port.quai')
    for (const [id, v] of Object.entries(VISITEURS)) {
      if (venus.has(id) || (v.mot && !la.has(v.mot))) continue
      const T = await Tableau.monter({ nom: id, meubles: [], objets: [], personnages: [{ id, modele: id, en: v.en, lacet: v.lacet }], jeu: 0.002 }, page.res)
      await page.R.habiller(T, (c) => page.PNG['../modele/' + c])
      const b = T.persos.get(id)!, pres = obstaclesDes(() => [...quai.T.meubles.values()].map((m) => m.racine))
      quai.groupe.add(b.racine)
      b.obstacles = () => pres(b)
      venus.set(id, { b, vie: new Vivant(b, { graine: 40 + venus.size, repertoire: page.REPERTOIRES[id], calme: id === 'chien' ? 4 : 8 }) })
    }
  }
  /** Là, ou pas là : parmi les gens du quai seulement quand on doit les voir. */
  function majVisiteurs(): void {
    const quai = page.decors.get('quai')
    if (!quai) return
    const enMain = lettresEnMain(page.etat), faits = motsFaitsAujourdhui(page.etat)
    for (const [id, g] of venus) {
      const v = VISITEURS[id], la = !v.mot ? page.etat.moment !== 'soir' : faits.includes(v.mot) || (enMain.includes(v.mot) && (!v.jour || jourDeLaSemaine(page.etat) === v.jour))
      g.b.racine.visible = la
      if (la === quai.gens.has(id)) continue
      if (la) quai.gens.set(id, g); else quai.gens.delete(id)
      g.b.racine.position.set(v.en[0], v.y ?? 0, v.en[1])
      g.b.racine.rotation.y = v.lacet
    }
  }
  /** Le cheval et le chien sont devant elle : Plume reste derrière leur piste, tournée vers eux (près d'eux, le chien la cachait). */
  async function saluerLesVisiteurs(n: number): Promise<void> {
    page.vuDePres = true
    void page.cam.aller([0.3, 1.75, 5.0, 0.4, 0.5, 0.75], 1.4)
    await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), new Vector3(0.25, 0, 0.3)], 0.45))
    page.encore(n)
    page.lacet = 0.95
  }
  /** Le cheval et le chien (d6-1) : un aller et retour au galop sur le devant du quai, l'un derrière l'autre, sans se croiser. */
  async function galop(n: number): Promise<void> {
    const p = (x: number, z: number) => new Vector3(x, 0, z), son = (s: 'ouaf' | 'hennit') => { if (!params.has('muet')) jouerSon(s) }
    son('hennit')
    await Promise.all([page.faireMarcher('chien', [p(-0.95, 1.42)], 1.2), page.faireMarcher('cheval', [p(-0.35, 1.05)], 1.2)])
    page.encore(n)
    son('ouaf')
    await Promise.all(['cheval', 'chien'].map((id) => page.faireMarcher(id, [p(...VISITEURS[id].en)], VISITEURS[id].lacet)))
    page.encore(n)
    void venus.get('chien')?.vie.jouer('joie')
    son('ouaf')
  }
  /** Plume, au bord du quai, tournée vers le bateau qui arrive. */
  const versLeLarge = () => { const o = page.decor!.objet('voilier')!.racine.position, p = page.plume.racine.position; return Math.atan2(o.x - p.x, o.z - p.z) }

  return { faireVenir, majVisiteurs, saluerLesVisiteurs, versLeLarge, galop }
}
