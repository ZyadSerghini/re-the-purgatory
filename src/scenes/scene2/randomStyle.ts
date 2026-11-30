import { useState, type CSSProperties } from 'react'

/**
 * Random CSS variables for animations, fixed for the element's lifetime:
 * - `--phase` (0 to 1): turned into a negative animation-delay, so elements sharing an
 *   animation don't move in unison.
 * - `--direction` (1 or -1): which way a rotation turns.
 */
export function useRandomStyle(): CSSProperties {
    const [style] = useState(() => ({
        '--phase': Math.random(),
        '--direction': Math.random() < 0.5 ? 1 : -1,
    }))
    return style as CSSProperties
}
