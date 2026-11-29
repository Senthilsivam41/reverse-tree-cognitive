import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { runLegacyMigration } from './state/migrate'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root')

runLegacyMigration(localStorage)

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
