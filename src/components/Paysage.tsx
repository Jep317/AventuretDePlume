import { useEffect, useState } from 'react'
import { DEBOUT, pleinEcran, saitTourner } from '../engine/paysage'
import { Btn } from './ui'

/** Par-dessus le jeu tant que le téléphone est debout. */
export function Paysage() {
  const [debout, setDebout] = useState(() => matchMedia(DEBOUT).matches)
  const [laisser, setLaisser] = useState(false)
  useEffect(() => {
    const m = matchMedia(DEBOUT)
    const h = () => setDebout(m.matches)
    m.addEventListener('change', h)
    return () => m.removeEventListener('change', h)
  }, [])
  if (!debout || laisser) return null
  return (
    <div className="paysage" role="dialog" aria-label="Tourne ton téléphone">
      <span className="paysage-telephone" aria-hidden="true" />
      <p>Tourne ton téléphone !</p>
      {saitTourner() ? (
        <Btn variant="ok" size="lg" label="Jouer en grand" onClick={() => void pleinEcran()}>
          Jouer en grand
        </Btn>
      ) : (
        // Rotation bloquée dans les réglages, et navigateur qui ne sait pas tourner : on ne ferme pas la porte du jeu.
        <Btn variant="ghost" size="sm" label="Rester debout" onClick={() => setLaisser(true)}>
          Rester debout
        </Btn>
      )}
    </div>
  )
}
