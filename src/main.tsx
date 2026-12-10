import '@fontsource-variable/inter'
import '@fontsource/instrument-serif'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './planner/App.tsx'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root.')

createRoot(root).render(<StrictMode><App /></StrictMode>)
