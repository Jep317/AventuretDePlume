// L'album de timbres de Barnabé, posé dans la poste (lot JA0) : un gros livre rouge penché sur un petit support, un
// timbre collé sur la couverture. Fait de trois formes simples, comme le tiroir du casier (src/tournee.ts) : une page
// qui montre la poste le pose où elle veut et l'ouvre au toucher (src/album.ts, ouvrirAlbum).
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three'

export function albumObjet(): Group {
  const g = new Group()
  g.name = 'album'
  const boite = (l: number, h: number, p: number, couleur: string, x = 0, y = 0, z = 0) => {
    const m = new Mesh(new BoxGeometry(l, h, p), new MeshStandardMaterial({ color: couleur, roughness: 0.85 }))
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    return m
  }
  // Le livre, debout et penché en arrière : ses pages entre deux couvertures, un dos doré, un timbre dessus.
  const livre = new Group()
  livre.add(
    boite(0.24, 0.3, 0.012, '#A63A34', 0, 0, 0.026),
    boite(0.24, 0.3, 0.012, '#8A2C28', 0, 0, -0.026),
    boite(0.225, 0.28, 0.042, '#F3E6C8', 0.004, 0, 0),
    boite(0.016, 0.3, 0.064, '#D8B25A', -0.118, 0, 0),
    boite(0.115, 0.14, 0.004, '#FFFDF6', 0.008, 0.02, 0.034),
    boite(0.092, 0.115, 0.004, '#8FCBE3', 0.008, 0.02, 0.0365),
    boite(0.04, 0.04, 0.004, '#E0567A', 0.008, 0.024, 0.039).rotateZ(Math.PI / 4),
  )
  livre.rotation.x = -0.28
  livre.position.y = 0.17
  g.add(livre, boite(0.2, 0.024, 0.13, '#7A4E2C', 0, 0.012, 0.02), boite(0.2, 0.03, 0.014, '#7A4E2C', 0, 0.035, 0.083), boite(0.03, 0.2, 0.014, '#7A4E2C', 0, 0.1, -0.076))
  return g
}
