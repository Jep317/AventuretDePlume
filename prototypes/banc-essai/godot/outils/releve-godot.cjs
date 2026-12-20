// Le relevé de la piste Godot, dans le format commun, pour le même outil de contrôle.
// Usage : node godot/outils/releve-godot.cjs <relevé de la couche commune> <scene.json> <sortie>
// Godot (sans écran) rejoue la scène à 60 images par seconde et réécrit ce qu'il a placé lui-même :
// coudes et genoux viennent de son outil d'articulation, le reste est repris tel quel.
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const [source, scene, sortie] = process.argv.slice(2)
const godot = process.env.GODOT || '/home/user/godot/Godot_v4.6.2-stable_linux.x86_64'
fs.mkdirSync(sortie, { recursive: true })
const tmp = path.join(sortie, 'partition')
execFileSync('node', [path.join(__dirname, 'partition.cjs'), source, scene, tmp, '1'], { stdio: 'inherit' })
execFileSync(godot, ['--headless', '--path', path.join(__dirname, '..'), '--', `--releve=${path.resolve(tmp)}`, `--sortie=${path.resolve(sortie)}`], { stdio: 'inherit' })
const r = JSON.parse(fs.readFileSync(path.join(source, 'releve.json'), 'utf8'))
fs.writeFileSync(path.join(sortie, 'releve.json'), JSON.stringify({ ...r, piste: 'godot' }))
fs.rmSync(tmp + '.json')
fs.rmSync(tmp + '.bin')
