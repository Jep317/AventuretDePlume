// Repeindre une façade du village (né au jeu annexe 4, « Mirabou en couleurs », lot JA6). L'atelier donne à chaque maison
// repeignable une image de plus, son masque (`repeignable`, atelier/objets/_village.py : rouge le mur, vert les volets,
// bleu la porte), et la couleur d'origine de chacun (`fiche.teintes`). Ici, la carte graphique change la couleur là où le
// masque le dit et garde ce que l'atelier a peint dessus : planches, ombres, joints. Une maison repeinte ne coûte donc ni
// une image, ni un modèle de plus.
//
//   - `facade.peindre('mur', '#3F86BF')` : tout de suite ; avec une durée, la couleur monte du sol au toit ;
//   - `facade.salir(1)` : la tempête a délavé ce qui n'est pas repeint ;
//   - `couleurs()` : ce que l'enfant a choisi (le registre des jeux annexes), relu par toute page qui montre le village.
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, Shape, ShapeGeometry, Vector3, Vector4, type Texture, type WebGLRenderer } from 'three'
import { annexes, type Trace } from './annexes'
import { plaque } from './etiquette'
import { type Habitant, HABITANTS, POTS, type Pot, type Role, ROLES } from './facades.textes'
import type { FicheObjet, Tableau } from './tableau'

export type Maison = Record<Role, Pot>
/** La trace du jeu 4 : les maisons repeintes, et les mots ajoutés aux enseignes. */
export type TraceFacades = { maisons: Partial<Record<Habitant, Maison>>; enseignes: string[] }
const estMaison = (x: unknown): x is Maison => !!x && typeof x === 'object' && ROLES.every((r) => `${(x as Record<string, unknown>)[r]}` in POTS)
export const estFacades = (t: Trace): t is TraceFacades => {
  const x = t as { maisons?: unknown; enseignes?: unknown } | null
  return !!x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(x.enseignes) && !!x.maisons && typeof x.maisons === 'object'
    && Object.entries(x.maisons).every(([h, m]) => (HABITANTS as readonly string[]).includes(h) && estMaison(m))
}
export const couleurs = (): TraceFacades => annexes.trace('facades', estFacades) ?? { maisons: {}, enseignes: [] }

const MOTIF = /* glsl */ `
  #include <map_fragment>
  {
    vec3 role = step(0.5, texture2D(uMasque, vMapUv).rgb);
    float bord = 0.05 * sin(vOu.x * 9.0 + vOu.z * 7.0) + 0.03 * sin(vOu.x * 23.0 + 1.7);
    for (int i = 0; i < 3; i++) {
      float ici = i == 0 ? role.r : i == 1 ? role.g : role.b;
      if (ici < 0.5) continue;
      vec3 grain = diffuseColor.rgb / max(uRef[i], vec3(0.004));
      float peint = step(vOu.y + bord, uHaut[i]);
      vec4 avant = uAvant[i];
      vec3 vieux = avant.a > 0.5 ? avant.rgb * grain : diffuseColor.rgb;
      if (avant.a < 0.5 && uSale > 0.0) {
        // Délavé par la pluie : la couleur s'en va, avec des coulures et des plaques où l'on voit le vieux crépi.
        float gris = dot(vieux, vec3(0.3, 0.55, 0.15));
        float coulure = 0.5 + 0.5 * sin(vOu.x * 31.0 + vOu.z * 27.0 + 2.0 * sin(vOu.y * 3.0));
        float plaque = smoothstep(0.55, 0.75, sin(vOu.x * 4.1 + vOu.z * 3.3 + 1.0) * sin(vOu.y * 3.7 + vOu.x * 1.9));
        vec3 terne = mix(vieux, vec3(gris) * vec3(1.02, 0.98, 0.9), 0.62) * (0.7 + 0.2 * coulure);
        vieux = mix(vieux, mix(terne, vec3(0.33, 0.3, 0.26), i == 0 ? plaque * 0.7 : 0.0), uSale);
      }
      diffuseColor.rgb = mix(vieux, uNeuf[i] * grain, peint);
    }
  }`

const rang = (r: Role) => ROLES.indexOf(r)
const SOL = -100, TOIT = 100, HAUTEUR = 5

/** Une maison dont les couleurs changent. */
export class Facade {
  private readonly u = {
    uMasque: { value: null as Texture | null }, uRef: { value: [] as Color[] }, uNeuf: { value: ROLES.map(() => new Color()) },
    uAvant: { value: ROLES.map(() => new Vector4()) }, uHaut: { value: [SOL, SOL, SOL] }, uSale: { value: 0 },
  }
  private readonly monte = new Map<number, { t: number; duree: number; tenir: () => void }>()

  constructor(mesh: Mesh, fiche: FicheObjet, masque: Texture) {
    this.u.uMasque.value = masque
    this.u.uRef.value = ROLES.map((r) => new Color(fiche.teintes![r]))
    const m = mesh.material as MeshStandardMaterial, u = this.u
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOu;').replace('#include <project_vertex>', '#include <project_vertex>\nvOu = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOu;\nuniform sampler2D uMasque;\nuniform vec3 uRef[3];\nuniform vec3 uNeuf[3];\nuniform vec4 uAvant[3];\nuniform float uHaut[3];\nuniform float uSale;').replace('#include <map_fragment>', MOTIF)
    }
    m.customProgramCacheKey = () => 'facade'
    m.needsUpdate = true
  }
  salir(k: number): void { this.u.uSale.value = k }
  /** Une couleur sur un rôle ; `duree` (s) : elle monte du sol au toit (tenue quand c'est peint). null : comme avant. */
  peindre(role: Role, teinte: string | null, duree = 0): Promise<void> {
    const i = rang(role), avant = this.u.uAvant.value[i], neuf = this.u.uNeuf.value[i], haut = this.u.uHaut.value
    this.monte.get(i)?.tenir()
    this.monte.delete(i)
    if (!teinte) { avant.w = 0; haut[i] = SOL; return Promise.resolve() }
    if (haut[i] > SOL) avant.set(neuf.r, neuf.g, neuf.b, 1)
    neuf.set(teinte)
    haut[i] = duree ? -0.1 : TOIT
    return duree ? new Promise((tenir) => this.monte.set(i, { t: 0, duree, tenir })) : Promise.resolve()
  }
  image(dt: number): void {
    for (const [i, m] of this.monte) {
      m.t += dt
      this.u.uHaut.value[i] = m.t >= m.duree ? TOIT : -0.1 + (HAUTEUR * m.t) / m.duree
      if (m.t >= m.duree) { this.monte.delete(i); m.tenir() }
    }
  }
}

/** Toutes les façades repeignables montées par la page : une même maison peut être dans deux lieux (la boulangerie). */
export class Facades {
  private readonly masques = new Map<string, Promise<Texture>>()
  private readonly l: { h: Habitant; f: Facade; o: Mesh }[] = []
  /** Prépare celles d'un tableau : `chez` dit qui habite quel meuble. `sale` : la tempête est passée. */
  async monter(T: Tableau, chez: Record<string, Habitant>, image: (fichier: string) => Promise<Texture>, sale = false): Promise<void> {
    for (const { id, fiche, mesh } of T.peaux) {
      const h = chez[id]
      if (!h || !fiche.images.masque || !fiche.teintes) continue
      const nom = fiche.images.masque
      if (!this.masques.has(nom)) this.masques.set(nom, image(nom))
      const f = new Facade(mesh, fiche, await this.masques.get(nom)!)
      f.salir(sale ? 1 : 0)
      this.l.push({ h, f, o: mesh })
      this.remettre(h)
    }
  }
  /** Comme le registre le dit. */
  remettre(h: Habitant): void {
    const m = couleurs().maisons[h]
    for (const x of this.l) if (x.h === h) for (const r of ROLES) { void x.f.peindre(r, null); if (m) void x.f.peindre(r, POTS[m[r]].teinte) }
  }
  async peindre(h: Habitant, r: Role, pot: Pot, duree = 0): Promise<void> {
    await Promise.all(this.l.filter((x) => x.h === h).map((x) => x.f.peindre(r, POTS[pot].teinte, duree)))
  }
  image(dt: number): void { for (const x of this.l) x.f.image(dt) }
  /** Où est la maison (le milieu de son pied), dans le lieu montré. */
  ou(h: Habitant): Vector3 | null {
    const x = this.l.find((y) => y.h === h && visible(y.o))
    return x ? x.o.getWorldPosition(new Vector3()) : null
  }
}
function visible(o: Mesh): boolean { for (let x: Mesh['parent'] = o; x; x = x.parent) if (!x.visible) return false; return true }

/** La planche de Lili au bord du toit de l'auberge (repère de la façade) : un petit bateau peint, et le nom. Elle passe
 *  au-dessus du rideau du théâtre, qui cache la devanture ; le bandeau AUBERGE reste (on s'y repère). */
export const PLANCHE = { x: 0, y: 3.4, z: 0.24, largeur: 2.3, hauteur: 0.4 }
export function planche(renderer: WebGLRenderer, texte: string): Group {
  const { largeur: l, hauteur: h } = PLANCHE, g = new Group(), uni = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.85 })
  const boite = (w: number, y: number, c: string, z: number, t: number) => { const m = new Mesh(new BoxGeometry(w, y, t), uni(c)); m.position.z = z; m.castShadow = true; g.add(m) }
  boite(l, h, '#2F6B5A', 0, 0.05)
  boite(l - 0.08, h - 0.08, '#F7EFE0', 0.024, 0.01)
  for (const x of [-0.8, 0.8]) { const p = new Mesh(new BoxGeometry(0.06, 0.4, 0.04), uni('#7A5230')); p.position.set(x, -0.18, -0.03); g.add(p) }
  const forme = (pts: [number, number][], c: string) => { const m = new Mesh(new ShapeGeometry(new Shape(pts.map(([x, y]) => new Vector3(x, y) as never))), uni(c)); m.position.set(-l / 2 + 0.26, 0, 0.032); g.add(m) }
  forme([[-0.15, -0.04], [0.15, -0.04], [0.09, -0.13], [-0.09, -0.13]], '#C0533A')
  forme([[0.012, -0.02], [0.012, 0.14], [0.12, -0.02]], '#4C93C9')
  forme([[-0.012, -0.02], [-0.012, 0.11], [-0.1, -0.02]], '#E9A83B')
  const t = plaque(renderer, texte, 'Andika', l - 0.55, h - 0.1, '#3A2A1A', null)
  t.position.set(0.2, 0, 0.034)
  g.add(t)
  g.position.set(PLANCHE.x, PLANCHE.y, PLANCHE.z)
  return g
}
