import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { GameState, PublicQuestion, QuizState } from '../../../shared/types.ts'
import { fetchState, submitAnswer } from '../../api.ts'
import { pickSlots } from './slots.ts'
import { useRandomStyle } from './randomStyle.ts'
import Input from './Input.tsx'
import Question from './Question.tsx'
import Popups from './Popups.tsx'
import Foxy from './Foxy.tsx'
import './scene2.css'
import './events.css'

// The random events currently on, any number at once: `event-<name>` classes from events.css.
const ACTIVE_EVENTS = ['foxy']

// How many extra eye flowers the eyes event shows.
const EYE_COPIES = 4

// Dev-only: ?events=a,b turns on exactly those events instead (?events= turns them all off).
const eventsParam = import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get('events')
    : null
const activeEvents = (eventsParam === null ? ACTIVE_EVENTS : eventsParam.split(',')).filter(Boolean)
const eventClasses = activeEvents.map((name) => `event-${name}`)

type Point = { x: number; y: number }

/**
 * Spread-out centers (px) for `count` flowers of `size` on a `width` x `height` screen, kept
 * fully on screen: each one takes, out of 30 random spots, the one farthest from the main
 * flower (screen center) and the copies already placed (best-candidate sampling).
 */
function spreadEyeCopies(count: number, width: number, height: number, size: number) {
    const placed: Point[] = [{ x: width / 2, y: height / 2 }]
    const randomAlong = (length: number) => size / 2 + Math.random() * (length - size)
    const gap = (p: Point) => Math.min(...placed.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))
    for (let i = 0; i < count; i++) {
        let best: Point = { x: 0, y: 0 }
        for (let tries = 0; tries < 30; tries++) {
            const candidate = { x: randomAlong(width), y: randomAlong(height) }
            if (tries === 0 || gap(candidate) > gap(best)) best = candidate
        }
        placed.push(best)
    }
    return placed.slice(1)
}

type Scene2Props = {
    state: QuizState
    onState: (state: GameState) => void
}

function Scene2({ state, onState }: Scene2Props) {
    // One shape per point, split between the two bottom corners; earned ones light up.
    const shapes = Array.from({ length: state.pointsToWin }, (_, i) => i < state.score)
    const half = Math.ceil(shapes.length / 2)

    const sceneRef = useRef<HTMLDivElement>(null)
    const flowerRef = useRef<HTMLImageElement>(null)
    const copyRefs = useRef<(HTMLImageElement | null)[]>([])

    // Places the eyes event's copies once, measured against the real screen and flower size.
    // Stored as percentages so they roughly hold if the window is resized.
    useLayoutEffect(() => {
        const { clientWidth: width, clientHeight: height } = sceneRef.current!
        const size = flowerRef.current!.offsetHeight
        spreadEyeCopies(EYE_COPIES, width, height, size).forEach(({ x, y }, i) => {
            const copy = copyRefs.current[i]!
            copy.style.left = `${(x / width) * 100}%`
            copy.style.top = `${(y / height) * 100}%`
        })
    }, [])

    const onExpire = useEffectEvent(() => fetchState().then(onState))

    // The server owns the clock: ask it for the next question when this one expires.
    useEffect(() => {
        const timeout = setTimeout(onExpire, state.expiresIn)
        return () => clearTimeout(timeout)
    }, [state])

    return (
        <div className={['scene', ...eventClasses].join(' ')} id="scene2" ref={sceneRef}>
            {/* Copies first, so the main flower is drawn over them */}
            {Array.from({ length: EYE_COPIES }, (_, i) => (
                <img
                    key={i}
                    ref={(copy) => {
                        copyRefs.current[i] = copy
                    }}
                    className="eye-copy"
                    src="/img/scene2/flowereye.png"
                    alt=""
                />
            ))}
            <img id="eye-flower" ref={flowerRef} src="/img/scene2/flowereye.png" alt="" />
            <Board
                key={state.question.id}
                question={state.question}
                onSubmit={(answer) => submitAnswer(answer).then(onState)}
            />
            <Popups enabled={activeEvents.includes('popups')} />
            <Foxy enabled={activeEvents.includes('foxy')} />
            <div className="bottom-float bottom-left">
                {shapes.slice(0, half).map((lit, i) => (
                    <Circle key={i} lit={lit} />
                ))}
            </div>
            <div className="bottom-float bottom-right">
                {shapes.slice(half).map((lit, i) => (
                    <Circle key={i} lit={lit} />
                ))}
            </div>
        </div>
    )
}

function Circle({ lit }: { lit: boolean }) {
    const randomStyle = useRandomStyle()
    return (
        <img src="/img/scene2/flower.png" className={lit ? 'lit' : undefined} style={randomStyle} />
    )
}

type BoardProps = {
    question: PublicQuestion
    onSubmit: (answer: string) => void
}

/** Remounted per question (see key above): 3 new random slots, empty input. */
function Board({ question, onSubmit }: BoardProps) {
    const [[questionSlot, inputSlot, buttonSlot]] = useState(() => pickSlots(3))

    return (
        <>
            <Question question={question.question} slot={questionSlot} />
            <Input inputSlot={inputSlot} buttonSlot={buttonSlot} onSubmit={onSubmit} />
        </>
    )
}

export default Scene2
