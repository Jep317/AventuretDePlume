import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/fonts.css'
import './styles/app.css'
import './styles/house.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Hors ligne : service worker uniquement quand le jeu est servi en http(s) (GitHub Pages…).
// Ouvert directement depuis le disque (file://), le fichier unique fonctionne déjà sans réseau.
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !import.meta.env.DEV) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}

// Outils de diagnostic (console) : analyse d'enregistrements par Claude, sans effet sur le jeu.
void Promise.all([import('./audio/pronunciada'), import('./audio/sentence'), import('./audio/pronCheck'), import('./state/store')]).then(([p, s, c, st]) => {
  ;(window as unknown as { __plumeDebug: object }).__plumeDebug = { ...p, ...s, ...c, updateSettings: st.updateSettings, getState: st.getState }
})
