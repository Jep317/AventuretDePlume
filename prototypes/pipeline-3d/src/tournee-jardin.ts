// Dans la tournée, sur le chemin du moulin : le jardin des mots et le bateau de papier (jardin.ts, bateau-papier.ts).
import { cacherBoutons, montrerBoutons } from './boutons'
import { params } from './page'
import { DELAIS, relancer } from './relance'
import { auSol, DEPART, PERDU, PLACES, RIVE, ruisseau } from './jardin-monde'
import { jouerJardin, taille as taillePlante, type Lieu as LieuJardin, type Plante } from './jardin'
import { bateauDePapier, jouerBateau } from './bateau-papier'
import { Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type Object3D } from 'three'
import { jalonner } from './navigation'
import { jouerSon } from './farces'
import type { Decor, PageTournee } from './tournee-page'

export function monterCheminDuMoulin(page: PageTournee) {
  async function auJardin(n: number, venue: 'invite' | 'seul' | 'bateau'): Promise<void> {
    if (venue === 'seul') { void page.allerVers(n, { vers: '', objets: ['pancarte'] }, 0.5).catch(() => {}); await page.attendre(1.4); page.encore(n) }
    const fait = await page.suspendre(jouerJardin({
      dire: page.parole(n), taire: () => page.voix.couper(), jour: page.etat.jour,
      approcher: () => page.suspendre(versLeCapitaine()),
      entrer: (plantes, jour) => page.suspendre(entrerJardin(n, plantes, jour)),
    }, venue))
    page.encore(n)
    page.noter(fait ? 'le jardin des mots : à bientôt' : 'le jardin des mots : une autre fois')
    if (page.ici.lieu === page.JARDIN) await page.quitterBoutique(n)
    else await page.revenirEnVue(n)
  }
  /** Au bout du quai, on se rapproche du banc : Plume est déjà à côté. */
  async function versLeCapitaine(): Promise<void> {
    const v = page.tete(page.decor!.gens.get('capitaine')!.b)
    page.lacet = Math.atan2(v.x - page.plume.racine.position.x, v.z - page.plume.racine.position.z)
    await page.cam.aller([v.x + 0.95, v.y + 0.45, v.z + 2.95, v.x + 0.5, v.y - 0.12, v.z + 0.1], 1.4)
  }
  async function entrerJardin(n: number, plantes: Plante[], jour: number): Promise<LieuJardin> {
    await page.fondu(1)
    page.encore(n)
    if (page.decor) page.decor.groupe.visible = false          // dans le noir, le temps de monter le jardin
    const quai = await page.decorDe('port.bout-du-quai'), d = await page.decorDe(page.JARDIN), J = page.jardin!
    page.encore(n)
    // Le Capitaine vient avec nous, assis sur un banc tout pareil au sien.
    const banc = (x: Decor) => { const o = x.T.meubles.get('banc-capitaine')!.racine; o.updateMatrix(); return o }
    const la = quai.gens.get('capitaine')?.b.racine, de = banc(quai), a = banc(d)
    if (la) page.inviter('capitaine', quai, d, la.position.clone().applyMatrix4(de.matrix.clone().invert()).applyMatrix4(a.matrix), la.rotation.y - de.rotation.y + a.rotation.y)
    PLACES.forEach((_, i) => { const p = plantes.find((x) => x.place === i); J.planter(i, p?.mot ?? null, p ? taillePlante(p, jour) : 1) })
    document.body.classList.add('en-boutique')
    await page.arriver(n, page.JARDIN, null)
    page.noter(`le jardin : ${plantes.map((p) => `${p.place} ${p.mot} ${taillePlante(p, jour).toFixed(2)}`).join(', ') || 'la terre nue'}`)

    // Deux allées : devant le premier rang, et entre les deux ; on passe de l'une à l'autre par la gauche.
    // Le long du premier rang, on s'écarte d'abord : les ailes ouvertes passaient dans les grandes plantes.
    const ALLEE = [1.35, -0.68], LARGE = 1.45, COIN = -1.72, V = (x: number, z: number) => new Vector3(x, 0, z)
    const rang = (z: number) => (z < 0 ? 1 : 0)
    const aller = async (x: number, z: number, vers: Vector3) => {
      const p = page.plume.racine.position, r0 = rang(p.z), r1 = rang(z)
      const pts = [p.clone().setY(0), ...(r0 !== r1 ? [V(COIN, ALLEE[r0]), V(COIN, ALLEE[r1])] : r0 === 0 && Math.abs(p.x - x) > 0.6 ? [V(p.x, LARGE), V(x, LARGE)] : []), V(x, z)]
      if (pts[0].distanceTo(pts.at(-1)!) > 0.12) await page.sautiller(jalonner(pts, 0.42))
      page.encore(n)
      page.lacet = Math.atan2(vers.x - x, vers.z - z)
    }
    const centre = (i: number) => new Vector3(PLACES[i][0], auSol(i), PLACES[i][1])
    const voir = (i: number) => { const c = centre(i), haut = c.y > 0; return page.cam.aller(haut ? [c.x + 0.2, 2.9, c.z + 2.75, c.x - 0.2, 0.55, c.z] : [c.x + 0.45, 1.15, c.z + 3.25, c.x - 0.1, 0.5, c.z], 1.2) }
    // À gauche de la plante : on voit les deux, et l'étiquette (à droite).
    const devantLa = (i: number) => { const c = centre(i); return aller(c.x - 0.86, c.y ? ALLEE[1] : 0.84, c) }
    const revenirEnPlace = () => { void page.cam.aller(page.ici.vue, 1.1); return aller(page.ici.plume[0], page.ici.plume[1], new Vector3(page.ici.vue[0], 0, page.ici.vue[2])) }
    const grandir = (o: Object3D, a: number, b: number, duree: number) => page.volants.animer(duree, (u) => { const k = u < 1 ? 1 - Math.pow(1 - u, 3) * Math.cos(u * 8) : 1; o.scale.setScalar(Math.max(0.01, a + (b - a) * k)) })
    const bruitDe = (x: Parameters<typeof jouerSon>[0]) => { if (!params.has('muet')) jouerSon(x) }
    const lieu: LieuJardin = {
      choisir: (boutons, touches, relance) => page.suspendre((async () => {
        const choix = new Promise<string>((rendre) => {
          if (touches.length) {
            page.nav.montrer({ ...page.ici, touchables: touches.map((z) => ({ vers: z, objets: [z] })) }, new Set(touches), page.objetIci)
            // Un instant avant de répondre : au doigt, le « clic » qui suit le toucher tomberait sur le panneau qui s'ouvre là.
            page.touche = (t) => { page.touche = null; setTimeout(() => rendre(t.vers), 350) }
            page.pret = true
          }
          void montrerBoutons(boutons).then((id) => { if (id) rendre(id) })
        })
        relancer(choix, [{ apres: DELAIS[0], dire: () => page.direAnnexe(n, relance.qui, relance.texte) }], () => !!page.voix.parle)
        const r = await choix
        page.encore(n)
        page.pret = false
        page.touche = null
        page.nav.cacher()
        cacherBoutons()
        page.noter(`au jardin : ${r}`)
        return r
      })()),
      regarder: (i) => page.suspendre((async () => { if (i === null) void revenirEnPlace().catch(() => {}); else { void devantLa(i).catch(() => {}); await voir(i) } page.encore(n) })()),
      semer: (p, k) => page.suspendre((async () => {
        J.planter(p.place, null)
        void voir(p.place)
        await devantLa(p.place)
        const c = centre(p.place), graine = new Mesh(new SphereGeometry(0.045, 10, 8).scale(1, 1.3, 1), new MeshStandardMaterial({ color: '#8A5A2E', roughness: 0.6 }))
        graine.position.copy(page.devantDe('plume'))
        page.R.monde.add(graine)
        await page.volants.voler(graine, c.clone().setY(c.y + 0.09), 0.7, 0.35)
        graine.removeFromParent()
        bruitDe('ploc')
        await page.attendre(0.35)
        page.encore(n)
        bruitDe('scintille')
        const o = J.planter(p.place, p.mot, 0.01)!
        page.noter(`il pousse : ${p.mot} (place ${p.place})`)
        await grandir(o, 0.01, k, 1.5)
        page.encore(n)
        page.lacet = 0.5
        void page.viePlume.jouer('joie')
      })()),
      arroser: (p, de0, a0) => page.suspendre((async () => {
        await devantLa(p.place)
        const c = centre(p.place), o = J.planter(p.place, p.mot, de0)!, w = d.objet('arrosoir')!.racine, chez = w.position.clone(), l0 = w.rotation.y
        const haut = new Vector3(c.x - 0.42, c.y + 0.3 + de0 * 0.9, c.z + 0.2)
        await page.volants.voler(w, haut, 0.9, 0.35)
        page.encore(n)
        const gouttes = Array.from({ length: 16 }, () => { const m = new Mesh(new SphereGeometry(0.02, 6, 5).scale(1, 1.6, 1), new MeshStandardMaterial({ color: '#8CC0D3', roughness: 0.2 })); m.visible = false; page.R.monde.add(m); return m })
        bruitDe('pschit')
        const pousse = page.attendre(0.7).then(() => grandir(o, de0, a0, 1.2))
        await page.volants.animer(2.1, (u) => {
          w.rotation.set(0, INCLINE.lacet, -INCLINE.penche * Math.min(1, u * 5, (1 - u) * 6), 'YXZ')
          gouttes.forEach((m, i) => {
            const v = (u * 5 + i / gouttes.length) % 1
            m.visible = u > 0.12 && u < 0.86
            m.position.set(haut.x + 0.26 + 0.22 * v + 0.05 * Math.sin(i * 2.4), haut.y + 0.08 - (haut.y - c.y) * v * v, haut.z - 0.12 + 0.09 * Math.cos(i * 3.1))
          })
        })
        for (const m of gouttes) m.removeFromParent()
        await pousse
        w.rotation.set(0, l0, 0)
        void page.volants.voler(w, chez, 0.8, 0.35)
        page.encore(n)
        page.noter(`arrosée : ${p.mot} ${a0.toFixed(2)}`)
      })()),
      bateau: () => page.suspendre((async () => {
        const ok = await jouerBateau({
          dire: page.parole(n), taire: () => page.voix.couper(), jour: page.etat.jour,
          approcher: () => page.suspendre((async () => { void page.cam.aller([1.75, 1.25, 3.35, 3.05, 0.2, 0.55], 1.5); await aller(RIVE[0], RIVE[1], new Vector3(3.7, 0, 0.6)) })()),
          poser: (nom) => page.suspendre(poserLeBateau(n, d, nom, bruitDe)),
          revenir: () => page.suspendre((async () => { await revenirEnPlace() })()),
        })
        page.encore(n)
        page.noter(ok ? 'le bateau de papier est parti' : 'le bateau : une autre fois')
      })()),
    }
    return lieu
  }
  /** Le bec de l'arrosoir vers la droite, et de combien il se penche. */
  const INCLINE = { lacet: 0, penche: 0.75 }
  async function poserLeBateau(n: number, d: Decor, nom: string, bruitDe: (x: 'ploc') => void): Promise<{ partir(): Promise<void> }> {
    page.flotte?.b.removeFromParent()
    const b = bateauDePapier(page.R.renderer, nom), ou = ruisseau(DEPART)
    b.scale.setScalar(0.72)
    b.position.copy(page.devantDe('plume'))
    b.rotation.y = -0.45
    d.groupe.add(b)
    void page.viePlume.jouer('accroupir')
    void page.cam.aller([2.75, 0.62, 2.55, 3.5, -0.08, 0.7], 1.2)
    await page.volants.voler(b, ou.p.clone().setY(ou.p.y + 0.05), 0.9, 0.3)
    bruitDe('ploc')
    page.encore(n)
    const f = (page.flotte = { b, u: DEPART })
    await page.attendre(1.6)                                        // le temps de relire le nom
    page.encore(n)
    return { partir: () => page.suspendre((async () => {
      void page.cam.aller([3.7, 1.0, 4.7, 3.45, 0.22, 0.9], 2.2)
      await page.volants.animer(9, (u) => { f.u = DEPART + (PERDU - DEPART) * u * (0.55 + 0.45 * u); const p = ruisseau(f.u); b.position.set(p.p.x, p.p.y + 0.05, p.p.z); b.rotation.y = -0.45 + (p.cap - Math.PI / 2 + 0.45) * Math.min(1, u * 2.4) })
      b.removeFromParent()
      page.flotte = null
      page.encore(n)
    })()) }
  }

  return { auJardin, versLeCapitaine }
}
