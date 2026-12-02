import rules from './events.json'

// Every scene 2 event with a short description, and the pairs that can't run at the same time.
// The pairs are edited with the dev panel (EventRulesPanel.tsx), which saves events.json.

export const EVENT_DESCRIPTIONS: Record<string, string> = rules.events
export const EVENTS = Object.keys(EVENT_DESCRIPTIONS)

export type Pair = [string, string]

export const isPair = (pair: Pair, a: string, b: string) =>
    (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a)

/** Whether `a` and `b` can be active together, according to `incompatible`. */
export const canOverlap = (incompatible: Pair[], a: string, b: string) =>
    !incompatible.some((pair) => isPair(pair, a, b))

/**
 * The requested events, in order, minus any that can't overlap with one already kept:
 * between two incompatible events, the one listed first wins.
 */
export function compatibleEvents(requested: string[]) {
    const incompatible = rules.incompatible as Pair[]
    const kept: string[] = []
    for (const name of requested) {
        if (kept.every((other) => canOverlap(incompatible, name, other))) kept.push(name)
    }
    return kept
}
