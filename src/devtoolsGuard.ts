import { selfDestruct } from './api.ts'

// Punishes opening devtools: wipe the session (server clears the httpOnly cookie) and reload, so the
// player restarts from scene 1. Client code can't truly stop an inspector (anyone can strip this,
// like the obfuscation in vite.config.ts), so this is a troll deterrent for the casual case, not
// security. Production only: in dev we live in devtools, so this never runs there.

// Docked devtools eat into the viewport; a gap this wide (px) on either axis gives them away. Big
// enough that an ordinary scrollbar or window chrome won't trip it.
const SIZE_GAP = 170
// A `debugger` that pauses longer than this (ms) means devtools is open and stopped on it. When
// devtools is closed the statement is a no-op, so this costs nothing during normal play.
const PAUSE_MS = 200

let fired = false
function punish() {
    if (fired) return
    fired = true
    selfDestruct().finally(() => location.reload())
}

// Devtools docked to a side or the bottom.
const docked = () => outerWidth - innerWidth > SIZE_GAP || outerHeight - innerHeight > SIZE_GAP

// Devtools open and paused on the debugger (catches undocked, when breakpoints are on).
function paused() {
    const start = performance.now()
    // eslint-disable-next-line no-debugger
    debugger
    return performance.now() - start > PAUSE_MS
}

export function guardDevtools() {
    if (!import.meta.env.PROD) return
    const check = () => {
        if (docked() || paused()) punish()
    }
    check()
    setInterval(check, 1000)
    addEventListener('resize', check)
}
