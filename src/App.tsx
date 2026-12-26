import { lazy, Suspense, useState } from 'react'
import { BADGES } from './data/rewards'
import { useToasts } from './state/announce'
import { SplashScreen } from './screens/SplashScreen'
import { MapScreen } from './screens/MapScreen'
import { LevelScreen } from './screens/LevelScreen'
import { FirstStepsScreen } from './screens/FirstStepsScreen'
import { TrainingScreen } from './screens/TrainingScreen'
import { ChallengeScreen } from './screens/ChallengeScreen'
import { DictationScreen } from './screens/DictationScreen'
import { ReadingScreen } from './screens/ReadingScreen'
import { CollectionScreen } from './screens/CollectionScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ParentScreen } from './screens/ParentScreen'
import { HouseScreen } from './screens/HouseScreen'
import { Paysage } from './components/Paysage'
import { House3D } from './screens/House3D'
import { troisPossible } from './trois/chargement'
import { JEU_3D } from './enLigne'
import { stopSpeaking } from './audio/voice'

export type Route =
  | { name: 'splash' }
  | { name: 'map' }
  | { name: 'level'; id: string }
  | { name: 'firststeps'; id: string }
  | { name: 'training'; id: string }
  | { name: 'challenge'; id: string }
  | { name: 'dictation'; id: string }
  | { name: 'reading'; id: string }
  | { name: 'collection' }
  | { name: 'settings' }
  | { name: 'parent' }
  | { name: 'house' }

export type Go = (r: Route) => void

/**
 * Aperçu de l'aventure (build avec VITE_ADVENTURE_PREVIEW) : l'écran d'essai seul.
 * Sans cette variable, rien de l'aventure n'entre dans le jeu.
 */
const AdventurePreview = import.meta.env.VITE_ADVENTURE_PREVIEW ? lazy(() => import('./adventure/ecran/AventureEssai')) : null

export default function App() {
  const [route, setRoute] = useState<Route>(import.meta.env.VITE_HOUSE_PREVIEW ? { name: 'house' } : { name: 'splash' })
  const go: Go = (r) => {
    stopSpeaking()
    setRoute(r)
    window.scrollTo(0, 0)
  }
  const toasts = useToasts()
  // Tests automatiques dans un navigateur (bench/e2e) : aller droit à un écran.
  ;(window as unknown as { __plumeGo?: Go }).__plumeGo = go

  if (AdventurePreview)
    return (
      <div className="app">
        <Suspense fallback={null}>
          <AdventurePreview />
        </Suspense>
      </div>
    )

  let screen
  switch (route.name) {
    case 'splash':
      screen = <SplashScreen go={go} />
      break
    case 'map':
      screen = <MapScreen go={go} />
      break
    case 'level':
      screen = <LevelScreen go={go} id={route.id} key={route.id} />
      break
    case 'firststeps':
      screen = <FirstStepsScreen go={go} id={route.id} key={route.id} />
      break
    case 'training':
      screen = <TrainingScreen go={go} id={route.id} key={route.id} />
      break
    case 'challenge':
      screen = <ChallengeScreen go={go} id={route.id} key={route.id} />
      break
    case 'dictation':
      screen = <DictationScreen go={go} id={route.id} key={route.id} />
      break
    case 'reading':
      screen = <ReadingScreen go={go} id={route.id} key={route.id} />
      break
    case 'collection':
      screen = <CollectionScreen go={go} />
      break
    case 'settings':
      screen = <SettingsScreen go={go} />
      break
    case 'parent':
      screen = <ParentScreen go={go} />
      break
    case 'house':
      screen = troisPossible() ? <House3D go={go} /> : <HouseScreen go={go} />
      break
  }

  return (
    <div className={`app route-${route.name}`}>
      {screen}
      {/* L'accueil se joue debout (son bouton couche l'écran) ; les réglages et l'espace parent ont un clavier à taper. */}
      {JEU_3D && !['splash', 'settings', 'parent'].includes(route.name) && <Paysage />}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => {
          const b = BADGES.find((x) => x.id === t.id)!
          return (
            <div className="toast" key={t.key}>
              <span className="toast-icon">{b.icon}</span>
              <span>{b.name}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
