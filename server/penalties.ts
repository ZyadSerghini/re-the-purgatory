// Penalty pop-ups: on reaching `at` right answers in `scene` (not counting earlier scenes), a
// pop-up asks for its challenge's answer. Not answered right within `seconds`, it takes away
// `lose` points. Except the button: pressing it takes them, leaving it alone for `seconds` is
// safe. The level (right answers) never goes down.
export const PENALTIES = [
    { scene: 2, at: 5, lose: 3, seconds: 10, challenge: colorChallenge },
    { scene: 2, at: 10, lose: 5, seconds: 30, challenge: sentenceChallenge },
    { scene: 2, at: 20, lose: 10, seconds: 10, challenge: () => ({ kind: 'button' }) as const },
]

const COLORS = ['red', 'blue', 'yellow', 'green']

// Hard to type, to copy out word for word. Shown with the questions' anti-copy trap
// (antiCheat.ts). Case, punctuation and spaces don't count (normalize in api.ts).
const SENTENCES = [
    'Pneumonoultramicroscopic silicovolcanoconiosis worried the mischievous lieutenant.',
    "The bureaucrat's idiosyncratic rhythm mesmerized six sick sheikhs.",
    'Twelve quixotic zephyrs vexed a phlegmatic, jabbering connoisseur.',
    'Fuchsia chrysanthemums occasionally embarrass Massachusetts millionaires.',
    'A synonym for cinnamon is a cinnamon synonym, unequivocally.',
]

export type Challenge =
    | { kind: 'color'; word: string; color: string }
    | { kind: 'sentence'; sentence: string }
    | { kind: 'button' }

/** What the player must type (nothing for the button). */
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

/** One of SENTENCES, to type out. */
function sentenceChallenge(): Challenge {
    return { kind: 'sentence', sentence: pick(SENTENCES) }
}
