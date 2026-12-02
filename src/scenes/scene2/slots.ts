import type { CSSProperties } from 'react'

/** An angle in degrees around the flower: 0 = right, 90 = below (screen y points down). */
export type Slot = number

// 8 spots around the eye flower, in order around the ring.
const slots: Slot[] = [-90, -45, 0, 45, 90, 135, 180, 225]

/**
 * `count` random slots, never two neighbours on the ring: a wide element above or below
 * the flower would overlap the diagonal slots next to it.
 */
export function pickSlots(count: number): Slot[] {
    const isNeighbour = (a: number, b: number) =>
        [1, slots.length - 1].includes((a - b + slots.length) % slots.length)
    for (;;) {
        const picked = slots
            .map((_, i) => i)
            .sort(() => Math.random() - 0.5)
            .slice(0, count)
        if (!picked.some((a) => picked.some((b) => isNeighbour(a, b)))) {
            return picked.map((i) => slots[i])
        }
    }
}

/** The slots not in `used`, in random order. */
export function freeSlots(used: Slot[]): Slot[] {
    return slots.filter((slot) => !used.includes(slot)).sort(() => Math.random() - 0.5)
}

/** The slot's angle, read by .slot in scene2.css to place the element around the flower. */
export function slotStyle(slot: Slot): CSSProperties {
    return { '--slot-angle': `${slot}deg` } as CSSProperties
}
