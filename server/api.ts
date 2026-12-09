import express, { type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import questions from './questions.ts'
import { poisonQuestion } from './antiCheat.ts'
import { PENALTIES, SPAM_MIN_MS, challengeAnswer, type Challenge } from './penalties.ts'
import type { GameState } from '../shared/types.ts'
import eventRules from '../src/scenes/scene2/events.json' with { type: 'json' }
import { MID_QUESTION, autoChance, switchCount } from '../src/scenes/scene2/eventRules.ts'

// Folders of public/img the browser can list (scene 2's pop-ups, switch backgrounds,
// jumpscares and question transitions).
const IMAGE_FOLDERS = ['popups', 'backgrounds', 'jumpscares', 'transitions']

// Time before a question is swapped: 4s on the dev server to test swaps quickly.
const QUESTION_DURATION_MS = 10_000
const DEV_QUESTION_DURATION_MS = 4_000

// The troll event (scene 2) holds its question on screen this long, and the question can't be
// answered, so the server rolls it (its rules in events.json `auto`, see rollTroll). On the dev
// server the browser rolls it instead (/troll), so the mod menu can switch it off, and there's no
// hold.
const TROLL_DURATION_MS = 30_000
const TROLL = eventRules.auto.events.troll
const TROLL_GAP = TROLL.cooldownQuestions

// The switch event (scene 2) swaps the question through /skip, so the server rolls it (its
// rules in events.json `auto`, see planSwitch) and /skip only works when it comes up: its first
// swap within SWITCH_WINDOW_MS after its moment, each next one within SWITCH_WINDOW_MS of the last.
// Not limited on the dev server, where the mod menu fires it at will.
const SWITCH = eventRules.auto.events.switch
const SWITCH_SCENE = 2
const SWITCH_WINDOW_MS = 3000

// After a wrong answer to a question, answers are ignored this long, so answers
// can't be brute-forced.
const ANSWER_COOLDOWN_MS = 1000

// Against scripts: answers to a question are ignored until it has been shown this long (faster
// than anyone reads and types), and past MAX_ANSWERS_PER_SECOND answers sent in a second.
const MIN_ANSWER_MS = 1500
const MAX_ANSWERS_PER_SECOND = 5

// Scene N is SCENES[N - 1]. Points add up across scenes: `pointsToWin` is the total
// needed by the end of that scene. Outro lines are sent only once the scene is won,
// so they can't be read ahead of time. The last scene's outro ends the game: its last line
// shows alone, after the others (Ending in src/Outro.tsx).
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
        pointsToWin: 30,
        outro: [
            "You are more resilient than what I thought, I'll give you that.",
            "You might have beaten me this time but I'll always be here to torment you.",
            'I am everything you hate. I am everything you find disgusting. I am you.',
            'WOPS{ILOVETHEWORLDANDEVERYTHINGINIT}',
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
    /** Questions shown so far, and the count when the troll event last held one (for TROLL_GAP). */
    asked: number
    trollAt: number
    /** When the switch event last started swapping (for its cooldown). */
    switchedAt: number
    /**
     * The switch event rolled for question number `asked`: `left` swaps, the first at `at` (a
     * fraction of the question's time), the next ones in a quick frenzy after `lastAt`.
     */
    switchPlan?: { asked: number; at: number; left: number; lastAt?: number }
    /** When the last wrong answer was given (ANSWER_COOLDOWN_MS). */
    wrongAt: number
    /** When answers were sent in the last second (MAX_ANSWERS_PER_SECOND). */
    answeredAt: number[]
    /** The open penalty pop-up (penalties.ts). */
    penalty?: Challenge & { lose: number; openedAt: number; endsAt: number }
    /** PENALTIES indexes already opened: each opens once a game, failed or not. */
    opened: number[]
}

// In memory: all progress resets when the server process restarts. Kept on globalThis so it
// survives the dev server re-running this file whenever server code (e.g. questions.ts) changes.
const store = globalThis as typeof globalThis & {
    purgatorySessions?: Map<string, Session>
    /** Dev server only: the question time picked in the mod menu. */
    purgatoryDevQuestionMs?: number
}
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
    session.asked += 1
}

/**
 * Rolls the events the server decides for a new question that came after a right answer or the
 * timer (not a switch): troll if `troll` (not on the dev server), and switch.
 */
function rollEvents(session: Session, troll: boolean) {
    if (troll) rollTroll(session)
    planSwitch(session)
}

/** Rolls troll, as the browser rolls the other events: it holds the question (production only). */
function rollTroll(session: Session) {
    const level = sceneAnswers(session)
    if (
        session.scene === SWITCH_SCENE &&
        level >= TROLL.from &&
        session.asked - session.trollAt >= TROLL_GAP &&
        Math.random() < autoChance(level, TROLL.odds)
    ) {
        session.trollAt = session.asked
        session.askedAt = Date.now() + TROLL_DURATION_MS - QUESTION_DURATION_MS
    }
}

/** Rolls the switch event for the question just shown, as the browser rolls the other events. */
function planSwitch(session: Session) {
    const level = sceneAnswers(session)
    const comesUp =
        session.scene === SWITCH_SCENE &&
        level >= SWITCH.from &&
        Date.now() - session.switchedAt >= SWITCH.cooldown * 1000 &&
        Math.random() < autoChance(level, SWITCH.odds)
    const [early, late] = MID_QUESTION
    session.switchPlan = comesUp
        ? {
              asked: session.asked,
              at: early + Math.random() * (late - early),
              left: switchCount(level),
          }
        : undefined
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

/**
 * Scores the current question (rollEvents' `troll` for the next one). Returns the scene's outro
 * lines when this point wins it.
 */
function award(session: Session, troll: boolean): string[] | undefined {
    session.solved.push(session.current)
    const { pointsToWin, outro } = SCENES[session.scene - 1]
    if (scoreOf(session) < pointsToWin) {
        nextQuestion(session)
        const penalty = PENALTIES.find(
            ({ scene, at }, index) =>
                scene === session.scene &&
                !session.opened.includes(index) &&
                (at === 'last'
                    ? scoreOf(session) === pointsToWin - 1
                    : sceneAnswers(session) === at)
        )
        if (penalty) {
            session.opened.push(PENALTIES.indexOf(penalty))
            openPenalty(session, penalty)
        } else {
            // No events with a penalty pop-up.
            rollEvents(session, troll)
        }
        return undefined
    }
    session.scene += 1
    if (!isOver(session)) nextQuestion(session)
    return outro
}

/**
 * The caller's session (created on first visit), with an expired question already swapped
 * (rollEvents' `troll` for the next one).
 */
const sidFromReq = (req: Request) => req.headers.cookie?.match(/(?:^|;\s*)sid=([^;]+)/)?.[1]

function getSession(req: Request, res: Response, durationMs: number, troll: boolean): Session {
    const sid = sidFromReq(req)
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
            asked: 0,
            trollAt: -TROLL_GAP,
            switchedAt: 0,
            wrongAt: 0,
            answeredAt: [],
            opened: [],
        }
        nextQuestion(session)
        sessions.set(newSid, session)
        res.cookie('sid', newSid, { httpOnly: true, sameSite: 'strict' })
    }
    // Sessions kept by the dev server from before penalty pop-ups and the troll hold existed.
    session.lost ??= 0
    session.asked ??= 0
    session.trollAt ??= -TROLL_GAP
    session.switchedAt ??= 0
    session.wrongAt ??= 0
    session.answeredAt ??= []
    session.opened ??= []
    // A penalty pop-up opened before there were several kinds, or before `openedAt`.
    if (session.penalty && !(session.penalty.kind && session.penalty.openedAt)) {
        session.penalty = undefined
    }
    // After questions.ts changed, drop progress on questions that no longer exist.
    session.solved = session.solved.filter((id) => id < questions.length)
    // A penalty pop-up that ran out takes its points (not the button, which was left alone); the
    // question then gets its full time.
    const { penalty } = session
    if (penalty && Date.now() >= penalty.endsAt) closePenalty(session, penalty.kind !== 'button')
    // The question's timer is paused while a penalty pop-up is open.
    const expired = !session.penalty && Date.now() - session.askedAt >= durationMs
    if (!isOver(session) && (expired || !questions[session.current])) {
        nextQuestion(session)
        rollEvents(session, troll)
    }
    return session
}

/** Opens a penalty pop-up. Its countdown starts now: the browser shows it right away. */
function openPenalty(session: Session, { challenge, lose, seconds }: (typeof PENALTIES)[number]) {
    const now = Date.now()
    session.penalty = { ...challenge(), lose, openedAt: now, endsAt: now + seconds * 1000 }
}

/** Closes the penalty pop-up, taking its points if `lose`; the question then gets its full time. */
function closePenalty(session: Session, lose: boolean) {
    if (lose) session.lost = Math.min(session.lost + session.penalty!.lose, session.solved.length)
    session.penalty = undefined
    session.askedAt = Date.now()
}

/** Whether the troll event holds the current question (no answering it). */
const trolled = (session: Session) => session.trollAt === session.asked

/**
 * Whether answers are ignored for now: just after a wrong one (ANSWER_COOLDOWN_MS), too soon
 * after the question appeared (MIN_ANSWER_MS), or too many in the last second.
 */
const coolingDown = (session: Session) => {
    const now = Date.now()
    session.answeredAt = [...session.answeredAt.filter((at) => now - at < 1000), now]
    return (
        now - session.wrongAt < ANSWER_COOLDOWN_MS ||
        now - session.askedAt < MIN_ANSWER_MS ||
        session.answeredAt.length > MAX_ANSWERS_PER_SECOND
    )
}

function view(session: Session, durationMs: number, outro?: string[]): GameState {
    if (isOver(session)) return { scene: 'end', outro: SCENES[SCENES.length - 1].outro }
    const { question, image } = questions[session.current]
    const { penalty, switchPlan } = session
    return {
        scene: session.scene,
        score: scoreOf(session),
        level: sceneAnswers(session),
        pointsToWin: SCENES[session.scene - 1].pointsToWin,
        expiresIn: penalty ? durationMs : session.askedAt + durationMs - Date.now(),
        question: { id: session.current, question: poisonQuestion(question), image },
        troll: trolled(session),
        // Not while a penalty pop-up is open: closing it restarts the question's time.
        switch:
            !penalty && switchPlan?.asked === session.asked && !switchPlan.lastAt
                ? {
                      in: session.askedAt + switchPlan.at * durationMs - Date.now(),
                      times: switchPlan.left,
                  }
                : undefined,
        penalty: penalty && {
            ...(penalty.kind === 'sentence'
                ? { kind: 'sentence', sentence: poisonQuestion(penalty.sentence) }
                : penalty.kind === 'color'
                  ? { kind: 'color', word: penalty.word, color: penalty.color }
                  : { kind: penalty.kind }),
            lose: penalty.lose,
            expiresIn: penalty.endsAt - Date.now(),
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
    // On the dev server, the mod menu can change it (/dev/question-time).
    let durationMs = debug
        ? (store.purgatoryDevQuestionMs ?? DEV_QUESTION_DURATION_MS)
        : QUESTION_DURATION_MS
    const sessionOf = (req: Request, res: Response) => getSession(req, res, durationMs, !debug)
    // Dev server only: "k" is always right, in every scene, for questions and penalty pop-ups
    // alike, even sent right away.
    const isCheat = (answer: string) => debug && normalize(answer) === 'k'

    // Image file names in a public/img subfolder, read on each call so new images show up live.
    const listImages = async (...segments: string[]) =>
        (await readdir(join(publicDir, 'img', ...segments)).catch(() => [])).filter((file) =>
            /\.(png|jpe?g|gif|webp|avif)$/i.test(file)
        )

    api.get('/images/:folder', async (req, res) => {
        if (!IMAGE_FOLDERS.includes(req.params.folder)) {
            res.status(404).json({ error: 'Unknown image folder' })
            return
        }
        res.json(await listImages(req.params.folder))
    })

    // Scene 1's fallback pictures (shown when a question has no image of its own).
    api.get('/pictures', async (_req, res) => {
        res.json(await listImages('scene1', 'pictures'))
    })

    api.get('/state', (req, res) => {
        res.json(view(sessionOf(req, res), durationMs))
    })

    // Drops the caller's session and clears their cookie: a reload then starts a brand-new game
    // from scene 1. The client calls this when it catches the player opening devtools
    // (src/devtoolsGuard.ts), so inspecting the page costs them all their progress.
    api.post('/self-destruct', (req, res) => {
        const sid = sidFromReq(req)
        if (sid) sessions.delete(sid)
        res.clearCookie('sid', { httpOnly: true, sameSite: 'strict' })
        res.json({ ok: true })
    })

    // Swaps the question right away, as the timer would (scene 2's switch event), when the switch
    // planned for it is due (SWITCH_WINDOW_MS).
    api.post('/skip', (req, res) => {
        const session = sessionOf(req, res)
        const now = Date.now()
        const plan = session.switchPlan
        const dueAt = plan && (plan.lastAt ?? session.askedAt + plan.at * durationMs)
        const due =
            plan?.asked === session.asked &&
            plan.left > 0 &&
            now >= dueAt! &&
            now - dueAt! < SWITCH_WINDOW_MS
        if ((debug || due) && !isOver(session) && !session.penalty && !trolled(session)) {
            if (!plan?.lastAt) session.switchedAt = now
            nextQuestion(session)
            // The frenzy goes on with the new question.
            if (due)
                session.switchPlan = {
                    ...plan,
                    asked: session.asked,
                    left: plan.left - 1,
                    lastAt: now,
                }
        }
        res.json(view(session, durationMs))
    })

    // One try: the penalty pop-up closes, taking its points unless the answer is right.
    api.post('/penalty/answer', express.json(), (req, res) => {
        const session = sessionOf(req, res)
        const { answer } = req.body ?? {}
        if (typeof answer !== 'string') {
            res.status(400).json({ error: 'Expected { answer: string }' })
            return
        }
        const expected = session.penalty && challengeAnswer(session.penalty)
        if (expected) {
            closePenalty(session, !isCheat(answer) && normalize(answer) !== normalize(expected))
        }
        res.json(view(session, durationMs))
    })

    // The spam challenge's bar was filled: it closes without taking points (not before
    // SPAM_MIN_MS).
    api.post('/penalty/spam', (req, res) => {
        const session = sessionOf(req, res)
        const { penalty } = session
        if (penalty?.kind === 'spam' && Date.now() - penalty.openedAt >= SPAM_MIN_MS) {
            closePenalty(session, false)
        }
        res.json(view(session, durationMs))
    })

    // The penalty button was pressed: it takes its points and closes.
    api.post('/penalty/press', (req, res) => {
        const session = sessionOf(req, res)
        if (session.penalty?.kind === 'button') closePenalty(session, true)
        res.json(view(session, durationMs))
    })

    api.post('/answer', express.json(), (req, res) => {
        const session = sessionOf(req, res)
        const { answer } = req.body ?? {}
        if (typeof answer !== 'string') {
            res.status(400).json({ error: 'Expected { answer: string }' })
            return
        }
        let outro: string[] | undefined
        // No answering the question behind an open penalty pop-up, nor one troll holds. The dev
        // cheat doesn't wait for the anti-script timers.
        if (
            !isOver(session) &&
            !session.penalty &&
            !trolled(session) &&
            (isCheat(answer) || !coolingDown(session))
        ) {
            if (isCheat(answer) || normalize(answer) === normalize(answerOf(session))) {
                outro = award(session, !debug)
            } else {
                session.wrong += 1
                session.wrongAt = Date.now()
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
            const session = sessionOf(req, res)
            const outroOf = Number(req.body?.outro) || 0
            const scene = Math.min(
                Math.max(outroOf || Number(req.body?.scene) || 1, 1),
                SCENES.length
            )
            const previousTarget = scene > 1 ? SCENES[scene - 2].pointsToWin : 0
            const score = outroOf
                ? SCENES[scene - 1].pointsToWin
                : Math.max(Number(req.body?.score) || 0, previousTarget)
            Object.assign(session, { scene, solved: [], lost: 0, penalty: undefined, opened: [] })
            nextQuestion(session)
            let outro: string[] | undefined
            while (session.solved.length < score && session.scene === scene) {
                // Only a penalty pop-up from the last point stays open (?score=10 shows one).
                session.penalty = undefined
                outro = award(session, false)
            }
            res.json(view(session, durationMs, outro))
        })
    }

    if (debug) {
        // The browser rolled troll (on the dev server only, see TROLL_DURATION_MS): the question
        // can't be answered.
        api.post('/troll', (req, res) => {
            const session = sessionOf(req, res)
            if (!isOver(session) && !session.penalty) session.trollAt = session.asked
            res.json(view(session, durationMs))
        })

        // The penalty pop-ups (level and kind), for the mod menu to open one at will.
        api.get('/dev/penalties', (_req, res) => {
            res.json(PENALTIES.map(({ at, challenge }) => ({ at, kind: challenge().kind })))
        })

        // Opens PENALTIES[index] now, in its scene.
        api.post('/dev/penalty', express.json(), (req, res) => {
            const session = sessionOf(req, res)
            const penalty = PENALTIES[Number(req.body?.index)]
            if (penalty && session.scene === penalty.scene) openPenalty(session, penalty)
            res.json(view(session, durationMs))
        })

        // The question time, in seconds, for the mod menu.
        // The current question's answer, for the mod menu's "Show answer".
        // The open penalty pop-up's instead, if any.
        api.get('/dev/answer', (req, res) => {
            const session = sessionOf(req, res)
            const { penalty } = session
            res.json({
                answer: penalty
                    ? (challengeAnswer(penalty) ??
                      (penalty.kind === 'button' ? "(don't press the button)" : '(spam F)'))
                    : answerOf(session),
            })
        })

        api.get('/dev/question-time', (_req, res) => {
            res.json({ seconds: durationMs / 1000 })
        })

        api.put('/dev/question-time', express.json(), (req, res) => {
            const seconds = Number(req.body?.seconds)
            if (!(seconds >= 1 && seconds <= 600)) {
                res.status(400).json({ error: 'Expected { seconds: 1 to 600 }' })
                return
            }
            durationMs = store.purgatoryDevQuestionMs = seconds * 1000
            res.json({ seconds })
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
