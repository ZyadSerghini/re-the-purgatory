import { useEffect } from 'react'
import './outro.css'

const LINE_DELAY_MS = 2000
const HOLD_MS = 4000

type OutroProps = {
    /** Comes from the server (SCENES in server/api.ts). */
    lines: string[]
    /** Omitted: the lines stay on screen (end of the game). */
    onDone?: () => void
}

function Outro({ lines, onDone }: OutroProps) {
    useEffect(() => {
        if (!onDone) return
        const timeout = setTimeout(onDone, lines.length * LINE_DELAY_MS + HOLD_MS)
        return () => clearTimeout(timeout)
    }, [lines, onDone])

    return (
        <div className="scene" id="outro">
            {lines.map((line, i) => (
                <p
                    key={i}
                    className="outro-line"
                    style={{ animationDelay: `${i * LINE_DELAY_MS}ms` }}
                >
                    {line}
                </p>
            ))}
        </div>
    )
}

export default Outro
