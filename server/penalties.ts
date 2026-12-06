// Penalty pop-ups: on reaching `at` right answers in `scene` (not counting earlier scenes), a
// pop-up asks for the colour its word is written in. Not answered right within DURATION_MS, it
// takes away `lose` points. The level (right answers) never goes down.
export const PENALTIES = [{ scene: 2, at: 5, lose: 3 }]

export const PENALTY_DURATION_MS = 10_000

const COLORS = ['red', 'blue', 'yellow', 'green']

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]

/** A colour word, written in any of the other colours (never its own). */
export function colorChallenge() {
    const word = pick(COLORS)
    return { word, color: pick(COLORS.filter((color) => color !== word)) }
}
