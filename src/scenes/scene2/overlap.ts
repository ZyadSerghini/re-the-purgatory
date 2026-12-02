// Overlap rules between scene 2 events, as plain functions over a list of incompatible pairs.
// Kept apart from events.json on purpose: the dev mod menu uses these, and anything importing
// events.json is re-run by the dev server on every save (which would rebuild the menu).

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
export function keepCompatible(requested: string[], incompatible: Pair[]) {
    const kept: string[] = []
    for (const name of requested) {
        if (kept.every((other) => canOverlap(incompatible, name, other))) kept.push(name)
    }
    return kept
}
