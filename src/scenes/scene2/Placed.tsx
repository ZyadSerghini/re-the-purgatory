import type { ReactNode } from 'react'
import { type Slot, slotStyle } from './slots.ts'
import { useRandomStyle } from './randomStyle.ts'

/**
 * Puts an element at its slot inside one layer per event, so events combine instead of
 * overriding each other's `animation` (events.css):
 * .slot (position around the flower, orbit) > .spin (rotate) > the element (shake).
 */
function Placed({ slot, children }: { slot: Slot; children: ReactNode }) {
    // Inherited by every layer below.
    const randomStyle = useRandomStyle()

    return (
        <div className="slot" style={{ ...slotStyle(slot), ...randomStyle }}>
            <div className="spin">{children}</div>
        </div>
    )
}

export default Placed
