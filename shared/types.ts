/** A question as authored in server/questions.ts. */
export type QuestionEntry = {
    question: string
    answer: string
    /** File name in public/img/. Defaults to the placeholder. */
    image?: string
    /** Restricts the question to one scene. Omitted: shared by every scene. */
    scene?: number
    /** The answer is worked out per player by the server (server/api.ts), so `answer` is unused. */
    derived?: 'previousFirstWord' | 'wrongAnswers' | 'rightAnswers'
}

/** What the browser receives: never the answer. */
export type PublicQuestion = Pick<QuestionEntry, 'question' | 'image'> & { id: number }

/**
 * A penalty pop-up (server/penalties.ts): type the colour `word` is written in, or lose `lose`
 * points. `expiresIn` (ms) is missing until the browser starts it with /api/penalty/start.
 */
/** `sentence` is HTML, with the questions' anti-copy trap (server/antiCheat.ts). */
export type PenaltyPopup = (
    | { kind: 'color'; word: string; color: string }
    | { kind: 'sentence'; sentence: string }
    | { kind: 'button' }
) & { lose: number; expiresIn: number }

export type QuizState = {
    scene: number
    /** Points: right answers minus the ones lost to penalty pop-ups. */
    score: number
    /**
     * Right answers in this scene (earlier scenes not counted). Never goes down, so events
     * escalate with it rather than the score.
     */
    level: number
    /** While it's open, the question can't be answered and its timer is paused. */
    penalty?: PenaltyPopup
    pointsToWin: number
    /** Milliseconds until the server swaps the question. */
    expiresIn: number
    /** Scene 2's switch event, when the server rolled it for this question: in how many ms, how many swaps. */
    switch?: { in: number; times: number }
    question: PublicQuestion
    /** Scene 2's troll event holds this question: it can't be answered. */
    troll: boolean
}

/**
 * The player's progress as decided by the server. The client only renders it.
 * `outro` holds the lines of the scene just won: set on the answer that won it,
 * and always set once the game is over.
 */
export type GameState = (QuizState | { scene: 'end' }) & { outro?: string[] }
