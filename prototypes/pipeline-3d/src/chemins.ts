// Un chemin aux bords doux sur un terrain en facettes (relief.ts). Peint triangle par triangle, un sentier étroit a des
// bords en dents de scie (Jérémie, 22/12 : « pas très beau le sentier »). Ici le terrain garde ses facettes, et la terre
// battue se pose par-dessus : un masque (une petite image vue de haut) dit où est le chemin, la carte graphique en
// adoucit le bord (un fondu d'une vingtaine de centimètres : l'herbe s'use, elle ne se coupe pas). La teinte du terrain ne doit alors plus peindre le chemin elle-même (elle peint l'herbe dessous).
import { Color, DataTexture, LinearFilter, RedFormat, Vector2, type Mesh, type MeshStandardMaterial } from 'three'
import type { Zone } from './relief'

/** Rend `sol` (fait par terrain(…, zone)) avec un chemin là où `sur(x, z)` est vrai ; `tons` : le bord et le milieu. */
export function cheminDoux(sol: Mesh, sur: (x: number, z: number) => boolean, tons: [Color, Color], zone: Zone, pas = 0.1): Mesh {
  const l = Math.ceil((zone.x1 - zone.x0) / pas), h = Math.ceil((zone.z1 - zone.z0) / pas), M = new Float32Array(l * h)
  // D'abord à grands pas (un chemin fait au moins 60 cm), puis finement là où il passe : un grand terrain reste vite fait.
  const G = 3, L = Math.ceil(l / G) + 1, H = Math.ceil(h / G) + 1, gros = new Uint8Array(L * H)
  const en = (i: number, j: number) => sur(zone.x0 + (i + 0.5) * pas, zone.z0 + (j + 0.5) * pas)
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) if (en(i * G, j * G)) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < L && j + b >= 0 && j + b < H) gros[(j + b) * L + i + a] = 1
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) if (gros[Math.round(j / G) * L + Math.round(i / G)] && en(i, j)) M[j * l + i] = 1
  // Flouter (deux fois, dans les deux sens) : le bord devient une pente douce, que la matière coupe au milieu.
  const T = new Float32Array(l * h)
  for (let n = 0; n < 2; n++) {
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) { const k = j * l + i; T[k] = (M[i ? k - 1 : k] + M[k] + M[i < l - 1 ? k + 1 : k]) / 3 }
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) { const k = j * l + i; M[k] = (T[j ? k - l : k] + T[k] + T[j < h - 1 ? k + l : k]) / 3 }
  }
  const image = new DataTexture(Uint8Array.from(M, (v) => Math.round(v * 255)), l, h, RedFormat)
  image.minFilter = image.magFilter = LinearFilter
  image.unpackAlignment = 1
  image.needsUpdate = true

  const m = sol.material as MeshStandardMaterial, avant = m.onBeforeCompile, cle = m.customProgramCacheKey
  m.onBeforeCompile = (s, r) => {
    avant.call(m, s, r)
    Object.assign(s.uniforms, { uChemin: { value: image }, uCheminDe: { value: new Vector2(zone.x0, zone.z0) }, uCheminTaille: { value: new Vector2(l * pas, h * pas) }, uTerreBord: { value: tons[0] }, uTerre: { value: tons[1] } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSol = position.xz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSol; uniform sampler2D uChemin; uniform vec2 uCheminDe, uCheminTaille; uniform vec3 uTerreBord, uTerre;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float cheminIci = texture2D(uChemin, (vSol - uCheminDe) / uCheminTaille).r;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uTerreBord, uTerre, smoothstep(0.5, 1.0, cheminIci)), smoothstep(0.22, 0.7, cheminIci));`)
  }
  m.customProgramCacheKey = () => cle.call(m) + '|chemin'
  m.needsUpdate = true
  return sol
}
