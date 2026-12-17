// Liste les mots et phrases à lire, et les mots pièges, un par ligne, pour scripts/pronunciada-targets.py.
import { LECTURES, PIEGES, itemsOf } from '../src/data/lectures.ts'
const words = new Set<string>()
for (const l of LECTURES) for (const it of itemsOf(l)) words.add(it.text)
for (const traps of Object.values(PIEGES)) for (const w of traps) words.add(w)
console.log([...words].join('\n'))
