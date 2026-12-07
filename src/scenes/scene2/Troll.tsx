import { useEffect, useState } from 'react'
import {
    config,
    otherHand,
    pick,
    pickHands,
    TEXT_SLOT,
    SECONDS,
    TROLL_SWAP,
    type Hand,
} from './troll.ts'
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

/** One hand at the bottom left and right of the face (pickHands). Vibrating from the stage on. */
export function TrollHands({ stage, swap }: { stage: boolean; swap: boolean }) {
    const [hands, setHands] = useState(() => pickHands(stage))

    // From TROLL_SWAP's level, each hand may change every few seconds.
    useEffect(() => {
        if (!swap) return
        const maybe = (hand: Hand, side: 'left' | 'right') =>
            Math.random() < TROLL_SWAP.chance ? otherHand(hand, side) : hand
        const interval = setInterval(
            () =>
                setHands((h) => ({ left: maybe(h.left, 'left'), right: maybe(h.right, 'right') })),
            TROLL_SWAP.everyMs
        )
        return () => clearInterval(interval)
    }, [swap])
    return (
        <>
            <TrollHand side="left" hand={hands.left} vibrate={stage} />
            <TrollHand side="right" hand={hands.right} vibrate={stage} />
        </>
    )
}

function TrollHand({
    side,
    hand,
    vibrate,
}: {
    side: 'left' | 'right'
    hand: Hand
    vibrate: boolean
}) {
    // Own random --phase, so the hands never shake in step with the face (events.css).
    const randomStyle = useRandomStyle()
    return (
        <img
            className={`troll-hand ${side}${vibrate ? ' vibrate' : ''}`}
            src={hand.src}
            alt=""
            style={hand.mirrored ? { ...randomStyle, scale: '-1 1' } : randomStyle}
        />
    )
}
