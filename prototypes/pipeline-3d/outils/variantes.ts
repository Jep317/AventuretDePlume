// Rejoue le contrôle sur des variantes de la scène, sans toucher au code : la pomme ailleurs sur
// la table, plus petite, plus grosse, l'autre main. Sert à savoir si ce qui marche ici tient
// ailleurs, ou seulement sur la scène qui a servi à régler.
// Usage : npx tsx outils/variantes.ts
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const ici = (p: string) => new URL(p, import.meta.url).pathname
const base = JSON.parse(readFileSync(ici('../scene/essai.json'), 'utf8'))
const V: [string, (d: typeof base) => void][] = [
  ['la scène de l\'essai', () => {}],
  ['pomme plus près du bord', (d) => (d.pomme.en = [0.2, 0.17])],
  ['pomme plus loin sur la table', (d) => (d.pomme.en = [0.2, 0.03])],
  ['pomme plus à droite', (d) => (d.pomme.en = [0.32, 0.1])],
  ['pomme devant lui', (d) => (d.pomme.en = [0.1, 0.11])],
  ['petite pomme (3 cm de rayon)', (d) => (d.pomme.rayon = 0.03)],
  ['grosse pomme (5,5 cm de rayon)', (d) => (d.pomme.rayon = 0.055)],
  ['main gauche, pomme à gauche', (d) => { d.barnabe.main = 'L'; d.pomme.en = [-0.1, 0.11] }],
  ['Barnabé plus loin de la table', (d) => (d.barnabe.recul = 0.36)],
]
mkdirSync('/tmp/pipeline-3d/variantes', { recursive: true })
const lignes: unknown[] = []
for (const [nom, change] of V) {
  const d = structuredClone(base)
  change(d)
  const f = `/tmp/pipeline-3d/variantes/scene.json`
  writeFileSync(f, JSON.stringify(d))
  execFileSync('npx', ['tsx', ici('controle.ts'), '/tmp/pipeline-3d/variantes'], { env: { ...process.env, SCENE: f }, encoding: 'utf8' })
  const r = JSON.parse(readFileSync('/tmp/pipeline-3d/variantes/rapport-peau.json', 'utf8'))
  const pire = r.endroits[0]
  console.log(`${nom.padEnd(34)} volumes : ${r.volumes.figes} figées, ${r.volumes.stricts} strictes en ${r.volumes.endroitsStricts} endroits ; peau : ${r.traversees} en ${r.endroits.length} endroits${pire ? ` (pire ${(pire.max * 100).toFixed(1)} cm, ${pire.quoi})` : ''} ; penché ${Math.round(r.choix.penche * 100)} % ; hors de portée ${(r.horsPortee * 100).toFixed(1)} cm`)
  lignes.push({ nom, figees: r.volumes.figes, strictes: r.volumes.stricts, endroitsStricts: r.volumes.endroitsStricts, peau: r.traversees, endroitsPeau: r.endroits.length, pire: pire ? { cm: Math.round(pire.max * 1000) / 10, quoi: pire.quoi } : null, penche: r.choix.penche, horsPortee: r.horsPortee })
}
writeFileSync(ici('../scene/variantes.json'), JSON.stringify(lignes, null, 1) + '\n')
