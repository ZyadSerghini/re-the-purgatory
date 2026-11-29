import { useEffect } from 'react'

const LINE_DELAY_MS = 2000
const HOLD_MS = 4000

type OutroProps = {
    /** Comes from the server (OUTRO_LINES in server/api.ts). */
    lines: string[]
    onDone: () => void
}

function Outro({ lines, onDone }: OutroProps) {
    useEffect(() => {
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
