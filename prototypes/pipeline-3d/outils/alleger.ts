// Allège un modèle de l'atelier pour la page (jamais pour le contrôle, qui lit le fichier fabriqué) :
// quantification (flottants → entiers 8 à 16 bits) puis compression Meshopt (EXT_meshopt_compression).
// Pas de `reorder` (l'ordre des points est gardé), pas de `prune` (il enlève la peau).
import { Logger, WebIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { quantize } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'

let io: Promise<WebIO> | undefined
const lecteur = () => (io ??= (async () => {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
  return new WebIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
  })
})())

/** `lisse` : normales sur 12 bits au lieu de 8 (les grands corps ronds et unis montraient des facettes). */
export async function alleger(glb: Uint8Array, lisse = false): Promise<Uint8Array> {
  const lire = await lecteur()
  const doc = await lire.readBinary(glb)
  if (doc.getRoot().listAccessors().length === 0) return glb
  await doc.transform(quantize({
    pattern: lisse ? /^(POSITION|TEXCOORD|JOINTS|WEIGHTS|COLOR|NORMAL)(_\d+)?$/ : /^(POSITION|TEXCOORD|JOINTS|WEIGHTS|COLOR)(_\d+)?$/,
    quantizeNormal: lisse ? 12 : 10,
    patternTargets: /^(POSITION|TEXCOORD|JOINTS|WEIGHTS|COLOR|NORMAL|TANGENT)(_\d+)?$/,
  }))
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: lisse ? EXTMeshoptCompression.EncoderMethod.QUANTIZE : EXTMeshoptCompression.EncoderMethod.FILTER })
  return lire.writeBinary(doc)
}

/** Relit un modèle allégé en flottants (pour comparer au fichier fabriqué). */
export async function relire(glb: Uint8Array) {
  return (await lecteur()).readBinary(glb)
}
