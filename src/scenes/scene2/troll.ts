import config from './troll.json'

export { config }

// The troll event: the question, input and Submit disappear, a text counting down to the next
// question swap takes the lowermost spot, the flower becomes config.face, and a random hand
// appears on each side of it. Edit troll.json for the face, the lines and the hands.

/** Image shown instead of the eye flower while the troll event is on. */
export const TROLL_FACE = config.face

// Where the countdown goes in each line of troll.json.
export const SECONDS = '{seconds}'
// The lowermost spot around the flower (angles in slots.ts: 90 = below).
export const TEXT_SLOT = 90

export const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]

export type Hand = { src: string; mirrored: boolean }

/**
 * A random hand for each side, chosen independently. troll.json lists either left/right pairs
 * or single-hand images; a single hand is used as-is on the right and mirrored on the left.
 */
export function pickHands(): { left: Hand; right: Hand } {
    const lefts = config.hands.map((hand) =>
        typeof hand === 'string'
            ? { src: hand, mirrored: true }
            : { src: hand.left, mirrored: false }
    )
    const rights = config.hands.map((hand) =>
        typeof hand === 'string'
            ? { src: hand, mirrored: false }
            : { src: hand.right, mirrored: false }
    )
    return { left: pick(lefts), right: pick(rights) }
}
