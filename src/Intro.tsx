import { useState } from 'react'
import MirageFilter from './MirageFilter.tsx'
import music from './scenes/scene1/music.ts'
import './intro.css'

// How long the intro takes to fade out after "enter" (also in intro.css).
const FADE_MS = 1000
const TITLE = 'the purgatory'

// Eyes staring from the dark, in a loose ring around the title and filling the screen outside it: where each one is (% of the
// screen), its size (vmin) and its angle (degrees).
const EYES = [
    { left: 50, top: 13, size: 14.6, angle: -8 },
    { left: 35, top: 17, size: 9.3, angle: 25 },
    { left: 65, top: 16, size: 12, angle: -30 },
    { left: 23, top: 29, size: 17.3, angle: 15 },
    { left: 78, top: 28, size: 10.6, angle: 50 },
    { left: 17, top: 50, size: 8, angle: -60 },
    { left: 83, top: 48, size: 18.6, angle: -12 },
    { left: 24, top: 71, size: 13.3, angle: 40 },
    { left: 77, top: 70, size: 8, angle: 70 },
    { left: 36, top: 84, size: 10.6, angle: -35 },
    { left: 63, top: 86, size: 16, angle: 20 },
    { left: 50, top: 90, size: 6.7, angle: -75 },
    // The rest of the screen, outside the ring.
    { left: 4, top: 6, size: 12, angle: 30 },
    { left: 13, top: 4, size: 8, angle: -50 },
    { left: 9, top: 19, size: 16, angle: -15 },
    { left: 3, top: 32, size: 9.3, angle: 60 },
    { left: 11, top: 38, size: 10.6, angle: -40 },
    { left: 5, top: 47, size: 17.3, angle: 10 },
    { left: 10, top: 60, size: 9.3, angle: 75 },
    { left: 3, top: 66, size: 12, angle: -25 },
    { left: 13, top: 84, size: 8, angle: 35 },
    { left: 6, top: 78, size: 16, angle: -55 },
    { left: 4, top: 94, size: 9.3, angle: 20 },
    { left: 16, top: 95, size: 12, angle: -10 },
    { left: 24, top: 5, size: 10.6, angle: -20 },
    { left: 42, top: 4, size: 8, angle: 45 },
    { left: 58, top: 4, size: 10.6, angle: -65 },
    { left: 74, top: 5, size: 9.3, angle: 15 },
    { left: 88, top: 5, size: 13.3, angle: -35 },
    { left: 96, top: 14, size: 9.3, angle: 40 },
    { left: 90, top: 20, size: 10.6, angle: 10 },
    { left: 97, top: 33, size: 16, angle: -70 },
    { left: 89, top: 38, size: 8, angle: 25 },
    { left: 95, top: 53, size: 12, angle: -20 },
    { left: 90, top: 63, size: 14.6, angle: 55 },
    { left: 97, top: 73, size: 8, angle: -45 },
    { left: 88, top: 83, size: 10.6, angle: 15 },
    { left: 95, top: 92, size: 16, angle: -30 },
    { left: 84, top: 96, size: 8, angle: 60 },
    { left: 28, top: 96, size: 9.3, angle: 25 },
    { left: 43, top: 97, size: 12, angle: -15 },
    { left: 57, top: 96, size: 8, angle: 50 },
    { left: 70, top: 95, size: 10.6, angle: -40 },
]

/**
 * The start menu: the title ringed by eyes in the dark, with grain. "enter" starts the music (browsers only play sound after a click) and fades out.
 */
function Intro({ onDone }: { onDone: () => void }) {
    const [leaving, setLeaving] = useState(false)
    // Hovering "enter" calms its mirage.
    const [calm, setCalm] = useState(false)

    function enter() {
        music.play()
        setLeaving(true)
        setTimeout(onDone, FADE_MS)
    }

    return (
        <div id="intro" className={leaving ? 'leaving' : undefined}>
            <div className="intro-eyes">
                {EYES.map(({ left, top, size, angle }, i) => (
                    <img
                        key={i}
                        src="/img/eye.jpg"
                        alt=""
                        style={{
                            left: `${left}%`,
                            top: `${top}%`,
                            width: `${size}vmin`,
                            rotate: `${angle}deg`,
                        }}
                    />
                ))}
            </div>
            <MirageFilter calm={calm} />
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
                <button
                    id="enter"
                    type="button"
                    onClick={enter}
                    onPointerEnter={() => setCalm(true)}
                    onPointerLeave={() => setCalm(false)}
                    disabled={leaving}
                >
                    enter
                </button>
            </div>
        </div>
    )
}

export default Intro
