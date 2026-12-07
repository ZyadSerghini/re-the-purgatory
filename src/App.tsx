import { useState, type ReactNode } from 'react'
import type { GameState } from '../shared/types.ts'
import { fetchState, setDebugState } from './api.ts'
import Intro from './Intro.tsx'
import Outro, { Ending, EndingEye } from './Outro.tsx'
import Scene1 from './scenes/scene1/Scene1.tsx'
import Scene2 from './scenes/scene2/Scene2.tsx'
import { playSong } from './scenes/scene2/music.ts'

// Dev-only shortcuts. They overwrite your server session, so a plain reload stays where they put you.
//   ?scene=N        restart at scene N with the previous scenes' points (?scene=1 resets everything)
//   ?score=K        start with K total points; reaching the scene's target plays its outro
//                   e.g. ?score=5 (scene 1 outro, then scene 2), ?scene=2&score=30 (ending)
//   ?outro=N        play scene N's outro (transition), then carry on to what follows it
const params = new URLSearchParams(window.location.search)
const debug = import.meta.env.DEV && ['scene', 'score', 'outro'].some((name) => params.has(name))

// Loaded once per page load, outside React, so StrictMode's double effects can't open two sessions.
const initialState = await (debug
    ? setDebugState({
          scene: Number(params.get('scene')),
          score: Number(params.get('score')),
          outro: Number(params.get('outro')),
      })
    : fetchState())

// How long the scene after an outro takes to fade in from white (also in outro.css).
const FROM_WHITE_MS = 1500

// The game's ending: scene 2 fades to black except its eye flower, then Ending.
const TO_BLACK_MS = 3000

function App() {
    const [state, setState] = useState(initialState)
    // The outro of the scene just won plays before the next scene; reloading skips it.
    const [outro, setOutro] = useState(initialState.outro)
    // The start menu, on every page load in scene 1 (its click lets scene 1's music play).
    const [intro, setIntro] = useState(initialState.scene === 1)
    // Right after an outro: white behind the next scene while it fades in.
    const [fromWhite, setFromWhite] = useState(false)
    // The game was just won: scene 2 is fading to black (TO_BLACK_MS) before the ending.
    const [toBlack, setToBlack] = useState(false)

    function endOutro() {
        setOutro(undefined)
        setFromWhite(true)
        setTimeout(() => setFromWhite(false), FROM_WHITE_MS)
    }

    function handleState(next: GameState) {
        if (next.scene === 'end' && state.scene !== 'end') {
            setToBlack(true)
            setTimeout(() => {
                setOutro(next.outro)
                setState(next)
            }, TO_BLACK_MS)
            return
        }
        setOutro(next.outro)
        setState(next)
    }

    if (state.scene === 'end') {
        return <Ending lines={outro ?? []} />
    }
    if (outro) {
        // Scene 1's outro (the next scene is 2) starts Cherry Crush, looping, as it fades out.
        const scene1 = state.scene === 2
        return (
            <Outro
                lines={outro}
                onDone={endOutro}
                playSong={scene1 ? playSong : undefined}
                className={scene1 ? 'scene1' : undefined}
            />
        )
    }
    if (intro) return <Intro onDone={() => setIntro(false)} />
    const scene: ReactNode =
        state.scene === 1 ? (
            <Scene1 state={state} onState={handleState} />
        ) : (
            <Scene2 state={state} onState={handleState} />
        )
    return (
        <>
            {fromWhite && <div className="from-white" />}
            {scene}
            {toBlack && (
                <div className="to-black" style={{ animationDuration: `${TO_BLACK_MS}ms` }}>
                    <EndingEye />
                </div>
            )}
        </>
    )
}

export default App
