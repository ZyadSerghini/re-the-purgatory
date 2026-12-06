// How scene 2 decides which events run. Test mode (the dev server's default): the mod menu's
// switches. Real mode (always in production): no switches, every `auto` event (events.json) rolls
// its own odds. The dev mod menu switches modes; the choice is kept in localStorage.
const KEY = 'event-mode'

export const REAL_MODE = !import.meta.env.DEV || localStorage.getItem(KEY) === 'real'

/** Dev only. Reloads the page, since the mode is read once on load. */
export function setRealMode(real: boolean) {
    localStorage.setItem(KEY, real ? 'real' : 'test')
    window.location.reload()
}
