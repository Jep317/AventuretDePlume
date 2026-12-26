// Dans la tournée, à la poste : la casquette de Barnabé, du tiroir à sa tête, de main en main (tiroir.ts, deux-mains.ts).
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3, type SkinnedMesh } from 'three'
import { jalonner } from './navigation'
import { mainAuCote, mainVers } from './deux-mains'
import { Personnage, Piece, type FichePiece } from './personnage'
import { enRoute } from './envolee'
import { OterChapeau, surSaTete } from './oter-chapeau'
import type { PageTournee } from './tournee-page'

/** Les mains qui la tiennent (ou la poignée du tiroir) : chacune va vers sa prise, ou la lâche (`cible` 0). */
interface Prise { b: Personnage; cote: 'L' | 'R'; ou: 'poignee' | 'visiere' | 'cote'; k: number; cible: number }

export function monterCasquette(page: PageTournee) {
  let prisesCq: Prise[] = []
  /** Le chapeau que l'enfant lui a mis au vestiaire : Plume l'ôte et le range avant d'être coiffée. */
  const chapeau = new OterChapeau(page.plume, page.R.monde)
  /** Barnabé la pose : elle va sur la tête, elle la touche. */
  let poseSurTete = false
  /** Où elle se tient sur la tête de Plume (au repos, depuis l'os de la tête) : là où on la posera. */
  let decalTete: Vector3 | null = null
  /** Sur la tête, elle est penchée en arrière ; dans les mains et dans le tiroir, on la tient à plat. */
  const PENCHEE = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.22)
  /** À plat, son milieu au repos : le bout de la visière (vers +z), le rayon du bandeau, la hauteur sous le milieu. */
  const VISIERE = new Vector3(0, -0.035, 0.175), BANDEAU = 0.158
  let dessousCq = 0.08
  const HAUT = new Vector3(0, 1, 0)

  async function casquetteLibre(): Promise<Mesh> {
    const piece = await Piece.lire(await page.res.glb('plume/casquette.glb'), (await page.res.fiche('plume/casquette.json')) as FichePiece)
    let peau: SkinnedMesh | undefined
    piece.scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) peau = o as SkinnedMesh })
    // La page reçoit des modèles allégés (quantifiés : outils/alleger.ts) : les sommets en flottants, puis à leur place.
    const geo = new BufferGeometry()
    for (const nom of ['position', 'normal', 'uv']) {
      const a = peau!.geometry.getAttribute(nom)
      if (!a) continue
      const f = new Float32Array(a.count * a.itemSize)
      for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k)
      geo.setAttribute(nom, new BufferAttribute(f, a.itemSize))
    }
    if (peau!.geometry.index) geo.setIndex(peau!.geometry.index.clone())
    piece.scene.updateMatrixWorld(true)
    // (allégée, la mise à l'échelle des sommets passe dans l'os qui les porte : on la reprend de lui, au repos)
    const i = peau!.geometry.getAttribute('skinIndex')?.getX(0) ?? 0
    const sk = peau!.skeleton
    geo.applyMatrix4(new Matrix4().multiplyMatrices(sk.bones[i].matrixWorld, sk.boneInverses[i]).multiply(peau!.bindMatrix))
    geo.computeBoundingBox()
    decalTete = geo.boundingBox!.getCenter(new Vector3()).sub(new Vector3(...(piece.fiche as unknown as { os: { head: { tete: [number, number, number] } } }).os.head.tete))
    geo.center()
    geo.applyQuaternion(PENCHEE.clone().invert())
    geo.computeBoundingBox()
    const m = new Mesh(geo, new MeshStandardMaterial({ map: await page.R.image(page.PNG['../modele/plume/casquette.png']), roughness: 0.8 }))
    m.castShadow = true
    m.scale.setScalar(page.plume.racine.getWorldScale(new Vector3()).x)
    dessousCq = -geo.boundingBox!.min.y * m.scale.x
    return m
  }
  const surLaTete = () => page.plume.versMonde(decalTete!.clone().applyQuaternion(page.plume.tour('head')).add(page.plume.position('head')))
  const tourTete = () => page.plume.racine.quaternion.clone().multiply(page.plume.tour('head')).multiply(PENCHEE)
  /** Un point devant quelqu'un : `haut` depuis ses épaules, `loin` devant lui (il suit son corps). */
  const devantLui = (b: Personnage, haut: number, loin: number) => () => {
    const e = b.position('upperArmL').lerp(b.position('upperArmR'), 0.5)
    return b.versMonde(new Vector3(0, e.y + haut, loin))
  }
  /** À plat, la visière tournée de `a` depuis l'avant de quelqu'un (0 : elle pointe devant lui ; π : vers lui). */
  const visiereA = (b: Personnage, a: number, leve = 0) => () => b.racine.getWorldQuaternion(new Quaternion()).multiply(new Quaternion().setFromAxisAngle(HAUT, a)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), leve))

  /** La casquette va vers un point (qui peut bouger), en `duree` secondes, en montant de `arc` en route ; elle le suit ensuite. */
  function capVers(cible: () => Vector3, duree: number, q: () => Quaternion, arc = 0): Promise<void> {
    return new Promise((tenir) => Object.assign(page.cq!, { de: page.cq!.m.position.clone(), cible, t: 0, duree, arc, tenir, qDe: page.cq!.m.quaternion.clone(), q }))
  }
  /** Une main va prendre (`ou`), ou tout ce que tient quelqu'un est lâché. */
  function prendre(b: Personnage, cote: 'L' | 'R', ou: Prise['ou']): void { prisesCq.push({ b, cote, ou, k: 0, cible: 1 }) }
  function lacher(b: Personnage, ou?: Prise['ou']): void { for (const p of prisesCq) if (p.b === b && (!ou || p.ou === ou)) p.cible = 0 }
  /** À deux mains : la main qui tenait la visière glisse sur le côté (elle ne lâche la visière qu'une fois arrivée). */
  function aDeuxMains(b: Personnage): void { prendre(b, 'L', 'cote'); prendre(b, 'R', 'cote') }

  /** Le tiroir, la casquette puis les mains, à chaque image (après vivre() : les corps sont posés). */
  function imageCasquette(dt: number): void {
    page.tiroir?.image(dt)
    chapeau.image(dt)
    for (const x of nuages) { x.t += dt; x.m.position.addScaledVector(x.v, dt); x.m.scale.setScalar(1 + x.t * 2); (x.m.material as MeshStandardMaterial).opacity = Math.max(0, 0.8 * (1 - x.t / 1.2)) }
    for (const x of nuages.filter((y) => y.t > 1.2)) x.m.removeFromParent()
    nuages.splice(0, nuages.length, ...nuages.filter((y) => y.t <= 1.2))
    if (page.cq) {
      page.cq.t += dt
      const u = Math.min(1, page.cq.t / page.cq.duree), s = u * u * (3 - 2 * u)
      page.cq.m.position.lerpVectors(page.cq.de, page.cq.cible(), s)
      page.cq.m.position.y += page.cq.arc * Math.sin(Math.PI * u)
      page.cq.m.quaternion.slerpQuaternions(page.cq.qDe, page.cq.q(), s)
      page.cq.m.updateMatrixWorld(true)
      if (u >= 1 && page.cq.tenir) { const f = page.cq.tenir; page.cq.tenir = undefined; f() }
    }
    for (const p of prisesCq) {
      p.k += Math.sign(p.cible - p.k) * Math.min(Math.abs(p.cible - p.k), dt / 0.35)
      if (p.ou === 'poignee') mainVers(p.b, p.cote, page.tiroir!.poignee(), new Vector3(0, -0.5, 0.86), new Vector3(0, -0.86, 0.5), p.k)
      else if (!page.cq) continue
      else if (p.ou === 'visiere') mainVers(p.b, p.cote, page.cq.m.localToWorld(VISIERE.clone()).add(new Vector3(0, 0.25 * Math.sin(Math.PI * p.k), 0)), new Vector3(0, -1, 0.1), new Vector3(0, -0.15, 1), p.k, 0.2)          // par le haut, le coude levé : au-dessus du bord du tiroir
      else mainAuCote(p.b, p.cote, page.cq.m.position, BANDEAU * page.cq.m.scale.x, p.k)
    }
    const arrivee = (p: Prise) => prisesCq.some((x) => x.b === p.b && x.cote === p.cote && x.ou === 'cote' && x.k >= 1)
    prisesCq = prisesCq.filter((p) => (p.cible || p.k > 0) && !(p.ou === 'visiere' && arrivee(p)))
  }
  /** De combien (en cm) la casquette tenue entre dans une tête, et laquelle : pour les robots (Jérémie, 22/12 : « la casquette
   *  passe dans la tête »). Les têtes sont les œufs des fiches ; 0 : elle ne touche rien. */
  function casquetteDansTete(): { cm: number; qui: string; pose: boolean; chapeau: string | null } | null {
    if (!page.cq || !page.cq.m.visible) return null
    const a = page.cq.m.geometry.getAttribute('position'), p = new Vector3(), barnabe = page.decor?.gens.get('barnabe')?.b
    let cm = 0, qui = ''
    for (const b of [page.plume, ...(barnabe ? [barnabe] : [])]) {
      const q0 = b.pointPorte('head', new Vector3()), t = b.tour('head').invert()
      const oeufs = b.fiche.volumes.filter((v) => v.os === 'head' && v.genre === 'corps' && v.k === 'e')
      for (let i = 0; i < a.count; i += 2) {
        b.duMonde(page.cq.m.localToWorld(p.fromBufferAttribute(a, i))).sub(q0).applyQuaternion(t)
        for (const v of oeufs) {
          const r = v.r as number[], c = v.c!, k = Math.hypot((p.x - c[0]) / r[0], (p.y - c[1]) / r[1], (p.z - c[2]) / r[2])
          const d = (1 - k) * Math.min(...r) * 100
          if (d > cm) { cm = d; qui = `${b.id}.${v.id}` }
        }
      }
    }
    return { cm: Math.round(cm * 10) / 10, qui, pose: poseSurTete, chapeau: surSaTete(page.plume) }
  }
  async function porterCasquette(): Promise<void> {
    if (page.casquette) return
    const piece = await Piece.lire(await page.res.glb('plume/casquette.glb'), (await page.res.fiche('plume/casquette.json')) as FichePiece), map = await page.R.image(page.PNG['../modele/plume/casquette.png'])
    if (page.casquette) return
    const c = page.plume.porter(piece)
    page.casquette = c
    c.material = new MeshStandardMaterial({ map, roughness: 0.8 })
    c.castShadow = true
    // Celle qu'on tenait ne s'en va qu'une fois l'autre en place : elle ne disparaît pas entre les deux.
    if (page.cq) { page.cq.m.removeFromParent(); page.cq = null }
  }
  /** Tout remettre comme avant la scène (nouvelle partie). */
  function reposerCasquette(): void {
    if (page.tiroir) { page.tiroir.ouvert = page.tiroir.k = 0; page.tiroir.image(0) }
    prisesCq = []
    chapeau.annuler()
    page.regardeCasquette = page.sceneCasquette = poseSurTete = false
    page.viePlume.tenir('pencher', 0)
    page.viePlume.tenir('accroupir', 0)
  }
  /** Un petit nuage de poussière (elle a dormi longtemps dans le tiroir), soufflé vers `vers`. */
  const nuages: { m: Mesh; v: Vector3; t: number }[] = []
  function poussiere(p: Vector3, vers: Vector3): void {
    for (let i = 0; i < 12; i++) {
      const m = new Mesh(new SphereGeometry(0.014 + 0.01 * Math.random(), 8, 6), new MeshStandardMaterial({ color: '#D9CBB0', transparent: true, opacity: 0.8, roughness: 1 }))
      m.position.copy(p).add(new Vector3(Math.random() - 0.5, 0.35, Math.random() - 0.5).multiplyScalar(0.2))
      const a = Math.random() * Math.PI * 2
      nuages.push({ m, v: new Vector3(Math.cos(a) * 0.1, 0.06 + Math.random() * 0.12, Math.sin(a) * 0.1).addScaledVector(vers, 0.12 + 0.12 * Math.random()), t: 0 })
      page.R.monde.add(m)
    }
  }
  /** Le tiroir vu de face et d'un peu haut : Barnabé à gauche, la place de Plume à droite, rien devant. */
  const vueDuTiroir = (): number[] => {
    const o = page.tiroir!.monde(0.0, 1.12, 1.4), c = page.tiroir!.monde(0.0, 0.42, 0.18)
    return [o.x, o.y, o.z, c.x, c.y, c.z, 50]
  }
  /**
   * Où Plume se tient devant le tiroir, pour attendre comme pour l'ouvrir : mesuré à la sonde (23/12). Plus près du
   * casier, sa main droite y entre ; plus à droite, sa main gauche ou sa queue entre dans le comptoir.
   */
  const placeDuTiroir = (): Vector3 => page.tiroir!.monde(0.52, 0, 0.55).setY(0)
  /** Barnabé parle du tiroir : on le voit bien, de face ; Plume s'écarte pour ne pas le cacher. */
  function montrerLeTiroir(): void {
    void page.cam.aller(vueDuTiroir(), 1.4)
    void page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), placeDuTiroir()], 0.36)).then(() => seTourner(page.tiroir!.monde(0.1, 0, 1.2)))
  }
  /** Plume et Barnabé face à face, la casquette entre eux. */
  const VUE_CASQUETTE = [0.3, 1.02, 1.95, -0.1, 0.7, 0.2, 46]
  /** Où Plume se tient : devant Barnabé, à côté de son tabouret ; puis tout près, pour qu'il la coiffe. */
  const FACE_A_LUI = new Vector3(0.43, 0, 0.12), TOUT_PRES = new Vector3(0.1, 0, 0.24)
  /** Plume se tourne vers un point, sans à-coup. */
  const seTourner = (p: Vector3) => { page.versLacet = Math.atan2(p.x - page.plume.racine.position.x, p.z - page.plume.racine.position.z) }

  /** Le tiroir touché : Plume l'ouvre par la poignée, prend la casquette par la visière, la regarde, l'apporte à Barnabé. */
  async function casquetteDuTiroir(n: number): Promise<void> {
    const b = page.decor!.gens.get('barnabe')!, T = page.tiroir!
    b.vie.libre = page.viePlume.libre = false
    page.sceneCasquette = true
    void page.cam.aller(vueDuTiroir(), 0.8)
    // À droite du tiroir (vue de la salle) : elle ne cache rien, et le tiroir s'ouvre à côté d'elle.
    // (déjà à sa place d'attente, elle n'en bouge pas : un trajet nul lui ferait faire un tour sur elle-même)
    const place = placeDuTiroir()
    if (page.plume.racine.position.clone().setY(0).distanceTo(place) > 0.05) await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), place], 0.36))
    page.encore(n)
    seTourner(T.monde(0, 0, 0.3))
    page.viePlume.tenir('accroupir', 0.6)
    page.viePlume.tenir('pencher', 0.5)
    if (!page.cq) {
      const m = await casquetteLibre()
      page.encore(n)
      // La visière vers Plume : c'est par là qu'elle la prendra.
      const q = () => T.groupe.getWorldQuaternion(new Quaternion()).multiply(new Quaternion().setFromAxisAngle(HAUT, 1.35))
      const cible = () => T.fond().add(new Vector3(0, dessousCq + 0.004, 0))
      m.visible = false
      page.R.monde.add(m)
      page.cq = { m, de: cible(), cible, t: 1, duree: 1, arc: 0, qDe: q(), q }
    }
    prendre(page.plume, 'L', 'poignee')
    await page.attendre(0.5)
    page.encore(n)
    T.ouvert = 1
    while (!T.montre) await page.attendre(0.03)
    page.encore(n)
    page.cq.m.visible = true
    page.regardeCasquette = true
    await page.attendre(0.25)
    lacher(page.plume, 'poignee')
    await page.attendre(0.7)          // on la voit bien, au fond du tiroir
    page.encore(n)
    prendre(page.plume, 'L', 'visiere')
    await page.attendre(0.5)
    page.encore(n)
    // Elle sort tout droit, au-dessus du tiroir ; puis seulement elle vient devant Plume.
    // Elle se redresse d'abord : penchée, son visage serait au-dessus de la casquette qui monte.
    // (un peu vers la salle : la deuxième main vient la prendre du côté du casier)
    const fond = T.fond(-0.03), sortie = fond.clone().lerp(T.poignee(-0.03), 0.45).setY(fond.y + 0.27), q0 = page.cq.m.quaternion.clone()
    page.viePlume.tenir('pencher', 0, 0.3)
    page.viePlume.tenir('accroupir', 0, 0.6)
    await page.attendre(0.12)
    await capVers(() => sortie, 0.8, () => q0)
    page.encore(n)
    // Elle la regarde, tenue à deux mains devant elle : une casquette de facteur ! Elle se tourne vers la salle en la
    // prenant : face au casier, sa main droite entrait dedans (sonde, 23/12) ; et on voit mieux son visage.
    seTourner(T.monde(0, 0, 0.68))
    void page.attendre(0.45).then(() => { if (n === page.partie) aDeuxMains(page.plume) })
    await capVers(devantLui(page.plume, -0.09, 0.42), 0.7, visiereA(page.plume, 0, -0.12))
    page.encore(n)
    T.ouvert = 0
    void page.viePlume.jouer('oui', 0.4)
    await page.attendre(0.9)
    page.encore(n)
    // Elle l'apporte à Barnabé, qui la prend à deux mains.
    void page.cam.aller(VUE_CASQUETTE, 1.2)
    void capVers(devantLui(page.plume, -0.09, 0.41), 0.4, visiereA(page.plume, 0))
    await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), FACE_A_LUI], 0.3))
    page.encore(n)
    seTourner(b.b.racine.getWorldPosition(new Vector3()))
    await page.attendre(0.3)
    b.vie.tenir('pencher', 0.35)
    void capVers(devantLui(page.plume, -0.07, 0.44), 0.5, visiereA(page.plume, 0))
    prendre(b.b, 'L', 'cote')
    prendre(b.b, 'R', 'cote')
    await page.attendre(0.6)
    page.encore(n)
    lacher(page.plume)
    b.vie.tenir('pencher', 0)
    await capVers(chezBarnabe(b.b), 0.8, visiereA(b.b, Math.PI))
    page.encore(n)
  }
  const chezBarnabe = (b: Personnage) => devantLui(b, -0.16, 0.42)

  /** Barnabé la tourne dans ses mains, la lève et souffle la poussière. */
  async function soufflerLaPoussiere(n: number): Promise<void> {
    const b = page.decor!.gens.get('barnabe')!, ici = chezBarnabe(b.b)
    await capVers(ici, 0.7, visiereA(b.b, Math.PI - 0.6, 0.25))
    page.encore(n)
    await capVers(ici, 0.9, visiereA(b.b, Math.PI + 0.6, 0.25))
    page.encore(n)
    await capVers(devantLui(b.b, -0.03, 0.48), 0.6, visiereA(b.b, Math.PI, 0.2))
    page.encore(n)
    b.vie.tenir('pencher', 0.25)
    await page.attendre(0.35)
    poussiere(page.cq!.m.position, new Vector3(0, 0, 1).applyQuaternion(b.b.racine.getWorldQuaternion(new Quaternion())))
    await page.attendre(0.7)
    page.encore(n)
    b.vie.tenir('pencher', 0)
    await capVers(ici, 0.6, visiereA(b.b, Math.PI))
    page.encore(n)
  }
  /** Plume s'approche et baisse la tête ; Barnabé lève la casquette au-dessus d'elle, puis la pose. */
  async function coifferPlume(n: number): Promise<void> {
    const b = page.decor!.gens.get('barnabe')!
    // Elle a déjà quelque chose sur la tête : tournée vers nous, elle l'ôte et le range dans sa sacoche (Jérémie, 26/12).
    if (surSaTete(page.plume)) {
      page.regardeCasquette = false
      page.versLacet = 0.35
      page.viePlume.tenir('pencher', 1)          // ses bras sont courts : la tête baissée, le chapeau vient à ses mains
      await page.attendre(0.35)
      page.encore(n)
      const oter = chapeau.oter(devantLui(page.plume, -0.05, 0.4), page.attendre, () => page.encore(n))
      void page.attendre(1.2).then(() => { if (n === page.partie) page.viePlume.tenir('pencher', 0) })
      await oter
      seTourner(b.b.racine.getWorldPosition(new Vector3()))
      await page.attendre(0.3)
      page.encore(n)
    }
    // D'abord il la lève, plus haut que la tête de Plume ; elle vient dessous et se penche ; puis elle descend.
    // (en passant au large de son propre museau)
    page.regardeCasquette = false
    await capVers(devantLui(b.b, -0.14, 0.5), 0.35, visiereA(b.b, Math.PI))
    page.encore(n)
    await capVers(() => devantLui(b.b, 0, 0.52)().setY(page.plume.position('head').y * page.plume.racine.scale.x + 0.52), 0.8, visiereA(b.b, Math.PI))
    page.encore(n)
    // (tout droit : `contourner` la ferait tourner le dos pour passer au large du tabouret, qu'elle ne touche pas)
    await new Promise<void>((tenir) => { page.trajet = { s: enRoute([page.plume.racine.position.clone().setY(0), TOUT_PRES], page.plume, page.viePlume, { vole: false }), t: 0, tenir } })
    page.encore(n)
    seTourner(b.b.racine.getWorldPosition(new Vector3()))
    page.viePlume.tenir('pencher', 0.4)
    b.vie.tenir('pencher', 0.8)
    await capVers(() => surLaTete().add(new Vector3(0, 0.17, 0)), 0.6, tourTete)
    page.encore(n)
    poseSurTete = true
    await capVers(surLaTete, 0.6, tourTete)
    page.encore(n)
    await porterCasquette()
    page.encore(n)
    lacher(b.b)
    b.vie.tenir('pencher', 0)
    b.vie.libre = page.viePlume.libre = true
    page.viePlume.tenir('pencher', 0)
    // Coiffée, elle recule d'un pas et se tourne vers nous : restée tout près, son aile était dans le casier (Jérémie, 24/12).
    await new Promise<void>((tenir) => { page.trajet = { s: enRoute([page.plume.racine.position.clone().setY(0), FACE_A_LUI], page.plume, page.viePlume, { vole: false }), t: 0, tenir } })
    page.encore(n)
    page.versLacet = -0.1
    await page.attendre(0.5)
    void page.viePlume.jouer('joie')
    await page.attendre(1)
    page.sceneCasquette = false
  }

  return { soufflerLaPoussiere, coifferPlume, casquetteDuTiroir, montrerLeTiroir, porterCasquette, reposerCasquette, imageCasquette, casquetteDansTete }
}
