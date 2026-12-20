// Les corps déclarés par les personnages du banc.
import { BARNABE_SHAPE, PLUME_SHAPE } from '../../../personnages-libres/src/characters'
import { BADGER_GAIT, OWL_GAIT } from '../../../personnages-libres/src/poses'
import { corpsDe, type Corps } from './corps'

export const TROUPE: Record<string, Corps> = {
  barnabe: corpsDe('Barnabé', BARNABE_SHAPE, BADGER_GAIT, 0.44),
  plume: corpsDe('Plume', PLUME_SHAPE, OWL_GAIT, 0.3),
}
