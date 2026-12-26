// Le lecteur de modèles commun : il sait lire les fichiers fabriqués (flottants) comme les fichiers
// allégés pour la page (quantifiés et compressés Meshopt, voir outils/alleger.ts).
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

let lecteur: GLTFLoader | undefined
export const chargeur = (): GLTFLoader => (lecteur ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
