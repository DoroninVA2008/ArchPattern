import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import APosp from './aposp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <APosp />
  </StrictMode>,
)
