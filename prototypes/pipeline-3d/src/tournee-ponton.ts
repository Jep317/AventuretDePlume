// Le courrier du jour, au ponton des loutres (d4-1, d7-1, d7p-3 et m-7-1) : le bateau, sa corde, l'horloge (courrier-ponton.ts).
import { $, params } from './page'
import { Vector3, type PerspectiveCamera } from 'three'
import { lettresEnMain } from '../../../src/adventure/courrier/jeu'
import { DEPART_DU_TOUR, HORLOGE as HORLOGE_DU_MOT, HORLOGE_AIDE } from '../../../src/adventure/courrier/jeu.textes'
import { vueDePres } from './lire'
import { jalonner } from './navigation'
import { mettreTenue, rayon as objetsDuVestiaire, tenueDeLHistoire } from './vestiaire'
import { jouerSon, type Son } from './farces'
import type { Gens, PageTournee } from './tournee-page'

export function monterPonton(page: PageTournee) {

  // ─── Le ponton des loutres (petits mots d4-1, d7-1, d7p-3 et m-7-1 ; src/courrier-ponton.ts) ────────────────────────
  /** Où Plume se met devant chaque chose (x, z, lacet), par le milieu des planches, et la vue de près. */
  const AU_PONTON: Record<string, { en: [number, number, number]; vue: number[] }> = {
    bateau: { en: [1.15, 0.1, 0.9], vue: [4.3, 1.75, 5.6, 1.9, 0.1, 0.5] },
    bitte: { en: [3.55, -0.22, 0.6], vue: [5.6, 1.35, 3.6, 3.1, 0.15, 0.6] },
    horloge: { en: [0.35, 0.12, Math.PI - 0.1], vue: [1.5, 1.35, 3.1, 0.35, 0.5, -0.2] },
  }
  async function allerAuPonton(n: number, nom: string): Promise<void> {
    // (« Va voir si le bateau est attaché » : c'est la corde qu'on va voir.)
    const { en: [x, z, l], vue } = AU_PONTON[nom === 'bateau' && page.choisie === 'courrier.d7p-3' ? 'bitte' : nom]
    page.vuDePres = true
    void page.cam.aller(vue, 1.4)
    const p0 = page.plume.racine.position.clone().setY(0)
    await page.sautiller(jalonner([p0, ...(Math.abs(x - p0.x) > 1.5 ? [new Vector3(p0.x + Math.sign(x - p0.x) * 0.5, 0, -0.25), new Vector3(x - Math.sign(x - p0.x) * 0.5, 0, -0.25)] : []), new Vector3(x, 0, z)], 0.4))
    page.encore(n)
    page.lacet = l
  }
  /** L'anorak (la doudoune du vestiaire), par-dessus la tenue de l'enfant ; il s'ôte en quittant le ponton. */
  let enAnorak = false
  async function anorak(met: boolean): Promise<void> {
    if (met === enAnorak) return
    enAnorak = met
    // (La casquette de Barnabé, elle, est mise par la page, `porterCasquette` : elle reste sur sa tête.)
    // Elle a remplacé le chapeau du vestiaire : le remettre ici l'ôterait.
    const objets = await objetsDuVestiaire(page.plume.fiche.id), ou = (k: string) => objets[k.split(':')[0]]?.emplacement
    const tenue = await tenueDeLHistoire(page.plume.fiche.id).then((t) => (page.casquette ? [...t.filter((k) => ou(k) !== 'head'), 'casquette:marine'] : t))
    await mettreTenue(page.plume, met ? [...tenue.filter((k) => ou(k) !== objets.puffer?.emplacement), 'puffer:bleu'] : tenue, page.R.image)
  }
  /** Ce qui se voit quand le petit mot est fait. */
  async function motDuPonton(n: number, mot: string): Promise<void> {
    const P = page.ponton!, G = (id: string) => page.decor!.gens.get(id), son = (s: Son) => { if (!params.has('muet')) jouerSon(s) }
    if (mot === 'courrier.d4-1') {
      son('ploc')
      void G('ondine')?.vie.jouer('joie')
      await P.danser()
      son('plouf')
    } else if (mot === 'courrier.d7p-3') {
      // Une rafale : le bateau tire sur sa corde, qui tient bon.
      son('fiou')
      await P.tirer()
      son('grince')
    } else if (mot === 'courrier.d7-1') void G('perle')?.vie.jouer('joie')
    else if (mot === 'courrier.m-7-1') await tourEnBateau(n)
    page.encore(n)
  }
  /** Le tour en bateau (m-7-1) : l'anorak, à bord avec Ondine à la barre, le tour de la bouée, et retour aux planches. */
  async function tourEnBateau(n: number): Promise<void> {
    const P = page.ponton!, o = page.decor!.gens.get('ondine')!, p = (x: number, z: number) => new Vector3(x, 0, z)
    await anorak(true)
    page.encore(n)
    void page.viePlume.jouer('joie')
    // Perle fait de la place ; Ondine saute à la barre, loin du grand poteau ; Plume la suit, à l'avant.
    await page.faireMarcher('perle', [p(3.45, 0)], -1.2)
    await page.faireMarcher('ondine', [p(2.35, 0.42)], 0)
    await P.embarquer(o.b, 'barre')
    page.encore(n)
    await page.sautiller([page.plume.racine.position.clone().setY(0), p(1.45, 0.36), p(2.6, 0.3)])
    await P.embarquer(page.plume, 'avant')
    page.encore(n)
    // Ce que Perle a retenu de la traversée de l'histoire (jouer.ts, `&conduit=…`) : Ondine conduit seule, ou va doucement.
    const mot = params.get('conduit')
    if (mot === 'ondine' || mot === 'perle') { await page.dire(n, 'perle', DEPART_DU_TOUR[mot].texte); page.encore(n) }
    if (!params.has('muet')) jouerSon('plouf')
    void page.decor!.gens.get('perle')?.vie.jouer('saluer')
    void page.cam.aller([3.4, 2.9, 9.4, 5.6, -0.1, 2.4], 2.5)
    await P.tour()
    page.encore(n)
    void page.cam.aller(AU_PONTON.bateau.vue, 1.4)
    await P.debarquer(page.plume, 2.6, 0.3)
    await page.sautiller([p(2.6, 0.3), p(1.45, 0.2), p(1.15, 0.1)])
    page.encore(n)
    page.lacet = 0.9
    await P.debarquer(o.b, 2.35, 0.42)
    await Promise.all([page.faireMarcher('ondine', [p(1.9, 0.4)], 0.35), page.faireMarcher('perle', [p(3.05, 0.4)], -0.6)])
  }
  /** Mettre l'horloge à l'heure du petit mot (d7-1 : quinze heures) : vrai quand c'est la bonne, faux si l'enfant revient. */
  async function mettreLHorloge(n: number): Promise<boolean> {
    const P = page.ponton!, A = P.aiguilles, boite = $('#horloge-du-mot')
    await allerAuPonton(n, 'horloge')
    await anorak(true)                                          // « quand il fait froid sur le ponton, mets ton anorak »
    page.encore(n)
    await page.feter('joie', 0.5)
    await page.cam.aller(vueDePres(P.monde.horloge, 'cadran', page.R.camera as PerspectiveCamera, 1.35), 1.2, { brute: true })
    page.encore(n)
    page.voix.libre(page.dire(n, HORLOGE_DU_MOT.qui, HORLOGE_DU_MOT.texte, true))
    for (let essai = 0; ; essai++) {
      const lacher = A.saisir(page.canvas, page.R.camera as PerspectiveCamera, page.R.orbit)
      boite.hidden = false
      const id = await new Promise<string>((r) => boite.querySelectorAll('button').forEach((b) => (b.onclick = () => r(b.dataset.id!))))
      lacher()
      boite.hidden = true
      page.encore(n)
      if (id === 'revenir') { P.mettreHeure(page.etat.moment); return false }
      if (id === 'mot') { page.voix.couper(); await page.montrerLecture(page.choisie!, 'À lire :', true); page.encore(n); essai--; continue }
      page.noter(`l'horloge du ponton montre ${A.valeur(true)}`)
      if (A.valeur(true) === '15:00') break
      const aide = HORLOGE_AIDE[essai % HORLOGE_AIDE.length]
      page.voix.libre(page.dire(n, aide.qui, aide.texte, true))
    }
    if (page.etat.moment === 'matin') page.etat = page.aller(page.etat, { type: 'attendre', jusqua: 'apres-midi' })
    page.noter(`(l'heure passe) jour ${page.etat.jour}, ${page.etat.moment}`)
    return true
  }
  /** Les loutres sont au ponton toute la journée, pas le soir ; l'horloge dit l'heure ; le vent souffle avec son petit mot (d7p-3). */
  function majPonton(): void {
    const d = page.decors.get('ponton')
    if (!page.ponton || !d) return
    page.ponton.mettreHeure(page.etat.moment)
    page.ponton.vent = lettresEnMain(page.etat).includes('courrier.d7p-3') ? 0.5 : 0
    const la = page.etat.moment !== 'soir'
    for (const id of ['ondine', 'perle']) {
      const b = page.ponton.monde.T.persos.get(id)!
      b.racine.visible = la
      if (la) d.gens.set(id, loutres.get(id) ?? d.gens.get(id)!)
      else if (d.gens.has(id)) { loutres.set(id, d.gens.get(id)!); d.gens.delete(id) }
    }
  }
  const loutres = new Map<string, Gens>()

  return { anorak, majPonton, AU_PONTON, allerAuPonton, motDuPonton, mettreLHorloge }
}
