import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { configureAmplify } from './lib/amplify.ts'

// Primero la configuración de Cognito (en la página publicada viene de /config.json).
// La app se importa DESPUÉS, porque al cargar ya necesita saber si hay login o solo demo.
await configureAmplify()
const { default: App } = await import('./App.tsx')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
