import { useEffect, useState, type ReactNode } from 'react'
import './outro.css'

const LINE_DELAY_MS = 2000
// The game's ending (Ending) leaves more time between its lines.
const ENDING_LINE_DELAY_MS = 3500
// Before the next scene: once the last line appears, a wait, then a fade to white (the next
// scene then fades in from white, see App.tsx).
const WAIT_MS = 3000
const TO_WHITE_MS = 3500

// The game's ending: FINALE_AFTER_MS after its last line under the eye starts appearing,
// everything fades to black (FINALE_TO_BLACK_MS) and then the final line fades in.
const FINALE_AFTER_MS = 5000
const FINALE_TO_BLACK_MS = 2000

type OutroProps = {
    /** Comes from the server (SCENES in server/api.ts). */
    lines: string[]
    /** Omitted: the lines stay on screen (end of the game). */
    onDone?: () => void
    /** Starts a song with the fade to white, which carries on into the next scene. */
    playSong?: () => void
    /** For styling one scene's outro (outro.css), e.g. "scene1". */
    className?: string
    /** Between two lines starting to appear (LINE_DELAY_MS if omitted). */
    lineDelayMs?: number
    /** Shown with the lines, before them (e.g. the ending's eye, App.tsx). */
    children?: ReactNode
}

/** When the fade to white starts: WAIT_MS after the last line starts appearing. */
const toWhiteAt = (lines: string[], lineDelayMs: number) =>
    (lines.length - 1) * lineDelayMs + WAIT_MS

function Outro({
    lines,
    onDone,
    playSong,
    className,
    lineDelayMs = LINE_DELAY_MS,
    children,
}: OutroProps) {
    useEffect(() => {
        if (!playSong) return
        const timeout = setTimeout(playSong, toWhiteAt(lines, lineDelayMs))
        return () => clearTimeout(timeout)
    }, [playSong, lines, lineDelayMs])

    useEffect(() => {
        if (!onDone) return
        const timeout = setTimeout(onDone, toWhiteAt(lines, lineDelayMs) + TO_WHITE_MS)
        return () => clearTimeout(timeout)
    }, [lines, onDone, lineDelayMs])

    return (
        <div className={className ? `scene ${className}` : 'scene'} id="outro">
            {children}
            {lines.map((line, i) => (
                <p
                    key={i}
                    className="outro-line"
                    style={{ animationDelay: `${i * lineDelayMs}ms` }}
                >
                    {line}
                </p>
            ))}
            {onDone && (
                <div
                    className="to-white"
                    style={{
                        animationDelay: `${toWhiteAt(lines, lineDelayMs)}ms`,
                        animationDuration: `${TO_WHITE_MS}ms`,
                    }}
                />
            )}
        </div>
    )
}

/** Scene 2's eye flower, where it sits in the scene (outro.css): the game's ending keeps it. */
export function EndingEye() {
    return <img className="ending-eye" src="/img/scene2/flowereye.png" alt="" />
}

/**
 * The game's ending: all but the last line under the eye, then everything fades to black and
 * the last line shows alone (FINALE_AFTER_MS).
 */
export function Ending({ lines }: { lines: string[] }) {
    const [finale, setFinale] = useState(false)
    const underEye = lines.slice(0, -1)

    useEffect(() => {
        const timeout = setTimeout(
            () => setFinale(true),
            (underEye.length - 1) * ENDING_LINE_DELAY_MS + FINALE_AFTER_MS
        )
        return () => clearTimeout(timeout)
    }, [underEye.length])

    return (
        <Outro lines={underEye} className="ending" lineDelayMs={ENDING_LINE_DELAY_MS}>
            <EndingEye />
            {finale && (
                <div
                    className="ending-finale"
                    style={{ animationDuration: `${FINALE_TO_BLACK_MS}ms` }}
                >
                    <p className="outro-line" style={{ animationDelay: `${FINALE_TO_BLACK_MS}ms` }}>
                        {lines.at(-1)}
                    </p>
                </div>
            )}
        </Outro>
    )
}

export default Outro
