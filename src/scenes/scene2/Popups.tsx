import { useEffect, useEffectEvent, useState, type CSSProperties, type SyntheticEvent } from 'react'
import { fetchImages } from '../../api.ts'
import { fireOnce } from './fireOnce.ts'

// While enabled, a pop-up opens at a random spot every `intervalMs`, as long as fewer than
// MAX_POPUPS are open. During swarm there's no such limit: past SWARM_MAX_POPUPS, each new one
// closes the oldest.
const MAX_POPUPS = 5
const SWARM_MAX_POPUPS = 10

type Popup = { id: number; src: string; style: CSSProperties }

// Where a pop-up's center can land, in % of the screen.
const randomPercent = () => 15 + Math.random() * 70

// What pop-ups must not cover: the troll countdown (Troll.tsx) and the spam challenge
// (PenaltyPopup.tsx). And the room kept around it, for the pop-ups' wobble (events.css).
const KEEP_CLEAR = '#scene2 .troll-text, #scene2 .penalty-spam'
const KEEP_CLEAR_MARGIN = 12

/**
 * Keeps a pop-up off KEEP_CLEAR, so it can still be read: once its image has loaded (its real
 * size), it moves to new random spots until it's clear, or hides if none is found.
 */
function keepClear(e: SyntheticEvent<HTMLImageElement>) {
    const text = document.querySelector(KEEP_CLEAR)
    if (!text) return
    const popup = e.currentTarget.parentElement!
    const covers = () => {
        const a = popup.getBoundingClientRect()
        const b = text.getBoundingClientRect()
        const m = KEEP_CLEAR_MARGIN
        return (
            a.right + m > b.left &&
            a.left - m < b.right &&
            a.bottom + m > b.top &&
            a.top - m < b.bottom
        )
    }
    for (let tries = 0; tries < 30 && covers(); tries++) {
        popup.style.left = `${randomPercent()}%`
        popup.style.top = `${randomPercent()}%`
    }
    if (covers()) popup.style.visibility = 'hidden'
}

let nextId = 0

type PopupsProps = {
    enabled: boolean
    intervalMs: number
    swarm: boolean
    /** Goes up each time the mod menu fires the event: one pop-up per press. */
    trigger: number
}

function Popups({ enabled, intervalMs, swarm, trigger }: PopupsProps) {
    // File names in public/img/popups; null until loaded.
    const [images, setImages] = useState<string[] | null>(null)
    const [popups, setPopups] = useState<Popup[]>([])

    // A swarm starting closes the pop-ups already open.
    const [wasSwarm, setWasSwarm] = useState(swarm)
    if (swarm !== wasSwarm) {
        setWasSwarm(swarm)
        if (swarm) setPopups([])
    }

    useEffect(() => {
        if (!enabled) return
        let cancelled = false
        fetchImages('popups').then((list) => {
            if (!cancelled) setImages(list)
        })
        return () => {
            cancelled = true
            // Turning the event off closes every pop-up still open.
            setPopups([])
        }
    }, [enabled])

    /**
     * Opens a pop-up centered at (x, y), in % of the screen, showing a random image from
     * `list` (public/img/popups; ph.jpg if the folder has none).
     */
    function spawnPopup(list: string[], x: number, y: number) {
        const src = list.length
            ? `/img/popups/${list[Math.floor(Math.random() * list.length)]}`
            : '/img/ph.jpg'
        // The second of the two spots it jumps between, a few px away in a random direction.
        const offset = () => `${(Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5)}px`
        const style = { left: `${x}%`, top: `${y}%`, '--dx': offset(), '--dy': offset() }
        setPopups((open) => {
            const next = [...open, { id: nextId++, src, style }]
            return swarm ? next.slice(-SWARM_MAX_POPUPS) : next
        })
    }

    const randomSpot = (list: string[]) => spawnPopup(list, randomPercent(), randomPercent())

    const onTick = useEffectEvent(() => {
        if (swarm || popups.length < MAX_POPUPS) randomSpot(images ?? [])
    })

    // One more per press in the mod menu, whatever is open; the list is loaded if needed.
    const onPress = useEffectEvent((stopped: () => boolean) => {
        ;(images ? Promise.resolve(images) : fetchImages('popups')).then((list) => {
            if (!stopped()) randomSpot(list)
        })
    })
    useEffect(() => fireOnce(trigger > 0, onPress), [trigger])

    useEffect(() => {
        if (!enabled || images === null) return
        // First one right away; a timer (not a direct call) so the cleanup cancels it when
        // React's dev mode runs this effect twice.
        const first = setTimeout(onTick, 0)
        const interval = setInterval(onTick, intervalMs)
        return () => {
            clearTimeout(first)
            clearInterval(interval)
        }
    }, [enabled, images, intervalMs])

    return popups.map(({ id, src, style }) => (
        <div key={id} className="popup" style={style}>
            <img src={src} alt="" onLoad={keepClear} />
            <button
                className="popup-close"
                type="button"
                aria-label="Close"
                onClick={() => setPopups((open) => open.filter((popup) => popup.id !== id))}
            />
        </div>
    ))
}

export default Popups
