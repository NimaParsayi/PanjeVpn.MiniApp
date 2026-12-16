import 'glisse/styles.css'
import '@/styles/app.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initTelegram } from '@/telegram/webapp'
import App from './App'

initTelegram()

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
