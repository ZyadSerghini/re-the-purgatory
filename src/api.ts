import type { GameState } from '../shared/types.ts'

async function post(path: string, body: object): Promise<GameState> {
    const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    })
    return res.json()
}

export const fetchState = (): Promise<GameState> => fetch('/api/state').then((res) => res.json())

/** Wipes the session and its cookie server-side, so the next load restarts from scene 1. */
export const selfDestruct = () => fetch('/api/self-destruct', { method: 'POST' })

/** Scene 1's fallback pictures (public/img/scene1/pictures), shown for questions with no image. */
export const fetchPictures = (): Promise<string[]> =>
    fetch('/api/pictures').then((res) => res.json())

export const submitAnswer = (answer: string) => post('/api/answer', { answer })

/** Dev server only: the troll event started, so the question can't be answered. */
export const startTroll = () => post('/api/troll', {})

/** Presses the penalty button (server/penalties.ts): it takes its points. */
export const pressPenalty = () => post('/api/penalty/press', {})

/** The spam challenge's bar was filled. */
export const fillSpam = () => post('/api/penalty/spam', {})

export const answerPenalty = (answer: string) => post('/api/penalty/answer', { answer })

/** Swaps the question right away (scene 2's switch event). */
export const skipQuestion = () => post('/api/skip', {})

/** Image file names in public/img/<folder> (IMAGE_FOLDERS in server/api.ts). */
export const fetchImages = (
    folder: 'popups' | 'backgrounds' | 'jumpscares' | 'transitions'
): Promise<string[]> => fetch(`/api/images/${folder}`).then((res) => res.json())

/** Dev server only: scene 2's events.json (active events, descriptions, incompatible pairs). */
export const fetchEventRules = (): Promise<{
    active: string[]
    events: Record<string, string>
    oneShot: string[]
    incompatible: [string, string][]
}> => fetch('/api/dev/event-rules').then((res) => res.json())

/** Dev server only: saves the scene 2 events switched on and the ones that can't overlap. */
export const saveEventRules = (rules: { active: string[]; incompatible: [string, string][] }) =>
    fetch('/api/dev/event-rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rules),
    })

/** Dev server only: the current question's answer, or the open penalty pop-up's. */
export const fetchAnswer = (): Promise<{ answer: string }> =>
    fetch('/api/dev/answer').then((res) => res.json())

/** Dev server only: the penalty pop-ups (server/penalties.ts), in order. */
export const fetchPenalties = (): Promise<{ at: number | 'last'; kind: string }[]> =>
    fetch('/api/dev/penalties').then((res) => res.json())

/** Dev server only: opens the penalty pop-up at `index` (fetchPenalties) now. */
export const openPenalty = (index: number) => post('/api/dev/penalty', { index })

/** Dev server only: how long each question stays, in seconds. */
export const fetchQuestionTime = (): Promise<{ seconds: number }> =>
    fetch('/api/dev/question-time').then((res) => res.json())

/** Dev server only. */
export const saveQuestionTime = (seconds: number) =>
    fetch('/api/dev/question-time', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seconds }),
    })

/** Dev server only. */
export const setDebugState = (body: { scene: number; score: number; outro: number }) =>
    post('/api/debug', body)
