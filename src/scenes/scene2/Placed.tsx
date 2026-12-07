import type { ReactNode } from 'react'
import { type Slot, slotStyle } from './slots.ts'
import { useRandomStyle } from './randomStyle.ts'

/**
 * Puts an element at its slot inside one layer per event, so events combine instead of
 * overriding each other's `animation` (events.css):
 * .slot (position around the flower) > .bob (buds' wave) > .spin (rotate) > the element (shake).
 * All of them sit inside .petals (Scene2.tsx), which the petals event turns.
 */
type PlacedProps = {
    slot: Slot
    /** Marks a slot added by an event: a clones copy, a buds flower or the troll text. */
    extra?: 'clone' | 'bud' | 'troll'
    /** Spins while the rotate event is on (events.css, `.slot.rotate`). */
    rotate?: boolean
    children: ReactNode
}

function Placed({ slot, extra, rotate, children }: PlacedProps) {
    // Inherited by every layer below.
    const randomStyle = useRandomStyle()

    return (
        <div
            className={['slot', extra, rotate && 'rotate'].filter(Boolean).join(' ')}
            style={{ ...slotStyle(slot), ...randomStyle }}
        >
            <div className="bob">
                <div className="spin">{children}</div>
            </div>
        </div>
    )
}

export default Placed
