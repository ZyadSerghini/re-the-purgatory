// Scene 2's song, Cherry Crush by Lexycat, looping. Started by scene 1's outro as it fades to
// white, and by scene 2 itself (after a reload). Outside React so it carries on from one to the
// other.
const song = new Audio('/sounds/cherry_crush.mp3')
song.loop = true
// Mixed loud: turned down so scene 2's sounds (Foxy, the switch glitch) are heard over it.
song.volume = 0.35

/** Turns the song down to silence over `ms`, then stops it. */
export function fadeOutSong(ms: number) {
    const start = song.volume
    const startedAt = Date.now()
    const interval = setInterval(() => {
        const left = 1 - (Date.now() - startedAt) / ms
        song.volume = start * Math.max(0, left)
        if (left <= 0) {
            clearInterval(interval)
            song.pause()
        }
    }, 50)
}

/**
 * Starts the song unless it's already playing. Browsers block sound on a page nobody has clicked
 * or typed in yet (after a reload), so then it starts on the first click or key press.
 */
export function playSong() {
    if (!song.paused) return
    song.play().catch(() => {
        const retry = () => {
            removeEventListener('pointerdown', retry)
            removeEventListener('keydown', retry)
            playSong()
        }
        addEventListener('pointerdown', retry)
        addEventListener('keydown', retry)
    })
}
