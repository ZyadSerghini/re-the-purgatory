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

export type QuizState = {
    scene: number
    score: number
    pointsToWin: number
    /** Milliseconds until the server swaps the question. */
    expiresIn: number
    question: PublicQuestion
}

/**
 * The player's progress as decided by the server. The client only renders it.
 * `outro` holds the lines of the scene just won: set on the answer that won it,
 * and always set once the game is over.
 */
export type GameState = (QuizState | { scene: 'end' }) & { outro?: string[] }
