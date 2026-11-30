import { useEffect, useEffectEvent, useState, type CSSProperties } from 'react'
import { fetchPopupImages } from '../../api.ts'

// While the popups event is on, a pop-up opens at a random spot every POPUP_INTERVAL_MS,
// as long as fewer than MAX_POPUPS are open.
const POPUP_INTERVAL_MS = 4000
const MAX_POPUPS = 5

type Popup = { id: number; src: string; style: CSSProperties }

let nextId = 0

function Popups({ enabled }: { enabled: boolean }) {
    // File names in public/img/popups; null until loaded.
    const [images, setImages] = useState<string[] | null>(null)
    const [popups, setPopups] = useState<Popup[]>([])

    useEffect(() => {
        if (!enabled) return
        let cancelled = false
        fetchPopupImages().then((list) => {
            if (!cancelled) setImages(list)
        })
        return () => {
            cancelled = true
        }
    }, [enabled])

    /**
     * Opens a pop-up centered at (x, y), in % of the screen, showing a random image from
     * public/img/popups (ph.jpg if the folder has none).
     */
    function spawnPopup(x: number, y: number) {
        const src = images?.length
            ? `/img/popups/${images[Math.floor(Math.random() * images.length)]}`
            : '/img/ph.jpg'
        // The second of the two spots it jumps between, a few px away in a random direction.
        const offset = () => `${(Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5)}px`
        const style = { left: `${x}%`, top: `${y}%`, '--dx': offset(), '--dy': offset() }
        setPopups((open) => [...open, { id: nextId++, src, style }])
    }

    const onTick = useEffectEvent(() => {
        if (popups.length < MAX_POPUPS) spawnPopup(15 + Math.random() * 70, 15 + Math.random() * 70)
    })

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
