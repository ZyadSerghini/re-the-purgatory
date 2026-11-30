import type { CSSProperties } from 'react'

export type Slot = [x: number, y: number]

// 8 spots around the eye flower, in order around the ring, as directions from the screen
// center scaled by --orbit (scene2.css).
const slots: Slot[] = [
    [0, -1], // top
    [0.75, -0.75], // top-right
    [1, 0], // right
    [0.75, 0.75], // bottom-right
    [0, 1], // bottom
    [-0.75, 0.75], // bottom-left
    [-1, 0], // left
    [-0.75, -0.75], // top-left
]

/**
 * `count` random slots, never two neighbours on the ring: a wide element in the top or
 * bottom slot would overlap the diagonal slots next to it.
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

/** Pins an element at `slot`, by the edge or corner facing the flower so it never covers it. */
export function slotStyle([x, y]: Slot): CSSProperties {
    const anchor = (d: number) => (d < 0 ? '-100%' : d > 0 ? '0%' : '-50%')
    return {
        left: `calc(50% + ${x} * var(--orbit))`,
        top: `calc(50% + ${y} * var(--orbit))`,
        translate: `${anchor(x)} ${anchor(y)}`,
    }
}
