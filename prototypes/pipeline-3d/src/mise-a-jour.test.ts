import { expect, it } from 'vitest'
import { versionDe } from './mise-a-jour'

it('lit la version d’une page construite, et rien ailleurs', () => {
  expect(versionDe('<script>1</script><script type="module" crossorigin src="./assets/jouer-B_1hH1x4.js"></script>')).toBe('./assets/jouer-B_1hH1x4.js')
  expect(versionDe('<script type="module" src="/src/jouer.ts"></script>')).toBeNull()
  expect(versionDe('<h1>404</h1>')).toBeNull()
})
