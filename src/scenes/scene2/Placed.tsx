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
    /** Shakes and spins while the shake and rotate events are on (events.css, `.slot.live`). */
    live?: boolean
    children: ReactNode
}

function Placed({ slot, extra, live, children }: PlacedProps) {
    // Inherited by every layer below.
    const randomStyle = useRandomStyle()

    return (
        <div
            className={['slot', extra, live && 'live'].filter(Boolean).join(' ')}
            style={{ ...slotStyle(slot), ...randomStyle }}
        >
            <div className="bob">
                <div className="spin">{children}</div>
            </div>
        </div>
    )
}

export default Placed
