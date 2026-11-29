import express, { type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import questions from './questions.ts'
import type { GameState } from '../shared/types.ts'

const POINTS_TO_WIN = 5
const QUESTION_DURATION_MS = 30_000
// Sent only once the player has won, so they can't be read ahead of time.
const OUTRO_LINES = ['Placeholder line one.', 'Placeholder line two.', 'Placeholder line three.']

type Session = { solved: number[]; current: number; askedAt: number }

// In memory: all progress resets when the server restarts.
const sessions = new Map<string, Session>()

function normalize(text: string) {
    return text
        .toLowerCase()
        .replace(/\b(in|the|and)\b/g, '')
        .replace(/\s+/g, '')
}

const hasWon = (session: Session) => session.solved.length >= POINTS_TO_WIN

/** Swaps to a random unsolved question, a different one whenever possible. */
function nextQuestion(session: Session) {
    const unsolved = questions.map((_, id) => id).filter((id) => !session.solved.includes(id))
    const others = unsolved.filter((id) => id !== session.current)
    const pool = others.length > 0 ? others : unsolved
    session.current = pool[Math.floor(Math.random() * pool.length)]
    session.askedAt = Date.now()
}

/** The caller's session (created on first visit), with an expired question already swapped. */
function getSession(req: Request, res: Response): Session {
    const sid = req.headers.cookie?.match(/(?:^|;\s*)sid=([^;]+)/)?.[1]
    let session = sid ? sessions.get(sid) : undefined
    if (!session) {
        const newSid = randomUUID()
        session = { solved: [], current: -1, askedAt: 0 }
        nextQuestion(session)
        sessions.set(newSid, session)
        res.cookie('sid', newSid, { httpOnly: true, sameSite: 'strict' })
    }
    if (!hasWon(session) && Date.now() - session.askedAt >= QUESTION_DURATION_MS) {
        nextQuestion(session)
    }
    return session
}

function view(session: Session): GameState {
    if (hasWon(session)) return { scene: 2, outro: OUTRO_LINES }
    const { question, image } = questions[session.current]
    return {
        scene: 1,
        score: session.solved.length,
        pointsToWin: POINTS_TO_WIN,
        expiresIn: session.askedAt + QUESTION_DURATION_MS - Date.now(),
        question: { id: session.current, question, image },
    }
}

/** Mounted at /api by the Vite dev server (debug on) and by the production server (debug off). */
export function createApi({ debug }: { debug: boolean }) {
    const api = express()

    api.get('/state', (req, res) => {
        res.json(view(getSession(req, res)))
    })

    api.post('/answer', express.json(), (req, res) => {
        const session = getSession(req, res)
        const { answer } = req.body ?? {}
        if (typeof answer !== 'string') {
            res.status(400).json({ error: 'Expected { answer: string }' })
            return
        }
        const expected = questions[session.current].answer
        if (!hasWon(session) && normalize(answer) === normalize(expected)) {
            session.solved.push(session.current)
            if (!hasWon(session)) nextQuestion(session)
        }
        res.json(view(session))
    })

    if (debug) {
        // Sets the session to `score` points, or straight to scene 2 with `{ won: true }`.
        api.post('/debug', express.json(), (req, res) => {
            const session = getSession(req, res)
            const score = req.body?.won ? POINTS_TO_WIN : Number(req.body?.score) || 0
            session.solved = questions.map((_, id) => id).slice(0, score)
            if (!hasWon(session)) nextQuestion(session)
            res.json(view(session))
        })
    }

    return api
}
