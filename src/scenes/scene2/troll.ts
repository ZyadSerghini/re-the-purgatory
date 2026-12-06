import config from './troll.json'

export { config }

// The troll event: the question, input and Submit disappear, a text counting down to the next
// question swap takes the lowermost spot, the flower becomes config.face, and a random hand
// appears on each side of it. Edit troll.json for the face, the lines and the hands.

/** Image shown instead of the eye flower while the troll event is on. */
export const TROLL_FACE = config.face

/**
 * From `from` correct answers on (the stage): the face replaces the eye flower, the hands can differ
 * from each other, and the hands and face vibrate (troll.json).
 */
export const TROLL_STAGE = config.stage

/** From `from` correct answers on, the face also turns. */
export const TROLL_SPIN = config.spin

// Where the countdown goes in each line of troll.json.
export const SECONDS = '{seconds}'
// The lowermost spot around the flower (angles in slots.ts: 90 = below).
export const TEXT_SLOT = 90

export const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]

export type Hand = { src: string; mirrored: boolean }
export type HandSpec = string | { left: string; right: string }

/**
 * The hands for one question. Before the stage, both sides come from the same troll.json option
 * (a middle finger on both sides). From the stage on, each side is picked on its own from the stage
 * list. A single-hand image is used as-is on the right and mirrored on the left.
 */
export function pickHands(stage: boolean): { left: Hand; right: Hand } {
    const hands: HandSpec[] = stage ? TROLL_STAGE.hands : config.hands
    const hand = (spec: HandSpec, side: 'left' | 'right'): Hand =>
        typeof spec === 'string'
            ? { src: spec, mirrored: side === 'left' }
            : { src: spec[side], mirrored: false }
    if (stage) return { left: hand(pick(hands), 'left'), right: hand(pick(hands), 'right') }
    const spec = pick(hands)
    return { left: hand(spec, 'left'), right: hand(spec, 'right') }
}
