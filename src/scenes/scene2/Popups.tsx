import { useEffect, useEffectEvent, useState, type CSSProperties } from 'react'
import { fetchImages } from '../../api.ts'
import { fireOnce } from './fireOnce.ts'

// While the popups event is on, a pop-up opens at a random spot every POPUP_INTERVAL_MS,
// as long as fewer than MAX_POPUPS are open.
const POPUP_INTERVAL_MS = 4000
const MAX_POPUPS = 5

type Popup = { id: number; src: string; style: CSSProperties }

let nextId = 0

type PopupsProps = {
    enabled: boolean
    /** Goes up each time the mod menu fires the event: one pop-up per press. */
    trigger: number
}

function Popups({ enabled, trigger }: PopupsProps) {
    // File names in public/img/popups; null until loaded.
    const [images, setImages] = useState<string[] | null>(null)
    const [popups, setPopups] = useState<Popup[]>([])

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
        setPopups((open) => [...open, { id: nextId++, src, style }])
    }

    const randomSpot = (list: string[]) =>
        spawnPopup(list, 15 + Math.random() * 70, 15 + Math.random() * 70)

    const onTick = useEffectEvent(() => {
        if (popups.length < MAX_POPUPS) randomSpot(images ?? [])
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
        const interval = setInterval(onTick, POPUP_INTERVAL_MS)
        return () => {
            clearTimeout(first)
            clearInterval(interval)
        }
    }, [enabled, images])

    return popups.map(({ id, src, style }) => (
        <div key={id} className="popup" style={style}>
            <img src={src} alt="" />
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
