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

export const submitAnswer = (answer: string) => post('/api/answer', { answer })

/** Starts the open penalty pop-up's countdown (server/penalties.ts). */
export const startPenalty = () => post('/api/penalty/start', {})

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

/** Dev server only. */
export const setDebugState = (body: { scene: number; score: number; outro: number }) =>
    post('/api/debug', body)
