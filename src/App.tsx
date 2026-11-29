import { useState } from 'react'
import type { GameState } from '../shared/types.ts'
import { fetchState, setDebugState } from './api.ts'
import Scene1 from './scenes/scene1/Scene1.tsx'
import Outro from './scenes/scene1/Outro.tsx'
import Scene2 from './scenes/scene2/Scene2.tsx'

// Dev-only shortcuts. They overwrite your server session, so a plain reload stays where they put you.
//   ?score=N      scene 1 with N points (?score=0 resets)
//   ?scene=outro  the three lines, then scene 2
//   ?scene=2      scene 2 directly
const params = new URLSearchParams(window.location.search)
const debugScene = import.meta.env.DEV ? params.get('scene') : null
const debugScore = import.meta.env.DEV ? params.get('score') : null

function loadState() {
    if (debugScene === '2' || debugScene === 'outro') return setDebugState({ won: true })
    if (debugScore !== null) return setDebugState({ score: Number(debugScore) || 0 })
    return fetchState()
}

// Loaded once per page load, outside React, so StrictMode's double effects can't open two sessions.
const initialState = await loadState()

function App() {
    const [state, setState] = useState(initialState)
    // The outro plays when scene 1 is won in this tab; reloading in scene 2 skips it.
    const [showOutro, setShowOutro] = useState(debugScene === 'outro')

    function handleState(next: GameState) {
        if (next.scene === 2) setShowOutro(true)
        setState(next)
    }

    if (state.scene === 1) return <Scene1 state={state} onState={handleState} />
    if (showOutro) return <Outro lines={state.outro} onDone={() => setShowOutro(false)} />
    return <Scene2 />
}

export default App
