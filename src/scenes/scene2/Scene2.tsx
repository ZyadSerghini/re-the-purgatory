import { Suspense, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { GameState, QuizState } from '../../../shared/types.ts'
import { fetchState, submitAnswer } from '../../api.ts'
import { useRandomStyle } from './randomStyle.ts'
import Board from './Board.tsx'
import Popups from './Popups.tsx'
import Foxy from './Foxy.tsx'
import Jumpscare from './Jumpscare.tsx'
import Flash from './Flash.tsx'
import QuestionSwitch from './QuestionSwitch.tsx'
import Reverse from './Reverse.tsx'
import { useTransition } from './Transition.tsx'
import Cursor from './Cursor.tsx'
import { TrollHands, TrollText } from './Troll.tsx'
import { TROLL_FACE } from './troll.ts'
import { ACTIVE_EVENTS, compatibleEvents } from './eventRules.ts'
import { ModMenu } from './modMenu.ts'
import './scene2.css'
import './events.css'

// How many extra eye flowers the eyes event shows.
const EYE_COPIES = 4

// Dev-only: ?events=a,b turns on exactly those events instead of the mod menu's switches
// (?events= turns them all off).
const eventsParam = import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get('events')
    : null
const requestedEvents = (eventsParam === null ? ACTIVE_EVENTS : eventsParam.split(',')).filter(
    Boolean
)
// Events that can't overlap (events.json) are dropped: the first one requested wins.
const activeEvents = compatibleEvents(requestedEvents)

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
    // How many times the mod menu fired each one-shot event (events.json `oneShot`).
    const [fired, setFired] = useState<Record<string, number>>({})
    const fire = (name: string) =>
        setFired((counts) => ({ ...counts, [name]: (counts[name] ?? 0) + 1 }))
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

    const troll = activeEvents.includes('troll')
    // The side score flowers: eye flowers with the circles event, troll faces if troll is on too.
    const circleSrc = activeEvents.includes('circles')
        ? troll
            ? TROLL_FACE
            : '/img/scene2/flowereye.png'
        : '/img/scene2/flower.png'

    const transition = useTransition()

    const onExpire = useEffectEvent(() =>
        fetchState().then((next) => {
            transition.start()
            onState(next)
        })
    )

    // The server owns the clock: ask it for the next question when this one expires.
    useEffect(() => {
        const timeout = setTimeout(onExpire, state.expiresIn)
        return () => clearTimeout(timeout)
    }, [state])

    return (
        <>
            <div className={['scene', ...eventClasses].join(' ')} id="scene2" ref={sceneRef}>
                {/* Heat-haze distortion for the unearned side flowers (scene2.css): noise that
                    keeps changing, used to push the image's pixels around. */}
                <svg className="svg-filters" aria-hidden="true">
                    <filter id="scene2-mirage">
                        <feTurbulence type="fractalNoise" baseFrequency="0.02 0.08" numOctaves="2">
                            <animate
                                attributeName="baseFrequency"
                                dur="3s"
                                values="0.02 0.06; 0.03 0.11; 0.02 0.06"
                                repeatCount="indefinite"
                            />
                        </feTurbulence>
                        <feDisplacementMap in="SourceGraphic" scale="8" />
                    </filter>
                </svg>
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
                <img
                    id="eye-flower"
                    ref={flowerRef}
                    src={troll ? TROLL_FACE : '/img/scene2/flowereye.png'}
                    alt=""
                />
                {troll && <TrollHands key={`troll-hands-${state.question.id}`} />}
                {/* Holds the elements; the petals event turns it like a wheel. Outside Board, so the
                turning carries on across questions. */}
                <div className="petals">
                    <Board
                        key={state.question.id}
                        question={state.question}
                        onSubmit={(answer) =>
                            submitAnswer(answer).then((next) => {
                                if (next.scene !== 'end' && next.score > state.score) {
                                    transition.start()
                                }
                                onState(next)
                            })
                        }
                    />
                    {troll && (
                        <TrollText
                            key={`troll-text-${state.question.id}`}
                            expiresIn={state.expiresIn}
                        />
                    )}
                </div>
                <Popups enabled={activeEvents.includes('popups')} trigger={fired.popups ?? 0} />
                <Foxy enabled={activeEvents.includes('foxy')} trigger={fired.foxy ?? 0} />
                <Jumpscare
                    enabled={activeEvents.includes('jumpscare')}
                    trigger={fired.jumpscare ?? 0}
                />
                <Flash enabled={activeEvents.includes('flash')} trigger={fired.flash ?? 0} />
                <Reverse enabled={activeEvents.includes('reverse')} sceneRef={sceneRef} />
                <QuestionSwitch
                    enabled={activeEvents.includes('switch')}
                    trigger={fired.switch ?? 0}
                    sceneRef={sceneRef}
                    onState={onState}
                />
                {transition.overlay}
                <div className="bottom-float bottom-left">
                    {shapes.slice(0, half).map((lit, i) => (
                        <Circle key={i} lit={lit} src={circleSrc} />
                    ))}
                </div>
                <div className="bottom-float bottom-right">
                    {shapes.slice(half).map((lit, i) => (
                        <Circle key={i} lit={lit} src={circleSrc} />
                    ))}
                </div>
            </div>
            {/* Outside #scene2, so they don't fade in, turn or shake with the scene. */}
            <Cursor />
            {ModMenu && (
                <Suspense>
                    <ModMenu onFire={fire} />
                </Suspense>
            )}
        </>
    )
}

function Circle({ lit, src }: { lit: boolean; src: string }) {
    const randomStyle = useRandomStyle()
    return <img src={src} className={lit ? 'lit' : undefined} style={randomStyle} />
}

export default Scene2
