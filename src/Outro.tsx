import { useEffect } from 'react'
import './outro.css'

const LINE_DELAY_MS = 2000
// Before the next scene: once the last line appears, a wait, then a fade to white (the next
// scene then fades in from white, see App.tsx).
const WAIT_MS = 3000
const TO_WHITE_MS = 3500
// The song is mixed loud: turned down so scene 2's sounds (Foxy, the switch glitch) are heard
// over it.
const SONG_VOLUME = 0.35

type OutroProps = {
    /** Comes from the server (SCENES in server/api.ts). */
    lines: string[]
    /** Omitted: the lines stay on screen (end of the game). */
    onDone?: () => void
    /** A song that starts with the fade to white and loops on into the next scene. */
    song?: string
    /** For styling one scene's outro (outro.css), e.g. "scene1". */
    className?: string
}

/** When the fade to white starts: WAIT_MS after the last line starts appearing. */
const toWhiteAt = (lines: string[]) => (lines.length - 1) * LINE_DELAY_MS + WAIT_MS

function Outro({ lines, onDone, song, className }: OutroProps) {
    useEffect(() => {
        if (!song) return
        const timeout = setTimeout(() => {
            const audio = new Audio(song)
            audio.loop = true
            audio.volume = SONG_VOLUME
            audio.play().catch(() => {})
        }, toWhiteAt(lines))
        return () => clearTimeout(timeout)
    }, [song, lines])

    useEffect(() => {
        if (!onDone) return
        const timeout = setTimeout(onDone, toWhiteAt(lines) + TO_WHITE_MS)
        return () => clearTimeout(timeout)
    }, [lines, onDone])

    return (
        <div className={className ? `scene ${className}` : 'scene'} id="outro">
            {lines.map((line, i) => (
                <p
                    key={i}
                    className="outro-line"
                    style={{ animationDelay: `${i * LINE_DELAY_MS}ms` }}
                >
                    {line}
                </p>
            ))}
            {onDone && (
                <div
                    className="to-white"
                    style={{
                        animationDelay: `${toWhiteAt(lines)}ms`,
                        animationDuration: `${TO_WHITE_MS}ms`,
                    }}
                />
            )}
        </div>
    )
}

export default Outro
