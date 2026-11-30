import { useState, type CSSProperties } from 'react'

/**
 * A random `--phase` (0 to 1), fixed for the element's lifetime. The CSS turns it into a
 * negative animation-delay, so elements sharing an animation don't move in unison.
 */
export function useRandomPhase(): CSSProperties {
    const [phase] = useState(Math.random)
    return { '--phase': phase } as CSSProperties
}
