import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Missing application root')
}

createRoot(root).render(
  <StrictMode>
    <main>
      <h1>University Academic Planner</h1>
      <p>An independent academic planning project for university students.</p>
    </main>
  </StrictMode>,
)
