import { useState } from 'react'
import music from './scenes/scene1/music.ts'
import './intro.css'

// How long the intro takes to fade out after "enter" (also in intro.css).
const FADE_MS = 1000
const TITLE = 'the purgatory'

/**
 * The start menu: the title over a blurred, drifting memory of v1's picture, with grain and a
 * vignette. "enter" starts the music (browsers only play sound after a click) and fades out.
 */
function Intro({ onDone }: { onDone: () => void }) {
    const [leaving, setLeaving] = useState(false)

    function enter() {
        music.play()
        setLeaving(true)
        setTimeout(onDone, FADE_MS)
    }

    return (
        <div id="intro" className={leaving ? 'leaving' : undefined}>
            <div className="intro-memory" />
            <div className="intro-vignette" />
            <div className="intro-grain" />
            <div className="intro-content">
                <p className="intro-whisper">you have been here before</p>
                <h1 className="intro-title" aria-label={TITLE}>
                    {[...TITLE].map((letter, i) => (
                        // Each letter flickers on its own schedule (spread, not random, so it
                        // doesn't change between renders).
                        <span key={i} style={{ animationDelay: `${((i * 7) % 11) * 0.37}s` }}>
                            {letter}
                        </span>
                    ))}
                </h1>
                <p className="intro-warning">
                    Belive me, you're not gonna like what you'll find here
                </p>
                <button id="enter" type="button" onClick={enter} disabled={leaving}>
                    enter
                </button>
            </div>
        </div>
    )
}

export default Intro
