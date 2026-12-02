import { useEffect, useState } from 'react'
import { config, pick, pickHands, TEXT_SLOT, SECONDS, type Hand } from './troll.ts'
import Placed from './Placed.tsx'
import { useRandomStyle } from './randomStyle.ts'

/**
 * A random line from troll.json at the lowermost spot, with {seconds} replaced by the seconds
 * left before the server swaps the question. Remount it per question (key) for a new line.
 */
export function TrollText({ expiresIn }: { expiresIn: number }) {
    const [{ deadline, line }] = useState(() => ({
        deadline: Date.now() + expiresIn,
        line: pick(config.lines),
    }))
    const [now, setNow] = useState(() => Date.now())

    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 200)
        return () => clearInterval(interval)
    }, [])

    const seconds = Math.max(0, Math.ceil((deadline - now) / 1000))
    return (
        <Placed slot={TEXT_SLOT} extra="troll">
            <p className="element question troll-text">
                {line.replaceAll(SECONDS, String(seconds))}
            </p>
        </Placed>
    )
}

/** One random hand at the bottom left and right of the face (pickHands). */
export function TrollHands() {
    const [hands] = useState(pickHands)
    return (
        <>
            <TrollHand side="left" hand={hands.left} />
            <TrollHand side="right" hand={hands.right} />
        </>
    )
}

function TrollHand({ side, hand }: { side: 'left' | 'right'; hand: Hand }) {
    // Own random --phase, so the hands never shake in step with the face (events.css).
    const randomStyle = useRandomStyle()
    return (
        <img
            className={`troll-hand ${side}`}
            src={hand.src}
            alt=""
            style={hand.mirrored ? { ...randomStyle, scale: '-1 1' } : randomStyle}
        />
    )
}
