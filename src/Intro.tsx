import { useState } from 'react'
import music from './scenes/scene1/music.ts'
import './intro.css'

// How long the intro takes to fade out after "enter".
const FADE_MS = 1000

/** The start menu (The Purgatory v1's first page). "enter" starts the music and fades out. */
function Intro({ onDone }: { onDone: () => void }) {
    const [leaving, setLeaving] = useState(false)

    function enter() {
        music.play()
        setLeaving(true)
        setTimeout(onDone, FADE_MS)
    }

    return (
        <div id="intro" className={leaving ? 'leaving' : undefined}>
            <p className="title">The purgatory</p>
            {/* v1's title tag was never closed, which left this empty paragraph. */}
            <p />
            <p id="warning">Belive me, you're not gonna like what you'll find here</p>
            <img src="/img/intro/dawg.jpg" alt="" />
            <p id="enter" onClick={leaving ? undefined : enter}>
                enter
            </p>
        </div>
    )
}

export default Intro
