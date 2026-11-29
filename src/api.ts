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

/** Dev server only. */
export const setDebugState = (body: { score: number } | { won: true }) => post('/api/debug', body)
