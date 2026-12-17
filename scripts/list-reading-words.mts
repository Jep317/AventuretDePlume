// Liste les mots à lire (hors phrases), un par ligne, pour scripts/pronunciada-targets.py.
import { LECTURES, itemsOf } from '../src/data/lectures.ts'
const words = new Set<string>()
for (const l of LECTURES) if (l.kind !== 'phrases') for (const it of itemsOf(l)) words.add(it.text)
console.log([...words].join('\n'))
