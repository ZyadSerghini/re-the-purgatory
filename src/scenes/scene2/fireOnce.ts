// For the events that fire once (events.json `oneShot`): when switched on, and per press of
// their button in the mod menu.

/**
 * Calls `run` once if `fire`, from an effect; returns the effect's cleanup. A timer (not a
 * direct call) so the cleanup cancels it when React's dev mode runs the effect twice; `run`
 * gets a `stopped()` that turns true once cleaned up.
 */
export function fireOnce(fire: boolean, run: (stopped: () => boolean) => void) {
    if (!fire) return
    let stopped = false
    const timeout = setTimeout(() => run(() => stopped), 0)
    return () => {
        stopped = true
        clearTimeout(timeout)
    }
}
