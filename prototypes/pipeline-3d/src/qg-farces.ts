// Les farces de la nuit de tempête, à la poste quartier général (lot F5 des farces, 22/12 ; brief : plume-farces.md).
// La nuit, l'enfant n'a la main qu'à la poste, entre deux veilles (poser les portraits, partir) : c'est là que vivent les
// farces de la nuit. Pendant une veille, une réplique, un portrait tenu, Margot dans la pièce ou le noir : rien (qg.ts).
// Les objets sont fabriqués par atelier/objets/_qg_farces.py et déclarés dans scene/qg.decor.json (« farces »).
// Animations propres à la nuit (première fois : elles restent ici ; la deuxième fois, elles iront dans ANIMS de farces.ts) :
//   - vaciller : la flamme de la bougie se couche au souffle du courant d'air, manque de s'éteindre, se redresse ;
//   - retourner : le parapluie qui sèche est soulevé par le vent, tourne, sa toile se retourne, il retombe ;
//   - emporter : le chapeau de pluie quitte son crochet, fait un tour dans la pièce en culbutant, et revient ;
//   - claquer : le volet du dehors, entrouvert, claque contre la fenêtre, rebondit, puis le vent le rouvre ;
//   - fuite : une goutte tombe du toit dans le seau de temps en temps ; au toucher, une grosse « gloup » qui éclabousse.
import { Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three'
import { jaillir, jet, jouerSon, lisse, q, X, Y, Z, type Anim, type Jet } from './farces'

export const ANIMS_NUIT: Record<string, Anim> = {
  /** La bougie : partie « flamme ». Au repos, elle frémit ; touchée, elle se couche, presque éteinte, puis se redresse. */
  vaciller: {
    duree: 2.4, son: 'fiou',
    toujours: () => true,
    image(f, u, t) {
      const fl = f.partie('flamme')
      if (!fl) return
      let sy = 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 31), sx = 1, pente = 0.06 * Math.sin(t * 7)
      if (u < 2.4) {
        const bas = u < 0.25 ? lisse(u / 0.25) : u < 1.2 ? 1 : 1 - lisse((u - 1.2) / 0.8)
        sy = sy * (1 - 0.78 * bas) + (u > 1.2 && u < 2.4 ? 0.25 * Math.sin(((u - 1.2) / 1.2) * Math.PI) : 0)
        sx = 1 - 0.3 * bas
        pente += bas * (0.9 + 0.25 * Math.sin(u * 23))
      }
      f.poser(fl, undefined, q(Z, -pente).multiply(q(X, 0.15 * Math.sin(t * 5))))
      fl.racine.scale.set(sx, Math.max(0.12, sy), sx)
    },
  },
  /** Le parapluie : partie « toile ». Soulevé par le vent, il tourne, la toile se retourne (étirée à -0,85 en y), puis
   *  se remet à l'endroit et le parapluie retombe. r : haut (0,45 m). */
  retourner: {
    duree: 2.9, son: 'fiou',
    image(f, u) {
      const o = f.o, toile = f.partie('toile')
      if (!o) return
      if (u >= 2.9) { f.poser(o); toile?.racine.scale.set(1, 1, 1); return }
      const leve = u < 0.4 ? lisse(u / 0.4) : u < 2.3 ? 1 : 1 - lisse((u - 2.3) / 0.35)
      const rebond = u > 2.65 ? 0.04 * Math.abs(Math.sin((u - 2.65) * 12)) * (1 - (u - 2.65) / 0.25) : 0
      const d = new Vector3(0, f.r('haut', 0.45) * leve + 0.03 * Math.sin(u * 9) * leve + rebond, 0)
      f.poser(o, d, q(Y, Math.PI * 2 * lisse(u / 2.4)).multiply(q(X, 0.25 * Math.sin(u * 5) * leve)))
      const envers = u < 0.45 ? 0 : u < 0.7 ? lisse((u - 0.45) / 0.25) : u < 1.7 ? 1 : u < 2.0 ? 1 - lisse((u - 1.7) / 0.3) : 0
      const s = 1 - 1.85 * envers + (envers > 0.99 ? 0.08 * Math.sin(u * 30) : 0)
      toile?.racine.scale.set(1 + 0.08 * envers, Math.abs(s) < 0.05 ? (s < 0 ? -0.05 : 0.05) : s, 1 + 0.08 * envers)
    },
  },
  /** Le chapeau : emporté par le courant d'air de la porte, il fait un tour dans la pièce en culbutant, et revient à son
   *  crochet. r : loin (0,65 m vers la pièce), haut (0,25 m). Le déplacement est dans le repère du lieu (x : la pièce). */
  emporter: {
    duree: 3.4, son: 'fiou',
    image(f, u) {
      const o = f.o
      if (!o) return
      if (u >= 3.4) return f.poser(o)
      const a = u / 3.4, s = Math.sin(Math.PI * a)
      const d = new Vector3(-f.r('loin', 0.65) * s, f.r('haut', 0.25) * s + 0.05 * Math.sin(a * Math.PI * 6) * s, 0.4 * s + 0.12 * Math.sin(2 * Math.PI * a))
      f.poser(o, d, q(X, Math.PI * 2 * lisse(a)).multiply(q(Z, 0.5 * Math.sin(a * Math.PI * 5) * s)))
    },
  },
  /** Le volet : entrouvert au repos (le vent le fait bouger un peu) ; touché, il claque contre la fenêtre (le bruit au
   *  moment du choc), rebondit, reste fermé un instant, puis le vent le rouvre. r : ouvert (2 rad, l'angle à refermer au
   *  repos sans vent), pousse (0,45 rad : ce que le vent plein ajoute à l'ouverture). */
  claquer: {
    duree: 3.4,
    toujours: () => true,
    image(f, u, t) {
      // Le vent (0 à 1) l'ouvre davantage (de `pousse` rad) : les rafales, et Margot qui entre par la fenêtre (la page).
      const pousse = f.r('pousse', 0.45) * f.vent()
      const A = f.r('ouvert', 2) + pousse
      const vent = 0.05 * Math.sin(t * 2.3) * (0.6 + 0.4 * Math.sin(t * 0.7)) - pousse
      let c = vent
      if (u < 0.25) c = A * (u / 0.25) ** 2
      else if (u < 0.9) c = A - 0.35 * Math.exp(-(u - 0.25) * 5) * Math.abs(Math.sin((u - 0.25) * 14))
      else if (u < 1.4) c = A
      else if (u < 3.4) c = A * (1 - lisse((u - 1.4) / 2)) + vent * lisse((u - 1.4) / 2)
      if (u >= 0.25 && u < 1 && !f.etat.claque) { f.etat.claque = true; jouerSon('toc') }
      if (u < 0.25 || u >= 3.4) f.etat.claque = false
      f.poser(f.o, undefined, q(Y, c))
    },
  },
  /** Le seau sous la fuite : une goutte tombe du plafond (`plafond`, 1,9 m) de temps en temps (silencieuse) ; touché,
   *  une grosse goutte « gloup » tombe, l'eau éclabousse et le seau tremble. r : eau (0,128 m : la surface dans le seau). */
  fuite: {
    duree: 1.8, son: 'plouf',
    toujours: () => true,
    monter(f) {
      const g = new Mesh(new SphereGeometry(0.011, 8, 6), new MeshBasicMaterial({ color: '#BFE0F4', transparent: true, opacity: 0.85 }))
      g.visible = false
      f.ou.add(g)
      f.etat.goutte = g
      f.etat.petit = jet(f, 5, '#DCEFFA', 0.006, true)
      f.etat.gros = jet(f, 12, '#DCEFFA', 0.011, true)
    },
    image(f, u, t) {
      const o = f.o
      if (!o) return
      const b = f.base(o), haut = f.r('plafond', 1.9), eau = b.p.clone().setY(b.p.y + f.r('eau', 0.128))
      const g = f.etat.goutte as Mesh
      const chute = Math.sqrt((2 * (haut - eau.y)) / 9.8)
      // Une petite goutte toutes les 3,5 s (sauf pendant la grosse).
      const w = (t % 3.5), grosse = u < 1.8
      const tg = grosse ? u : w
      g.visible = tg < chute
      if (g.visible) { g.position.set(eau.x, haut - 4.9 * tg * tg, eau.z); g.scale.set(grosse ? 2.4 : 1, grosse ? 3 : 1.6, grosse ? 2.4 : 1) }
      jaillir(f.etat.petit as Jet, eau, grosse ? -1 : w - chute, 0.4)
      jaillir(f.etat.gros as Jet, eau, grosse ? u - chute : -1, 1.3)
      const choc = grosse && u > chute ? u - chute : 9
      f.poser(o, undefined, q(Z, choc < 1 ? 0.08 * Math.exp(-choc * 4) * Math.sin(choc * 30) : 0))
    },
  },
}
