// Au pont, le matin après la tempête, sans le vieux plan (lot TJ-R) : les deux mots, et trois dessins de barrage.
import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { step, waiting } from '../../../src/adventure/noyau/actions'
import type { Geste } from '../../../src/adventure/noyau/gestes'
import { hauteur } from './riviere-relief'
import type { PagePont } from './pont-page'

export function monterDeuxMots(page: PagePont) {

  // ─── Lot TJ-R : le matin après la tempête, sans le vieux plan : les deux mots, trois dessins de barrage ─────────────
  const DESSINS = (page.ix.defis.get('les-deux-mots')!.attendu as { parmi: string[] }).parmi
  /** Un dessin de barrage au crayon, sur papier (la réponse est une image : aucun mot). Les trois dans le même style ;
   *  l'eau coule de gauche (amont) à droite. */
  function dessiner(id: string): CanvasTexture {
    const c = document.createElement('canvas')
    c.width = 320; c.height = 224
    const g = c.getContext('2d')!
    g.fillStyle = '#F4EBD6'; g.fillRect(0, 0, c.width, c.height)
    g.lineCap = 'round'; g.lineJoin = 'round'
    const eau = (x0: number, x1: number, haut: number) => {
      g.fillStyle = 'rgba(90,150,205,0.55)'; g.fillRect(x0, haut, x1 - x0, 182 - haut)
      g.strokeStyle = '#3E78B0'; g.lineWidth = 3
      for (let y = haut + 12; y < 178; y += 22) { g.beginPath(); for (let x = x0 + 6; x < x1 - 6; x += 4) g.lineTo(x, y + Math.sin(x / 9) * 3); g.stroke() }
    }
    const fleche = (x0: number, x1: number, y: number) => {
      g.strokeStyle = '#2F5F8F'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x1 - 12, y - 9); g.lineTo(x1, y); g.lineTo(x1 - 12, y + 9); g.stroke()
    }
    const mur = (x: number, haut: number, trou = false) => {
      g.fillStyle = '#9A6B3F'; g.strokeStyle = '#4A3020'; g.lineWidth = 3
      const parts = trou ? [[haut, 120], [152, 182]] : [[haut, 182]]
      for (const [a, b] of parts) { g.fillRect(x - 14, a, 28, b - a); g.strokeRect(x - 14, a, 28, b - a); for (let y = a + 14; y < b; y += 14) { g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.stroke() } }
    }
    if (id === 'grand-barrage') { eau(14, 146, 46); eau(174, 306, 172); mur(160, 34) }
    else if (id === 'pas-de-barrage') { eau(14, 306, 152); fleche(110, 210, 142) }
    else { eau(14, 146, 104); eau(174, 306, 140); eau(146, 174, 124); mur(160, 96, true); fleche(130, 214, 137) }
    g.strokeStyle = '#6B4A2B'; g.lineWidth = 5; g.beginPath(); g.moveTo(14, 184); g.lineTo(306, 184); g.stroke()
    const t = new CanvasTexture(c)
    t.colorSpace = 'srgb'
    t.anisotropy = 4
    return t
  }
  /** Les trois dessins, sur de petits panneaux de bois plantés devant le tas de poutres (comme les étiquettes de la passe). */
  function planterDessins(): void {
    const bois = new MeshStandardMaterial({ color: '#B98A5A', roughness: 0.85 })
    const en: [number, number] = [-7.6, 3.95], pas: [number, number] = [0.52, 0.02]
    DESSINS.forEach((id, k) => {
      page.ajouts[`dessin.${id}`]?.removeFromParent()
      const g = new Group()
      const x = en[0] + k * pas[0], z = en[1] + k * pas[1]
      g.position.set(x, Math.max(0, hauteur(x, z)), z)
      const pied = new Mesh(new CylinderGeometry(0.014, 0.016, 0.34, 8), bois)
      pied.position.y = 0.17
      const panneau = new Mesh(new BoxGeometry(0.47, 0.35, 0.016), bois)
      panneau.position.y = 0.48
      const image = new Mesh(new BoxGeometry(0.43, 0.3, 0.002), new MeshStandardMaterial({ map: dessiner(id), roughness: 0.9 }))
      image.position.set(0, 0.48, 0.0095)
      for (const m of [pied, panneau]) { m.castShadow = true; m.receiveShadow = true }
      g.add(pied, panneau, image)
      g.lookAt(new Vector3(page.VUES.passe[0], g.position.y, page.VUES.passe[2]))
      page.ouest.add(g)
      page.ajouts[`dessin.${id}`] = g
    })
  }
  /** Sans le vieux plan : Augustin et Firmin écrivent chacun un mot, Plume les lit ; trois dessins ; le moteur juge. */
  async function lesDeuxMots(): Promise<void> {
    page.jouer('les-deux-mots')
    await page.derouler()
    planterDessins()
    page.montrerRelire(page.DEUX_MOTS)
    void page.voir('passe', 1.2)
    for (;;) {
      const t = await page.attendreToucher(DESSINS.map((id) => ({ vers: `dessin:${id}`, objets: [`dessin.${id}`] })))
      const issue = t.vers.slice(7)
      const w = waiting(page.H, page.etat, page.ctx)!
      const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
      page.etat = step(page.H, page.etat, page.ctx, issue)
      page.noter(`touché : le dessin « ${issue} » → ${o2.aide ? 'aide' : 'juste'}`)
      if (!o2.aide) break
      if (o2.dit) await page.dire(o2.dit.qui, o2.dit.texte, true, 'non')
    }
    page.montrerRelire(null)
    for (const id of DESSINS) page.ajouts[`dessin.${id}`].visible = id === 'barrage-bas-avec-passe'
    page.jouerTous(['firmin', 'augustin'], 'joie')
    await page.derouler()
    for (const id of DESSINS) page.ajouts[`dessin.${id}`].visible = false
    page.M('deux-mots').racine.visible = false
    await page.chantierATrois()
  }

  return { lesDeuxMots }
}
