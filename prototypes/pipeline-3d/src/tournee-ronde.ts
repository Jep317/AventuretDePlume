// Le courrier du jour, sur la place : la ronde au nez rouge (d10-3), la course de Milo (d5-3), et ceux qui y sont le soir.
import { params } from './page'
import { Mesh, MeshStandardMaterial, Raycaster, SphereGeometry, Vector3 } from 'three'
import { jalonner } from './navigation'
import type { Trajet } from './envolee'
import { jouerSon } from './farces'
import { BOULANGERIE, type PageTournee } from './tournee-page'

export function monterRonde(page: PageTournee) {
  const RONDE = 'courrier.d10-3'
  const MILIEU_RONDE = new Vector3(1.1, 0, 1.7), RAYON_RONDE = 1.15, TOUR = 5.5
  /** Au bout du bec ou du museau, quel que soit le héros : là où un rayon tiré de face touche le plus en avant. */
  function mettreLeNez(): void {
    if (!page.nezRouge) {
      const y = page.plume.fiche.ancres.yeux, haut = y && 'sommetL' in y ? (y.sommetL as number[])[1] : page.plume.position('head').y + 0.1
      const r = new Raycaster(), vers = new Vector3(0, 0, -1).transformDirection(page.plume.racine.matrixWorld)
      let bout: Vector3 | null = null
      for (let i = 0; i < 8; i++) {
        const de = new Vector3(0, haut - 0.018 * i, 1)
        r.set(page.plume.versMonde(de), vers)
        const p = r.intersectObject(page.plume.peau, false)[0]?.point
        const q = p && page.plume.duMonde(p.clone())
        if (q && (!bout || q.z > bout.z)) bout = q
      }
      if (!bout) return
      page.nezRouge = new Mesh(new SphereGeometry(0.052, 20, 14), new MeshStandardMaterial({ color: '#E2342B', roughness: 0.35 }))
      page.nezRouge.name = 'nez-rouge'
      page.nezRouge.castShadow = true
      page.nezRouge.position.copy(page.plume.versMonde(bout))
      page.R.monde.add(page.nezRouge)
      page.plume.os.head.attach(page.nezRouge)
    }
    page.nezRouge.visible = true
  }
  async function laRonde(n: number): Promise<void> {
    const place = (a: number) => MILIEU_RONDE.clone().add(new Vector3(RAYON_RONDE * Math.cos(a), 0, RAYON_RONDE * Math.sin(a)))
    const versLeMilieu = (p: Vector3) => Math.atan2(MILIEU_RONDE.x - p.x, MILIEU_RONDE.z - p.z)
    const [A, B, C] = [0, 1, 2].map((i) => (i * Math.PI * 2) / 3)
    page.vuDePres = true
    void page.cam.aller([1.3, 2.5, 7.4, 1.2, 0.55, 1.4], 1.2)       // plus près : le plan large coupe le devant de la ronde
    mettreLeNez()
    await Promise.all([page.faireMarcher('rosalie', [place(A)], versLeMilieu(place(A))), page.faireMarcher('milo', [place(C)], versLeMilieu(place(C)))])
    page.encore(n)
    await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), place(B)], 0.45))
    page.encore(n)
    if (!params.has('muet')) jouerSon('chanson')
    // Un tour entier, tous au même pas : personne ne se rattrape.
    const tour = (a0: number, dephase: number): Trajet => ({ duree: TOUR, a: (t) => {
      const u = Math.min(1, t / TOUR), pos = place(a0 + Math.PI * 2 * u * u * (3 - 2 * u)), saut = u < 1 ? Math.abs(Math.sin((t + dephase) * 6)) : 0
      const l = versLeMilieu(pos)
      pos.y = 0.09 * saut * Math.min(1, t, (TOUR - t) * 2 + 0.001)
      return { pos, accroupi: 0, enLair: pos.y > 0.02, lacet: l, fini: u >= 1 }
    } })
    await Promise.all([
      ...([['rosalie', A], ['milo', C]] as const).map(([id, a]) => new Promise<void>((tenir) => { page.marches.set(id, { s: tour(a, 0), t: 0, lacet: versLeMilieu(place(a)), tenir }) })),
      new Promise<void>((tenir) => { page.trajet = { s: tour(B, 0), t: 0, tenir } }),
    ])
    page.encore(n)
    // Chacun reprend sa place de la soirée.
    await Promise.all(SUR_LA_PLACE.map(([id, , x, z, l]) => page.faireMarcher(id, [new Vector3(x, 0, z)], l)))
    page.encore(n)
    page.versLacet = 0.3
  }
  /** Le soir, Rosalie et Milo sont sur la place (jeu.ts), pas chez eux ; Milo assez au fond pour ne pas être sous le bouton « Attendre ». */
  const SUR_LA_PLACE: [string, string, number, number, number][] = [['rosalie', 'boulangerie', 3.5, 0.45, -0.35], ['milo', 'rue', 1.75, 0.3, -0.3]]
  async function leSoirDuCourrier(): Promise<void> {
    if (page.etat.moment !== 'soir' || !page.etat.lieu.startsWith('village.') || page.etat.lieu === 'village.poste') return
    const place = await page.decorDe('village.place')
    for (const [id, chez, x, z, l] of SUR_LA_PLACE) {
      if (page.etat.lieu !== 'village.place' && page.cleDe(page.etat.lieu) !== chez) continue
      // De la boulangerie, on ne la voit pas (elle est sur la place, derrière la caméra) : sinon elle remplit l'image.
      const loin = page.etat.lieu === BOULANGERIE ? 4 : 0
      page.inviter(id, await page.decorDe(chez === 'rue' ? 'village.rue-de-mirabou' : 'village.boulangerie'), place, new Vector3(x, 0, z + loin), l)
    }
  }
  /** La course de Milo (d5-3), sur le devant de la place : aller et retour côte à côte ; Plume reste à sa droite. */
  async function course(n: number): Promise<void> {
    const p = (x: number, z: number) => new Vector3(x, 0, z)
    if (!params.has('muet')) jouerSon('sifflet')
    void page.cam.aller(page.planLarge(), 0.8)
    await Promise.all([
      page.faireMarcher('milo', [p(1.5, 1.9), p(-3.0, 2.0), p(1.5, 1.9), p(1.75, 0.3)], -0.3),
      page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), p(-2.8, 1.1), p(0.9, 1.2)], 0.45)),
    ])
    page.encore(n)
    page.lacet = 0.6
  }

  return { leSoirDuCourrier, RONDE, course, laRonde }
}
