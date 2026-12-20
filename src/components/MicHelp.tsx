import { useEffect, useRef, useState } from 'react'
import { MicIcon } from './Icons'
import {
  chromeIntentUrl,
  isAndroid,
  isInAppBrowser,
  micPermission,
  onMicPermissionChange,
  requestMic,
  unblockSteps,
} from '../audio/micAccess'

/**
 * Micro refusé : une petite carte (pour l'adulte) qui dit quoi faire, en un ou deux gestes.
 * - lien ouvert dans le navigateur d'une appli : « Ouvrir dans Chrome » ;
 * - fenêtre d'autorisation fermée : « Autoriser le micro » la redemande ;
 * - micro bloqué pour le site : le chemin exact dans le navigateur, et le jeu repart
 *   tout seul dès que c'est autorisé (sans recharger la page).
 * Le bouton vert permet toujours de continuer sans micro.
 */
export function MicHelp({ onAllowed }: { onAllowed: () => void }) {
  const inApp = isInAppBrowser()
  const [blocked, setBlocked] = useState(false)
  const [asking, setAsking] = useState(false)
  const allowed = useRef(onAllowed)
  allowed.current = onAllowed

  useEffect(() => {
    void micPermission().then((p) => setBlocked(p === 'denied'))
    return onMicPermissionChange((p) => {
      if (p === 'granted') allowed.current()
      else setBlocked(p === 'denied')
    })
  }, [])

  const ask = async () => {
    setAsking(true)
    const ok = await requestMic()
    setAsking(false)
    if (ok) return onAllowed()
    setBlocked((await micPermission()) !== 'prompt')
  }

  if (inApp)
    return (
      <div className="mic-help" role="status">
        <p className="mic-help-title">
          <MicIcon size={22} off /> Ce navigateur ne laisse pas Plume utiliser le micro.
        </p>
        {isAndroid() ? (
          <a className="btn btn-primary btn-md mic-help-btn" href={chromeIntentUrl()}>
            Ouvrir le jeu dans Chrome
          </a>
        ) : (
          <p>Ouvre le jeu dans ton navigateur habituel (menu ⋯ › « Ouvrir dans le navigateur »).</p>
        )}
      </div>
    )

  return (
    <div className="mic-help" role="status">
      <p className="mic-help-title">
        <MicIcon size={22} off /> Plume a besoin du micro pour t’écouter.
      </p>
      {blocked ? (
        <>
          <p>Le micro est bloqué pour ce site. Pour le débloquer :</p>
          <ol>
            {unblockSteps().map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <p className="mic-help-note">Ensuite, reviens ici : Plume t’écoutera toute seule.</p>
          <button type="button" className="btn btn-soft btn-md mic-help-btn" onClick={() => void ask()} disabled={asking}>
            Réessayer
          </button>
        </>
      ) : (
        <button type="button" className="btn btn-primary btn-md mic-help-btn" onClick={() => void ask()} disabled={asking}>
          Autoriser le micro
        </button>
      )}
    </div>
  )
}
