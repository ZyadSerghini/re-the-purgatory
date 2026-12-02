import decoyQuestions from './decoyQuestions.ts'

// Anti-chatbot trap: fake questions (decoyQuestions.ts) are hidden inside the real one, all
// their characters shuffled together (font-size 0: no space on screen, but copied with the
// question). A pasted question reads as several questions tangled letter by letter, with
// nothing to tell which characters were visible. Added on the server, so the clean question
// never reaches the browser.

// How many fake questions are mixed into each real one.
const DECOY_COUNT = 20

// Non-breaking spaces: invisible ordinary spaces would let the question wrap mid-word.
const hide = (text: string) => `<span style="font-size:0">${text.replaceAll(' ', '\u00a0')}</span>`

/**
 * The question's HTML with DECOY_COUNT random fake questions hidden in it, all merged in random
 * order (like riffling several decks of cards together). Tags in the question are kept intact.
 */
export function poisonQuestion(html: string) {
    // The real question as tags (kept whole) and single characters; the decoys as plain text.
    const real = html
        .split(/(<[^>]*>)/)
        .flatMap((part) => (part.startsWith('<') ? [part] : [...part]))
    const decoys = [...decoyQuestions]
        .sort(() => Math.random() - 0.5)
        .slice(0, DECOY_COUNT)
        .map((decoy) => [...decoy.replace(/<[^>]*>/g, '')])

    let out = ''
    let hidden = ''
    const remaining = () => real.length + decoys.reduce((sum, decoy) => sum + decoy.length, 0)
    while (remaining() > 0) {
        // Pick the next character's source with a chance matching how much of it is left.
        let pick = Math.random() * remaining()
        if (pick < real.length) {
            if (hidden) out += hide(hidden)
            hidden = ''
            out += real.shift()
            continue
        }
        pick -= real.length
        const decoy = decoys.find((chars) => (pick -= chars.length) < 0)!
        hidden += decoy.shift()
    }
    return hidden ? out + hide(hidden) : out
}
