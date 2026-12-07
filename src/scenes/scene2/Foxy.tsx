import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { fireOnce } from './fireOnce.ts'

const FOXY_GIF = '/img/jumpscares/foxy.gif'
// In public/sounds/. Plays at its own speed; the GIF freezes on its last frame until the
// sound ends. If the file is missing, the jumpscare is silent and doesn't freeze.
const FOXY_SOUND = '/sounds/foxy.mp3'

// How much faster than its own speed the GIF plays. Browsers don't show frames shorter than
// 20ms, so past that point it can't get faster.
const FOXY_SPEED = 1.5

// While the GIF is on screen, the whole scene jitters by up to SHAKE_PX, to a new spot every
// SHAKE_STEP_MS (lower = faster).
const SHAKE_PX = 6
const SHAKE_STEP_MS = 25

/** Random jitter keyframes lasting `durationMs`, ending back in place. */
function shakeKeyframes(durationMs: number) {
    const jitter = () => `${Math.round((Math.random() * 2 - 1) * SHAKE_PX)}px`
    const steps = Math.max(2, Math.round(durationMs / SHAKE_STEP_MS))
    return [
        ...Array.from({ length: steps }, () => ({ translate: `${jitter()} ${jitter()}` })),
        { translate: '0 0' },
    ]
}

// Browsers play frames of 0 or 1 hundredth of a second at 10 hundredths instead.
const playedDelay = (delay: number) => (delay <= 1 ? 10 : delay)

/** For each frame of a GIF: where its delay is stored, and the delay in hundredths of a second. */
function gifFrameDelays(bytes: Uint8Array) {
    // Size of a color table, from a packed byte whose top bit says whether there is one.
    const colorTable = (packed: number) => (packed & 0x80 ? 3 << ((packed & 0x07) + 1) : 0)
    // Data sub-blocks: length-prefixed chunks ending with a 0 length.
    const skipSubBlocks = (at: number) => {
        while (bytes[at] !== 0) at += bytes[at] + 1
        return at + 1
    }

    const frames: { at: number; delay: number }[] = []
    let at = 13 + colorTable(bytes[10]) // header and logical screen descriptor
    while (at < bytes.length && bytes[at] !== 0x3b) {
        if (bytes[at] === 0x21) {
            // Extension; the graphic control one (0xf9) holds the next frame's delay.
            if (bytes[at + 1] === 0xf9) {
                frames.push({ at: at + 4, delay: bytes[at + 4] | (bytes[at + 5] << 8) })
            }
            at = skipSubBlocks(at + 2)
        } else {
            // Image: descriptor, optional local color table, LZW code size, then the data.
            at = skipSubBlocks(at + 10 + colorTable(bytes[at + 9]) + 1)
        }
    }
    return frames
}

/**
 * Rewrites the GIF's frame delays in place: every frame `speed` times faster (20ms minimum),
 * and the last one stretched so the whole GIF lasts at least `minTotalMs`.
 * Returns the GIF's new length in ms.
 */
function retimeGif(bytes: Uint8Array, speed: number, minTotalMs: number) {
    const frames = gifFrameDelays(bytes)
    const delays = frames.map(({ delay }) => Math.max(2, Math.round(playedDelay(delay) / speed)))
    const beforeLast = delays.slice(0, -1).reduce((sum, delay) => sum + delay, 0)
    delays[delays.length - 1] = Math.max(delays.at(-1)!, Math.ceil(minTotalMs / 10) - beforeLast)
    frames.forEach(({ at }, i) => {
        bytes[at] = delays[i] & 0xff
        bytes[at + 1] = delays[i] >> 8
    })
    return (beforeLast + delays.at(-1)!) * 10
}

/** Loads the sound up front, so it starts instantly. Its length in ms is null if it fails. */
function loadSound() {
    const audio = new Audio(FOXY_SOUND)
    audio.preload = 'auto'
    return new Promise<{ audio: HTMLAudioElement; ms: number | null }>((resolve) => {
        audio.addEventListener('loadedmetadata', () =>
            resolve({ audio, ms: audio.duration * 1000 })
        )
        audio.addEventListener('error', () => resolve({ audio, ms: null }))
        audio.load()
    })
}

/** The retimed GIF, its length in ms, and whether the sound loaded. */
type Assets = { blob: Blob; duration: number; withSound: boolean }

type FoxyProps = {
    enabled: boolean
    /** Goes up each time the mod menu fires the event: one jumpscare per press. */
    trigger: number
    /** Plays the jumpscare over and over while true (the spam challenge, PenaltyPopup.tsx). */
    loop: boolean
}

function Foxy({ enabled, trigger, loop }: FoxyProps) {
    const [assets, setAssets] = useState<Assets | null>(null)
    // Object URL of the GIF on screen, or null.
    const [showing, setShowing] = useState<string | null>(null)
    const soundRef = useRef<HTMLAudioElement | null>(null)

    // Loaded when the event is on, and always on the dev server for the F shortcut below.
    const load = enabled || loop || import.meta.env.DEV
    useEffect(() => {
        if (!load) return
        let cancelled = false
        Promise.all([fetch(FOXY_GIF).then((res) => res.arrayBuffer()), loadSound()]).then(
            ([buffer, { audio, ms: soundMs }]) => {
                if (cancelled) return
                const bytes = new Uint8Array(buffer)
                // The last frame holds until the sound ends.
                const duration = retimeGif(bytes, FOXY_SPEED, soundMs ?? 0)
                soundRef.current = audio
                const blob = new Blob([bytes], { type: 'image/gif' })
                setAssets({ blob, duration, withSound: soundMs !== null })
            }
        )
        return () => {
            cancelled = true
        }
    }, [load])

    /**
     * Plays the jumpscare once: sound and GIF start together (the GIF appears only once the
     * sound is really playing), then the GIF disappears when the sound ends.
     */
    function jumpscare() {
        if (!assets || showing) return
        // A fresh object URL, so the GIF starts from its first frame every time.
        const show = () => setShowing(URL.createObjectURL(assets.blob))
        if (!assets.withSound) return show()
        const sound = soundRef.current!
        sound.currentTime = 0
        sound.addEventListener('playing', show, { once: true })
        // If the browser blocks the sound, show the GIF silently instead.
        sound.play().catch(show)
    }

    // Only when the game calls it (events.json `auto`) or the mod menu fires it, never by being
    // switched on, so it can't play twice in a row.
    const onReady = useEffectEvent(jumpscare)
    useEffect(() => fireOnce(trigger > 0, () => onReady()), [trigger])

    // Looping: once loaded, and again each time one ends.
    useEffect(() => {
        if (loop && assets && !showing) return fireOnce(true, () => onReady())
    }, [loop, assets, showing])

    // Dev-only shortcut: F summons Foxy, unless you're typing in a text field (each new question
    // focuses the answer box); Shift+F works everywhere and doesn't type anything.
    const onKey = useEffectEvent((e: KeyboardEvent) => {
        if (e.key.toLowerCase() !== 'f' || e.ctrlKey || e.metaKey || e.altKey) return
        const typing =
            e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
        if (typing && !e.shiftKey) return
        e.preventDefault()
        jumpscare()
    })
    useEffect(() => {
        if (!import.meta.env.DEV) return
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    // Removes the GIF when the sound ends, or after one loop of the GIF when there's no sound
    // (it loops forever by itself).
    useEffect(() => {
        if (!showing || !assets) return
        const sound = soundRef.current!
        const hide = () => setShowing(null)
        if (assets.withSound && !sound.paused) {
            sound.addEventListener('ended', hide)
            return () => sound.removeEventListener('ended', hide)
        }
        const timeout = setTimeout(hide, assets.duration)
        return () => clearTimeout(timeout)
    }, [showing, assets])

    if (!showing || !assets) return null
    return (
        <img
            className="foxy"
            src={showing}
            alt=""
            onLoad={(event) => {
                URL.revokeObjectURL(showing)
                // Screen shake: an animation on the scene itself, separate from its CSS
                // fade-in animation so the two don't override each other.
                event.currentTarget.parentElement!.animate(
                    shakeKeyframes(assets.duration),
                    assets.duration
                )
            }}
        />
    )
}

export default Foxy
