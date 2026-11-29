/** A question as authored in server/questions.ts. */
export type QuestionEntry = {
    question: string
    answer: string
    /** File name in public/img/. Defaults to the placeholder. */
    image?: string
}

/** What the browser receives: everything but the answer. */
export type PublicQuestion = Omit<QuestionEntry, 'answer'> & { id: number }

/** The player's progress as decided by the server. The client only renders it. */
export type GameState =
    | {
          scene: 1
          score: number
          pointsToWin: number
          /** Milliseconds until the server swaps the question. */
          expiresIn: number
          question: PublicQuestion
      }
    | { scene: 2; outro: string[] }
