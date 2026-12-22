import { describe, expect, it } from 'vitest'
import { hauteur } from './alpage-relief'
import { ALLER, RETOUR } from './planer-trajets'
import { EMPORTE, Vol, type Evenement, type Trajet } from './planer-vol'

/** Joue un trajet : à chaque étape on touche le courant de rang `rang(étape)` après `apres` secondes (jamais : Infinity). */
function jouer(T: Trajet, rang: (e: number) => number, apres = 1.5, dt = 1 / 30) {
  const v = new Vol(T, hauteur), ev: Evenement[] = []
  let t = 0, bas = Infinity, saut = 0, coup = 0
  while (v.phase !== 'fini' && t < 400) {
    if (v.phase === 'attente' && v.t >= apres) { const o = v.offerts; ev.push(...v.choisir(o[Math.min(o.length - 1, rang(v.etape))].id)) }
    const a = [v.x, v.y, v.z, v.lacet]
    ev.push(...v.avancer(dt)); t += dt
    saut = Math.max(saut, Math.hypot(v.x - a[0], v.y - a[1], v.z - a[2]) / dt)
    coup = Math.max(coup, Math.abs(Math.atan2(Math.sin(v.lacet - a[3]), Math.cos(v.lacet - a[3]))) / dt)
    if (!v.auSol && v.phase !== 'pose' && !(v.etape === 0 && v.phase === 'vers')) bas = Math.min(bas, v.y - hauteur(v.x, v.z))
  }
  return { v, t, ev, bas, saut, coup }
}
const CHEMINS = [0, 1, 2, 3].map((n) => (e: number) => (n >> (e % 2)) & 1)

describe('planer d’un courant d’air à l’autre', () => {
  for (const [nom, T] of [['aller', ALLER], ['retour', RETOUR]] as const) {
    it(`${nom} : par tous les courants on arrive, sans toucher le sol ni à-coup`, () => {
      for (const c of CHEMINS) {
        const j = jouer(T, c)
        expect(j.v.phase).toBe('fini')
        expect(j.t).toBeGreaterThan(20)
        expect(j.t).toBeLessThan(60)
        expect(j.bas).toBeGreaterThan(1)
        expect(j.saut).toBeLessThan(14)
        expect(j.coup).toBeLessThan(6)
        expect(j.ev.filter((e) => e.quoi === 'entre').length).toBe(T.etapes.length)
      }
    })
    it(`${nom} : sans rien toucher, la consigne est redite, puis le vent emporte Plume`, () => {
      const j = jouer(T, () => 0, Infinity)
      expect(j.v.phase).toBe('fini')
      expect(j.ev.filter((e) => e.quoi === 'relance').length).toBe(2 * T.etapes.length)
      expect(j.ev.filter((e) => e.quoi === 'emporte').length).toBe(T.etapes.length)
      expect(j.t).toBeGreaterThan(EMPORTE)
    })
  }
  it('on ne choisit que ce qui est proposé, et une image lente donne le même vol', () => {
    const v = new Vol(ALLER, hauteur)
    expect(v.choisir('nuages-est')).toEqual([])
    expect(v.choisir('cour').length).toBe(1)
    expect(v.choisir('cour')).toEqual([])
    expect(Math.abs(jouer(ALLER, () => 0, 1.5, 0.2).t - jouer(ALLER, () => 0, 1.5, 1 / 60).t)).toBeLessThan(3)
  })
  it('elle se pose à sa place dans la cour', () => {
    const { v } = jouer(RETOUR, () => 1)
    expect([v.x, v.y, v.z].map((n) => +n.toFixed(2))).toEqual([-0.4, 0, 0.4])
    expect(v.auSol).toBe(true)
  })
})
