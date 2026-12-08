import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { guardDevtools } from './devtoolsGuard.ts'

// Production only: opening devtools wipes the session (src/devtoolsGuard.ts).
guardDevtools()

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>
)
