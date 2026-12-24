// Rougir (chapitre du mystère, lot ED3 : Pépin et son poème) : les joues roses montent, sur n'importe quel personnage, sans
// toucher à son image. La couleur s'ajoute dans la matière de la peau, d'après la place de chaque point AU REPOS : elle suit
// donc la tête et toutes les grimaces. À poser une fois, après `habiller` ; puis `rougir.dose = 0 à 1`.
import { Color, Vector3, type MeshStandardMaterial } from 'three'
import type { Personnage } from './personnage'

export class Rougir {
  private readonly u = { value: 0 }
  get dose(): number { return this.u.value }
  set dose(x: number) { this.u.value = Math.min(Math.max(x, 0), 1) }

  /** `joues` : où sont les joues par rapport à l'œil, et leur rayon, en part du rayon de la tête. */
  constructor(b: Personnage, o: { couleur?: string; dehors?: number; bas?: number; rayon?: number } = {}) {
    const r = Math.max(...(b.fiche.ancres.tete.rayons ?? [0.12]))
    const joue = (c: 'L' | 'R') => new Vector3(...b.fiche.yeux[c].centre).add(new Vector3((c === 'L' ? 1 : -1) * r * (o.dehors ?? 0.3), -r * (o.bas ?? 0.46), 0))
    const m = b.peau.material as MeshStandardMaterial
    const donnees = {
      uRouge: this.u, uTeinte: { value: new Color(o.couleur ?? '#E8566E') }, uJoueL: { value: joue('L') }, uJoueR: { value: joue('R') },
      uRayon: { value: r * (o.rayon ?? 0.42) }, uRepos: { value: b.peauAuRepos },
    }
    const avant = m.onBeforeCompile
    m.onBeforeCompile = (s, R) => {
      avant.call(m, s, R)
      Object.assign(s.uniforms, donnees)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uRepos;\nvarying vec3 vRepos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRepos = (uRepos * vec4(position, 1.0)).xyz;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRouge, uRayon;\nuniform vec3 uTeinte, uJoueL, uJoueR;\nvarying vec3 vRepos;')
        .replace('#include <map_fragment>', `#include <map_fragment>
  { // Une joue est vue de face : sa profondeur compte moins que sa place sur le visage.
    vec3 g = (vRepos - uJoueL) * vec3(1.0, 1.0, 0.45), d = (vRepos - uJoueR) * vec3(1.0, 1.0, 0.45);
    float pres = min(dot(g, g), dot(d, d)) / (uRayon * uRayon);
    float k = uRouge * 0.72 * smoothstep(1.0, 0.12, pres) * step(0.0, vRepos.z) * smoothstep(0.02, 0.09, dot(diffuseColor.rgb, vec3(0.333)));   // ni les moustaches ni le nez
    diffuseColor.rgb = mix(diffuseColor.rgb, uTeinte * (0.55 + 0.45 * dot(diffuseColor.rgb, vec3(0.333))), k);
  }`)
    }
    m.customProgramCacheKey = () => 'rougir'
    m.needsUpdate = true
  }
}
