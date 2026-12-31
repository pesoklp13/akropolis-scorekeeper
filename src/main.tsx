import '@fontsource-variable/commissioner/wght.css'
import '@fontsource/gfs-neohellenic/greek-700.css'
import '@fontsource/gfs-neohellenic/latin-700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { AppProvider } from './state/AppProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
)
