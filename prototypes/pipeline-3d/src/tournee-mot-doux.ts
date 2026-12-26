// Dans la tournée, rue de Mirabou : le mot doux de Mila, qu'on glisse dans une boîte aux lettres ou qu'on donne en main (mot-doux.ts).
import { $ } from './page'
import { A_QUI } from './mot-doux.textes'
import { DELAIS, relancer } from './relance'
import { dernierMot, tenirMot } from './mot-doux'
import { DoubleSide, Mesh, MeshStandardMaterial, Shape, ShapeGeometry } from 'three'
import type { Touchable } from './navigation'
import type { PageTournee } from './tournee-page'

export function monterMotDoux(page: PageTournee) {
  /** Le dernier mot est donné à la personne elle-même, pas à sa boîte. */
  let enMain = false
  /** Le mot en main, on longe la rue de près : toucher une boîte l'y glisse, toucher quelqu'un le lui donne, comme les lettres
   *  de la tournée (Jérémie, 26/12). */
  async function choisirBoite(n: number, mot: string): Promise<string | null> {
    let arreter: (r: 'changer' | null) => void = () => {}
    const arret = new Promise<'changer' | null>((r) => (arreter = r))
    const tenu = tenirMot(mot, () => arreter('changer'), () => arreter(null))
    page.lacherMot = () => { page.motEnMain = false; page.lacherMot = null; tenu.lacher() }
    page.motEnMain = true
    const aQui = () => page.direAnnexe(n, A_QUI.qui, A_QUI.texte)
    try {
      for (;;) {
        const o = page.boitesALire({ vers: new Set(), plus: [] })
        page.nav.montrer({ ...page.ici, touchables: o.plus }, o.vers, (x) => page.decor!.objet(x))
        page.ouvertsVus = [...o.vers]
        page.longer(page.presX ?? page.plume.racine.position.x)
        $('#longer-g').hidden = $('#longer-d').hidden = false
        const toucheIci = new Promise<Touchable>((r) => (page.touche = r))
        page.pret = true
        const attente = Promise.race([toucheIci, arret])
        relancer(attente, [{ apres: DELAIS[0], dire: aQui }], () => !!page.voix.parle)
        const t = await attente
        page.encore(n)
        page.pret = false
        page.touche = null
        page.nav.cacher()
        if (t === null || t === 'changer') return t
        // « main:<id> » (l'habitant) ou « lire:<id> » (sa boîte).
        enMain = t.vers.startsWith('main:')
        const a = t.vers.slice(5)
        // Mila, qui l'a écrit : c'est à quelqu'un d'autre qu'on le donne.
        if (enMain && a === 'mila') { await aQui(); page.encore(n); continue }
        return a
      }
    } finally {
      page.lacherMot?.()
      $('#longer-g').hidden = $('#longer-d').hidden = true
    }
  }
  /** Le mot tombe dans la boîte, ou passe de la main de Plume à celle de l'habitant ; un petit cœur se colle, et on regarde la personne. */
  async function remettreMot(n: number, a: string): Promise<void> {
    if (enMain) {
      await page.donnerEnMain(n, a)
      majMotDoux()
      page.seRejouir(a)
      return
    }
    await page.glisserDansLaFente(n, a, page.COTE_BOITE[a] ?? 1)
    majMotDoux()
    await page.attendre(0.6)
    const g = page.decor?.gens.get(a)
    if (!g) return
    const v = page.tete(g.b)
    page.presX = null
    // Du côté où Plume n'est pas : elle est devant la boîte, elle ne doit pas cacher sa joie.
    const cote = v.x < page.plume.racine.position.x ? -1.1 : 1.1
    await page.cam.aller([v.x + cote, v.y + 0.3, v.z + 2.4, v.x, v.y - 0.15, v.z], 1.1)
    page.encore(n)
    void g.vie.jouer('joie')
  }
  /** Le petit cœur collé sur la boîte de qui a reçu le dernier mot doux. */
  let coeur: Mesh | null = null
  function majMotDoux(): void {
    const m = dernierMot(), o = m && page.decors.get('rue')?.T.meubles.get(`boite.${m.a}`)
    if (!o) { coeur?.removeFromParent(); return }
    if (!coeur) {
      const s = new Shape()
      s.moveTo(0, -0.045)
      s.bezierCurveTo(-0.075, 0.01, -0.05, 0.055, 0, 0.022)
      s.bezierCurveTo(0.05, 0.055, 0.075, 0.01, 0, -0.045)
      coeur = new Mesh(new ShapeGeometry(s), new MeshStandardMaterial({ color: '#E0567A', roughness: 0.7, side: DoubleSide }))
    }
    const e = o.fiche.etiquettes!.find((x) => x.nom === 'nom')!
    coeur.position.set(e.centre[0] + e.largeur / 2 - 0.02, e.centre[1] + e.hauteur / 2 + 0.05, e.centre[2] + 0.004)
    o.racine.add(coeur)
    if (m.jour === page.etat.jour) page.humeurs.set(m.a, { content: 1 })
  }

  return { choisirBoite, remettreMot, majMotDoux }
}
