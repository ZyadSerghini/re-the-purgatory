import { useEffect, useState } from 'react'
import { cursorKind, cursorSrc, type CursorKind } from './cursorKind.ts'

// Browsers only animate cursors drawn by the page, so over scene 2 the real one is hidden
// (events.css) and this image follows the mouse. Tip (hotspot) in the top-left corner.

type CursorImageProps = { x: number; y: number; src: string; className?: string }

/** The cursor image with its tip at (x, y) on the screen. */
export function CursorImage({ x, y, src, className }: CursorImageProps) {
    return (
        <img
            className={className ? `cursor ${className}` : 'cursor'}
            src={src}
            style={{ left: x, top: y }}
            alt=""
        />
    )
}

// Only over scene 2 (not the mod menu), except while the reverse event (Reverse.tsx) draws its
// own, mirrored one.
const SHOWN = '#scene2:not(.event-reverse)'

/** Scene 2's cursor. Render it outside #scene2, whose turns and shakes would move it. */
function Cursor({ score }: { score: number }) {
    const [cursor, setCursor] = useState<{ x: number; y: number; kind: CursorKind } | null>(null)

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

    return cursor && <CursorImage x={cursor.x} y={cursor.y} src={cursorSrc(cursor.kind, score)} />
}

export default Cursor
