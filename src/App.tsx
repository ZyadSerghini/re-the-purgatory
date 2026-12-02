import { useState } from 'react'
import type { GameState } from '../shared/types.ts'
import { fetchState, setDebugState } from './api.ts'
import Intro from './Intro.tsx'
import Outro from './Outro.tsx'
import Scene1 from './scenes/scene1/Scene1.tsx'
import Scene2 from './scenes/scene2/Scene2.tsx'

// Dev-only shortcuts. They overwrite your server session, so a plain reload stays where they put you.
//   ?scene=N        restart at scene N with the previous scenes' points (?scene=1 resets everything)
//   ?score=K        start with K total points; reaching the scene's target plays its outro
//                   e.g. ?score=5 (scene 1 outro, then scene 2), ?scene=2&score=20 (ending)
const params = new URLSearchParams(window.location.search)
const debug = import.meta.env.DEV && (params.has('scene') || params.has('score'))

// Loaded once per page load, outside React, so StrictMode's double effects can't open two sessions.
const initialState = await (debug
    ? setDebugState({ scene: Number(params.get('scene')), score: Number(params.get('score')) })
    : fetchState())

function App() {
    const [state, setState] = useState(initialState)
    // The outro of the scene just won plays before the next scene; reloading skips it.
    const [outro, setOutro] = useState(initialState.outro)
    // The start menu, on every page load in scene 1 (its click lets scene 1's music play).
    const [intro, setIntro] = useState(initialState.scene === 1)

    function handleState(next: GameState) {
        setOutro(next.outro)
        setState(next)
    }

    if (state.scene === 'end') return <Outro lines={outro ?? []} />
    if (outro) return <Outro lines={outro} onDone={() => setOutro(undefined)} />
    if (intro) return <Intro onDone={() => setIntro(false)} />
    if (state.scene === 1) return <Scene1 state={state} onState={handleState} />
    return <Scene2 state={state} onState={handleState} />
}

export default App
