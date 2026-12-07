import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { CursorImage } from './Cursor.tsx'
import { cursorKind, cursorSrc, type CursorKind } from './cursorKind.ts'

// How long the half barrel roll takes.
const ROLL_MS = 1000

type ReverseProps = {
    enabled: boolean
    sceneRef: RefObject<HTMLDivElement | null>
    /** Picks the cursor image for the score (cursorKind.ts). */
    score: number
}

/**
 * The reverse event: the whole scene does half a barrel roll and stays upside down until the
 * event is turned off, and the mouse is reversed. An animation of the scene's own `rotate`, so
 * it adds to the other events' shakes and glitches (which move it with `translate`) instead of
 * replacing them.
 *
 * Browsers can't move the real cursor (hidden over the scene, see Cursor.tsx), so over the scene
 * the drawn one is mirrored through the screen's centre: moving right moves it left, up moves it
 * down. Real clicks on the scene are blocked and replayed on what's under the fake cursor.
 */
function Reverse({ enabled, sceneRef, score }: ReverseProps) {
    // Where the mirrored cursor is, or null while the mouse isn't over the scene.
    const [cursor, setCursor] = useState<{ x: number; y: number; kind: CursorKind } | null>(null)

    useEffect(() => {
        if (!enabled) return
        const scene = sceneRef.current!
        const roll = scene.animate([{ rotate: '0deg' }, { rotate: '180deg' }], {
            duration: ROLL_MS,
            easing: 'ease-in-out',
            fill: 'forwards',
        })
        // Turned off: rolls back the way it came, from wherever the roll got to.
        return () => {
            const { rotate } = getComputedStyle(scene)
            roll.cancel()
            scene.animate([{ rotate }, { rotate: '0deg' }], {
                duration: ROLL_MS,
                easing: 'ease-in-out',
            })
        }
    }, [enabled, sceneRef])

    useEffect(() => {
        if (!enabled) return
        const scene = sceneRef.current!
        const onScene = (e: Event) => e.target instanceof Node && scene.contains(e.target)
        const mirror = (e: MouseEvent) => ({
            x: window.innerWidth - e.clientX,
            y: window.innerHeight - e.clientY,
        })

        const move = (e: PointerEvent) => {
            if (!onScene(e)) return setCursor(null)
            const { x, y } = mirror(e)
            setCursor({ x, y, kind: cursorKind(document.elementFromPoint(x, y)) })
        }
        // Only the player's own clicks (isTrusted): the replayed ones below must go through.
        const block = (e: MouseEvent) => {
            if (!e.isTrusted || !onScene(e)) return
            e.preventDefault()
            e.stopPropagation()
        }
        // Not the clicks the keyboard makes (detail 0): Enter in the input clicks Submit.
        const click = (e: MouseEvent) => {
            if (!e.isTrusted || e.detail === 0 || !onScene(e)) return
            block(e)
            const { x, y } = mirror(e)
            const target = document.elementFromPoint(x, y)
            if (!(target instanceof HTMLElement) || !scene.contains(target)) return
            target.focus()
            target.click()
        }

        // Capture phase: before React or the browser act on them.
        const blocked = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick'] as const
        window.addEventListener('pointermove', move, true)
        blocked.forEach((type) => window.addEventListener(type, block, true))
        window.addEventListener('click', click, true)
        return () => {
            window.removeEventListener('pointermove', move, true)
            blocked.forEach((type) => window.removeEventListener(type, block, true))
            window.removeEventListener('click', click, true)
            setCursor(null)
        }
    }, [enabled, sceneRef])

    if (!cursor) return null
    // On the page itself, outside the turned scene: placed in screen coordinates.
    const { x, y, kind } = cursor
    return createPortal(
        <CursorImage x={x} y={y} src={cursorSrc(kind, score)} className="reversed" />,
        document.body
    )
}

export default Reverse
