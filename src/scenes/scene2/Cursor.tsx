import { useEffect, useState } from 'react'
import { CURSOR_IMAGES, cursorKind, type CursorKind } from './cursorKind.ts'

// Browsers only animate cursors drawn by the page, so over scene 2 the real one is hidden
// (events.css) and this image follows the mouse. Tip (hotspot) in the top-left corner.

type CursorImageProps = { x: number; y: number; kind: CursorKind; className?: string }

/** The cursor image with its tip at (x, y) on the screen. */
export function CursorImage({ x, y, kind, className }: CursorImageProps) {
    return (
        <img
            className={className ? `cursor ${className}` : 'cursor'}
            src={CURSOR_IMAGES[kind]}
            style={{ left: x, top: y }}
            alt=""
        />
    )
}

// Only over scene 2 (not the mod menu), except while the reverse event (Reverse.tsx) draws its
// own, mirrored one.
const SHOWN = '#scene2:not(.event-reverse)'

/** Scene 2's cursor. Render it outside #scene2, whose turns and shakes would move it. */
function Cursor() {
    const [cursor, setCursor] = useState<CursorImageProps | null>(null)

    useEffect(() => {
        const move = (e: PointerEvent) => {
            const target = e.target instanceof Element ? e.target : null
            setCursor(
                target?.closest(SHOWN)
                    ? { x: e.clientX, y: e.clientY, kind: cursorKind(target) }
                    : null
            )
        }
        // Gone when the mouse leaves the window.
        const leave = (e: MouseEvent) => {
            if (!e.relatedTarget) setCursor(null)
        }
        window.addEventListener('pointermove', move)
        document.addEventListener('mouseout', leave)
        return () => {
            window.removeEventListener('pointermove', move)
            document.removeEventListener('mouseout', leave)
        }
    }, [])

    return cursor && <CursorImage {...cursor} />
}

export default Cursor
