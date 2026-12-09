// Penalty pop-ups: on reaching `at` right answers in `scene` (not counting earlier scenes), a
// pop-up asks for its challenge's answer. Not answered right within `seconds`, it takes away
// `lose` points. Except the button: pressing it takes them, leaving it alone for `seconds` is
// safe. The level (right answers) never goes down. `at: 'last'` instead opens the first time a right
// answer leaves the score one point short of the scene's target. Each opens once a game, even
// failed.
export const PENALTIES: {
    scene: number
    at: number | 'last'
    lose: number
    seconds: number
    challenge: () => Challenge
}[] = [
    { scene: 2, at: 5, lose: 3, seconds: 10, challenge: colorChallenge },
    { scene: 2, at: 10, lose: 5, seconds: 15, challenge: sentenceChallenge },
    { scene: 2, at: 20, lose: 10, seconds: 10, challenge: () => ({ kind: 'button' }) },
    { scene: 2, at: 'last', lose: 15, seconds: 13, challenge: () => ({ kind: 'spam' }) },
]

// The spam challenge (the F key, in the browser) can't be won sooner than this after it opens:
// faster than anyone can fill its bar.
export const SPAM_MIN_MS = 2000

const COLORS = ['red', 'blue', 'yellow', 'green']

// Hard to type, to copy out word for word. Shown with the questions' anti-copy trap
// (antiCheat.ts). Case, punctuation and spaces don't count (normalize in api.ts).
const SENTENCE = "The bureaucrat's idiosyncratic rhythm mesmerized six sick sheikhs."

export type Challenge =
    | { kind: 'color'; word: string; color: string }
    | { kind: 'sentence'; sentence: string }
    | { kind: 'button' }
    | { kind: 'spam' }

/** What the player must type (nothing for the button and the spam challenge). */
export const challengeAnswer = (challenge: Challenge) =>
    challenge.kind === 'color'
        ? challenge.color
        : challenge.kind === 'sentence'
          ? challenge.sentence
          : undefined

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]

/** A colour word, written in any of the other colours (never its own). */
function colorChallenge(): Challenge {
    const word = pick(COLORS)
    return { kind: 'color', word, color: pick(COLORS.filter((color) => color !== word)) }
}

/** SENTENCE, to type out. */
function sentenceChallenge(): Challenge {
    return { kind: 'sentence', sentence: SENTENCE }
}
