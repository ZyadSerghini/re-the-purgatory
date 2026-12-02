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

/** Image file names in public/img/popups. */
export const fetchPopupImages = (): Promise<string[]> =>
    fetch('/api/popups').then((res) => res.json())

/** Dev server only: saves which scene 2 events can't overlap (events.json). */
export const saveEventRules = (incompatible: [string, string][]) =>
    fetch('/api/dev/event-rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incompatible }),
    })

/** Dev server only. */
export const setDebugState = (body: { scene: number; score: number }) => post('/api/debug', body)
