// Les farces de la rivière (lot F3, 22/12) : les animations propres à la rive du moulin, à la berge aux saules et à la
// hutte, en plus des communes (src/farces.ts). Les farces elles-mêmes sont déclarées dans les fichiers de décor
// (scene/riviere-ouest.decor.json, berge.decor.json, hutte.decor.json, « farces »).
// À la deuxième fois (un gland qui tombe d'un chêne, un canard ailleurs), l'anim passe dans ANIMS.
import { Group, Vector3, type Object3D } from 'three'
import { lisse, monterFarces, q, X, Y, type Anim, type DeclFarce, type Farces } from './farces'
import type { Objet } from './tableau'

export const ANIMS_RIVIERE: Record<string, Anim> = {
  /** Tomber (la pomme de pin du sapin) : se décroche, tombe de `haut` m, rebondit, roule de `roule` m (+x local), reste
   *  un moment par terre, puis disparaît et repousse à sa branche. r : haut (0,6 m), roule (0,3 m). */
  tomber: {
    duree: 4.2, son: 'toc',
    image(f, u) {
      const o = f.o
      if (!o) return
      const H = f.r('haut', 0.6), L = f.r('roule', 0.3)
      let d = new Vector3(), r = 0, s = 1
      if (u < 0.15) r = 0.3 * Math.sin((u / 0.15) * Math.PI * 2)                       // elle se décroche en tremblant
      else if (u < 0.6) { const v = (u - 0.15) / 0.45; d.y = -H * v * v }               // la chute
      else if (u < 1.0) { const v = (u - 0.6) / 0.4; d = new Vector3(L * 0.3 * v, -H + 0.1 * 4 * v * (1 - v), 0); r = -v * 1.5 }
      else if (u < 1.6) { const v = lisse((u - 1.0) / 0.6); d = new Vector3(L * (0.3 + 0.7 * v), -H, 0); r = -1.5 - v * 3 }
      else if (u < 3.4) { d = new Vector3(L, -H, 0); r = -4.5 }
      else if (u < 3.7) { d = new Vector3(L, -H, 0); r = -4.5; s = 1 - lisse((u - 3.4) / 0.3) }   // elle s'efface
      else s = lisse((u - 3.7) / 0.5)                                                   // et repousse à sa branche
      f.poser(o, d.applyQuaternion(f.base(o).q), q(new Vector3(0, 0, 1), r))
      o.racine.scale.setScalar(Math.max(0.001, s))
    },
  },
  /** Plonger cul en l'air (le canard du lac) : bascule la tête sous l'eau, le derrière en l'air, gigote des pattes,
   *  puis se redresse en s'ébrouant. r : bascule (1,9 rad). */
  culEnLair: {
    duree: 3.4, son: 'plouf',
    image(f, u) {
      const o = f.o
      if (!o) return
      const b = f.r('bascule', 1.9)
      const k = u < 0.4 ? lisse(u / 0.4) : u < 2.4 ? 1 : u < 2.8 ? 1 - lisse((u - 2.4) / 0.4) : 0
      const gigote = u > 0.4 && u < 2.4 ? 0.12 * Math.sin(u * 22) : 0
      const ebroue = u > 2.8 && u < 3.4 ? 0.25 * Math.sin((u - 2.8) * 30) * (1 - (u - 2.8) / 0.6) : 0
      // Il bascule autour d'un point au niveau de l'eau, un peu devant lui : le derrière monte, la tête descend.
      f.poser(o, new Vector3(0, 0.04 * k, -0.05 * k).applyQuaternion(f.base(o).q), q(X, b * k + gigote).multiply(q(Y, ebroue)))
    },
  },
  /** Filer sur l'eau (la cane et ses canetons) : ils nagent tout droit (+z local) sur `loin` m, font demi-tour et
   *  reviennent à leur place, en dodelinant. r : loin (2,4 m). */
  filer: {
    duree: 7, son: 'cui',
    image(f, u) {
      const o = f.o
      if (!o) return
      const L = f.r('loin', 2.4), b = f.base(o)
      let x = 0, a = 0
      if (u < 3) x = L * lisse(u / 3)
      else if (u < 3.6) { x = L; a = Math.PI * lisse((u - 3) / 0.6) }
      else if (u < 6.6) { x = L * (1 - lisse((u - 3.6) / 3)); a = Math.PI }
      else if (u < 7) a = Math.PI * (1 + lisse((u - 6.6) / 0.4))
      const dod = u < 7 ? 0.08 * Math.sin(u * 7) : 0
      f.poser(o, new Vector3(0, 0.006 * Math.sin(u * 9), x).applyQuaternion(b.q), q(Y, a + dod))
    },
  },
}

/** Les farces d'un lieu dont certaines flottent sur une eau qui monte et descend (le lac de la hutte : le barrage).
 *  Celles qui disent « flotte »: true sont montées dans un groupe qui suit `niveau()` : leur toucher et leurs
 *  éclaboussures montent et descendent avec l'eau (l'objet, lui, est accroché à un flotteur « flotte.* » que le
 *  barrage lève). Les autres sont montées dans le groupe du lieu. On rend un seul jeu de farces. */
export function farcesAvecFlotte(M: (id: string) => Objet | undefined, ou: Object3D, liste: DeclFarce[], niveau: () => number): Farces {
  const lac = new Group()
  lac.name = 'farces qui flottent'
  ou.add(lac)
  const n0 = niveau()
  const flotte = (d: DeclFarce) => !!(d as { flotte?: boolean }).flotte
  const deux = [monterFarces(M, ou, liste.filter((d) => !flotte(d)), { anims: ANIMS_RIVIERE }), monterFarces(M, lac, liste.filter(flotte), { anims: ANIMS_RIVIERE })]
  const de = (nom: string) => deux.find((f) => f.noms.includes(nom))!
  return {
    noms: deux.flatMap((f) => f.noms),
    milieu: (nom) => de(nom).milieu(nom),
    jouees: () => deux.flatMap((f) => f.jouees()),
    // la plus petite chose sous le doigt gagne, dans chaque jeu ; le lieu d'abord (rien ne s'y chevauche)
    toucher: (rayon) => deux[0].toucher(rayon) ?? deux[1].toucher(rayon),
    vise: (rayon) => deux.some((f) => f.vise(rayon)),
    survoler: (rayon) => { const a = deux[0].survoler(rayon); return deux[1].survoler(a ? null : rayon) || a },
    jouer: (nom) => de(nom)?.jouer(nom) ?? false,
    tropPres: (utiles, ecart) => deux.flatMap((f) => f.tropPres(utiles, ecart)),
    image(t, dt) { lac.position.y = niveau() - n0; for (const f of deux) f.image(t, dt) },
  }
}
