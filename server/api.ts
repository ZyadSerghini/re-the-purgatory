import express, { type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import questions from './questions.ts'
import { poisonQuestion } from './antiCheat.ts'
import { PENALTIES, PENALTY_DURATION_MS, colorChallenge } from './penalties.ts'
import type { GameState } from '../shared/types.ts'

// Folders of public/img the browser can list (scene 2's pop-ups, switch backgrounds,
// jumpscares and question transitions).
const IMAGE_FOLDERS = ['popups', 'backgrounds', 'jumpscares', 'transitions']

// Time before a question is swapped: 4s on the dev server to test swaps quickly.
const QUESTION_DURATION_MS = 10_000
const DEV_QUESTION_DURATION_MS = 4_000

// Scene N is SCENES[N - 1]. Points add up across scenes: `pointsToWin` is the total
// needed by the end of that scene. Outro lines are sent only once the scene is won,
// so they can't be read ahead of time. The last scene's outro ends the game.
const SCENES = [
    {
        pointsToWin: 5,
        outro: [
            'What?',
            'Did you really think it was over?',
            "You really don't know when to quit, do you?",
        ],
    },
    {
        pointsToWin: 20,
        outro: [
            'Scene 2 placeholder one.',
            'Scene 2 placeholder two.',
            'Scene 2 placeholder three.',
        ],
    },
]

/**
 * `scene` goes past SCENES.length once the last scene is won. The score is `solved.length` minus
 * `lost`; the level (what events escalate with) is `sceneAnswers`.
 */
type Session = {
    scene: number
    solved: number[]
    current: number
    /** The question shown before `current` (-1 if none yet). */
    previous: number
    /** Wrong answers given so far. Right answers are `solved.length`. */
    wrong: number
    askedAt: number
    /** Points taken away by penalty pop-ups. */
    lost: number
    /** The open penalty pop-up (penalties.ts). `endsAt` is 0 until the browser starts it. */
    penalty?: { word: string; color: string; lose: number; endsAt: number }
}

// In memory: all progress resets when the server process restarts. Kept on globalThis so it
// survives the dev server re-running this file whenever server code (e.g. questions.ts) changes.
const store = globalThis as typeof globalThis & { purgatorySessions?: Map<string, Session> }
const sessions = (store.purgatorySessions ??= new Map<string, Session>())

// Answers match ignoring case, punctuation, all whitespace and the words "in", "the" and "and".
// Punctuation becomes a space first, so "didn't" and "anchor-point" still split into words.
function normalize(text: string) {
    return text
        .toLowerCase()
        .replace(/\p{P}/gu, ' ')
        .replace(/\b(in|the|and)\b/g, '')
        .replace(/\s+/g, '')
}

const isOver = (session: Session) => session.scene > SCENES.length

const scoreOf = (session: Session) => session.solved.length - session.lost

/** Right answers given in the current scene (earlier scenes end on their exact target). */
const sceneAnswers = (session: Session) =>
    session.solved.length - (session.scene > 1 ? SCENES[session.scene - 2].pointsToWin : 0)

/** The first word of a question's text, without tags. */
const firstWord = (html: string) =>
    html
        .replace(/<[^>]*>/g, '')
        .trim()
        .split(/\s+/)[0]

/**
 * Whether the previous-first-word question (questions.ts) can be asked: there is a previous question whose first
 * word has something to match (a word made only of "in", "the" or "and" would match an empty
 * answer).
 */
const canRecall = (session: Session) =>
    session.previous >= 0 && normalize(firstWord(questions[session.previous].question)) !== ''

/** Swaps to a random unsolved question of the current scene, a different one whenever possible. */
function nextQuestion(session: Session) {
    const unsolved = questions
        .map((q, id) => ({ ...q, id }))
        .filter(
            (q) =>
                (q.scene ?? session.scene) === session.scene &&
                !session.solved.includes(q.id) &&
                (q.derived !== 'previousFirstWord' || canRecall(session))
        )
        .map((q) => q.id)
    if (unsolved.length === 0) {
        throw new Error(
            `Not enough questions left for scene ${session.scene} in server/questions.ts`
        )
    }
    const others = unsolved.filter((id) => id !== session.current)
    const pool = others.length > 0 ? others : unsolved
    session.previous = session.current
    session.current = pool[Math.floor(Math.random() * pool.length)]
    session.askedAt = Date.now()
}

/** The answer the player must type for the current question. */
function answerOf(session: Session) {
    const question = questions[session.current]
    switch (question.derived) {
        case 'previousFirstWord':
            return firstWord(questions[session.previous].question)
        case 'wrongAnswers':
            return String(session.wrong)
        case 'rightAnswers':
            return String(session.solved.length)
        default:
            return question.answer
    }
}

/** Scores the current question. Returns the scene's outro lines when this point wins it. */
function award(session: Session): string[] | undefined {
    session.solved.push(session.current)
    const { pointsToWin, outro } = SCENES[session.scene - 1]
    if (scoreOf(session) < pointsToWin) {
        nextQuestion(session)
        const penalty = PENALTIES.find(
            ({ scene, at }) => scene === session.scene && sceneAnswers(session) === at
        )
        if (penalty) session.penalty = { ...colorChallenge(), lose: penalty.lose, endsAt: 0 }
        return undefined
    }
    session.scene += 1
    if (!isOver(session)) nextQuestion(session)
    return outro
}

/** The caller's session (created on first visit), with an expired question already swapped. */
function getSession(req: Request, res: Response, durationMs: number): Session {
    const sid = req.headers.cookie?.match(/(?:^|;\s*)sid=([^;]+)/)?.[1]
    let session = sid ? sessions.get(sid) : undefined
    if (!session) {
        const newSid = randomUUID()
        session = {
            scene: 1,
            solved: [],
            current: -1,
            previous: -1,
            wrong: 0,
            askedAt: 0,
            lost: 0,
        }
        nextQuestion(session)
        sessions.set(newSid, session)
        res.cookie('sid', newSid, { httpOnly: true, sameSite: 'strict' })
    }
    // Sessions kept by the dev server from before penalty pop-ups existed.
    session.lost ??= 0
    // After questions.ts changed, drop progress on questions that no longer exist.
    session.solved = session.solved.filter((id) => id < questions.length)
    // A penalty pop-up that ran out takes its points; the question then gets its full time.
    const { penalty } = session
    if (penalty?.endsAt && Date.now() >= penalty.endsAt) {
        session.lost = Math.min(session.lost + penalty.lose, session.solved.length)
        session.penalty = undefined
        session.askedAt = Date.now()
    }
    // The question's timer is paused while a penalty pop-up is open.
    const expired = !session.penalty && Date.now() - session.askedAt >= durationMs
    if (!isOver(session) && (expired || !questions[session.current])) {
        nextQuestion(session)
    }
    return session
}

function view(session: Session, durationMs: number, outro?: string[]): GameState {
    if (isOver(session)) return { scene: 'end', outro: SCENES[SCENES.length - 1].outro }
    const { question, image } = questions[session.current]
    const { penalty } = session
    return {
        scene: session.scene,
        score: scoreOf(session),
        level: sceneAnswers(session),
        pointsToWin: SCENES[session.scene - 1].pointsToWin,
        expiresIn: penalty ? durationMs : session.askedAt + durationMs - Date.now(),
        question: { id: session.current, question: poisonQuestion(question), image },
        penalty: penalty && {
            word: penalty.word,
            color: penalty.color,
            lose: penalty.lose,
            expiresIn: penalty.endsAt ? penalty.endsAt - Date.now() : undefined,
        },
        outro,
    }
}

type ApiOptions = {
    debug: boolean
    publicDir: string
    /** Scene 2's events.json, rewritten by the dev event rules panel. Dev server only. */
    eventRulesFile?: string
}

/**
 * Mounted at /api by the Vite dev server (debug on) and by the production server (debug off).
 * Debug adds the /debug and /dev/event-rules routes and the short question timer.
 */
export function createApi({ debug, publicDir, eventRulesFile }: ApiOptions) {
    const api = express()
    const durationMs = debug ? DEV_QUESTION_DURATION_MS : QUESTION_DURATION_MS
    // Dev server only: "k" is always right, for questions and penalty pop-ups alike.
    const isCheat = (answer: string) => debug && normalize(answer) === 'k'

    // Image file names in public/img/<folder>, read on each call so new images show up live.
    api.get('/images/:folder', async (req, res) => {
        if (!IMAGE_FOLDERS.includes(req.params.folder)) {
            res.status(404).json({ error: 'Unknown image folder' })
            return
        }
        const files = await readdir(join(publicDir, 'img', req.params.folder)).catch(() => [])
        res.json(files.filter((file) => /\.(png|jpe?g|gif|webp|avif)$/i.test(file)))
    })

    api.get('/state', (req, res) => {
        res.json(view(getSession(req, res, durationMs), durationMs))
    })

    // Swaps the question right away, as the timer would (scene 2's switch event).
    api.post('/skip', (req, res) => {
        const session = getSession(req, res, durationMs)
        if (!isOver(session) && !session.penalty) nextQuestion(session)
        res.json(view(session, durationMs))
    })

    // Starts the penalty pop-up's countdown, once the browser shows it.
    api.post('/penalty/start', (req, res) => {
        const session = getSession(req, res, durationMs)
        if (session.penalty && !session.penalty.endsAt) {
            session.penalty.endsAt = Date.now() + PENALTY_DURATION_MS
        }
        res.json(view(session, durationMs))
    })

    // The right colour closes the penalty pop-up; wrong ones can be retried until it runs out.
    api.post('/penalty/answer', express.json(), (req, res) => {
        const session = getSession(req, res, durationMs)
        const { answer } = req.body ?? {}
        if (typeof answer !== 'string') {
            res.status(400).json({ error: 'Expected { answer: string }' })
            return
        }
        if (session.penalty && (isCheat(answer) || normalize(answer) === session.penalty.color)) {
            session.penalty = undefined
            session.askedAt = Date.now()
        }
        res.json(view(session, durationMs))
    })

    api.post('/answer', express.json(), (req, res) => {
        const session = getSession(req, res, durationMs)
        const { answer } = req.body ?? {}
        if (typeof answer !== 'string') {
            res.status(400).json({ error: 'Expected { answer: string }' })
            return
        }
        let outro: string[] | undefined
        // No answering the question behind an open penalty pop-up.
        if (!isOver(session) && !session.penalty) {
            if (isCheat(answer) || normalize(answer) === normalize(answerOf(session))) {
                outro = award(session)
            } else {
                session.wrong += 1
            }
        }
        res.json(view(session, durationMs, outro))
    })

    if (debug) {
        // Restarts the session at `scene` (default 1) with `score` total points, by default
        // the previous scene's target. Reaching the scene's target returns its outro,
        // exactly like a winning answer. `outro: N` stands for scene N with its target: its
        // outro plays.
        api.post('/debug', express.json(), (req, res) => {
            const session = getSession(req, res, durationMs)
            const outroOf = Number(req.body?.outro) || 0
            const scene = Math.min(
                Math.max(outroOf || Number(req.body?.scene) || 1, 1),
                SCENES.length
            )
            const previousTarget = scene > 1 ? SCENES[scene - 2].pointsToWin : 0
            const score = outroOf
                ? SCENES[scene - 1].pointsToWin
                : Math.max(Number(req.body?.score) || 0, previousTarget)
            Object.assign(session, { scene, solved: [], lost: 0, penalty: undefined })
            nextQuestion(session)
            let outro: string[] | undefined
            while (session.solved.length < score && session.scene === scene) {
                // Only a penalty pop-up from the last point stays open (?score=10 shows one).
                session.penalty = undefined
                outro = award(session)
            }
            res.json(view(session, durationMs, outro))
        })
    }

    if (debug && eventRulesFile) {
        // The whole of events.json, for the mod menu (which doesn't import it, see overlap.ts).
        api.get('/dev/event-rules', async (_req, res) => {
            res.json(JSON.parse(await readFile(eventRulesFile, 'utf8')))
        })

        // Saves which scene 2 events are switched on and which can't overlap
        // ({ active: [event, ...], incompatible: [[a, b], ...] }). The event list itself stays as
        // written in the file.
        api.put('/dev/event-rules', express.json(), async (req, res) => {
            const rules = JSON.parse(await readFile(eventRulesFile, 'utf8'))
            const { active, incompatible } = req.body ?? {}
            const isEvent = (name: unknown) =>
                typeof name === 'string' && Object.hasOwn(rules.events, name)
            const valid =
                Array.isArray(active) &&
                active.every(isEvent) &&
                Array.isArray(incompatible) &&
                incompatible.every(
                    (pair: unknown) =>
                        Array.isArray(pair) && pair.length === 2 && pair.every(isEvent)
                )
            if (!valid) {
                res.status(400).json({
                    error: 'Expected { active: [event, ...], incompatible: [[event, event], ...] }',
                })
                return
            }
            // Formatted like the rest of the repo; prettier is a dev dependency, like this route.
            const { format } = await import('prettier')
            const json = await format(JSON.stringify({ ...rules, active, incompatible }), {
                parser: 'json',
                tabWidth: 4,
                printWidth: 100,
            })
            await writeFile(eventRulesFile, json)
            res.json({ ok: true })
        })
    }

    return api
}
