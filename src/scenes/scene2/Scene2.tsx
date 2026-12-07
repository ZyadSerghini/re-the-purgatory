import {
    Suspense,
    useEffect,
    useEffectEvent,
    useLayoutEffect,
    useRef,
    useState,
    type CSSProperties,
} from 'react'
import type { GameState, QuizState } from '../../../shared/types.ts'
import { fetchState, startTroll, submitAnswer } from '../../api.ts'
import { useRandomStyle } from './randomStyle.ts'
import Board from './Board.tsx'
import Popups from './Popups.tsx'
import Foxy from './Foxy.tsx'
import Jumpscare from './Jumpscare.tsx'
import Flash from './Flash.tsx'
import QuestionSwitch from './QuestionSwitch.tsx'
import Reverse from './Reverse.tsx'
import PenaltyPopup, { LoserPopup } from './PenaltyPopup.tsx'
import { useTransition } from './Transition.tsx'
import { changeBackground } from './background.ts'
import Cursor from './Cursor.tsx'
import { TrollHands, TrollText } from './Troll.tsx'
import { TROLL_FACE, TROLL_SPIN, TROLL_STAGE, TROLL_SWAP } from './troll.ts'
import {
    ACTIVE_EVENTS,
    AUTO,
    ALWAYS,
    LEVELS,
    MID_QUESTION,
    animateChance,
    autoChance,
    compatibleEvents,
    levelOf,
    switchCount,
} from './eventRules.ts'
import { ModMenu } from './modMenu.ts'
import { REAL_MODE } from './eventMode.ts'
import { fadeOutSong, playSong } from './music.ts'
import './scene2.css'
import './events.css'

// From this level (right answers in scene 2, lost points included) on, every transition also
// swaps the background.
const BACKGROUND_FROM = 3

// How often a pop-up opens while the popups event is switched on, and while swarm lasts (faster
// from level SWARM_FAST_FROM).
const POPUP_MS = 4000
const SWARM_POPUP_MS = 1000
const SWARM_FAST_POPUP_MS = 400
const SWARM_FAST_FROM = 10

// Below this level, troll and reverse can't run together.
const TROLL_REVERSE_FROM = 10

// From this level, troll turns the side score flowers into troll faces.
const TROLL_CIRCLES_FROM = 15

// How long the song takes to fade out once the scene is won.
const SONG_FADE_MS = 3000

// How many extra eye flowers the eyes event shows.
const EYE_COPIES = 8
// From level EYE_TILT_FROM, each eye copy is turned at its own random angle: up to EYE_TILT_STEP
// degrees either way at that level, EYE_TILT_STEP more each level after, up to 180.
const EYE_TILT_FROM = 10
const EYE_TILT_STEP = 12

// Dev-only: ?events=a,b turns on exactly those events instead of the mod menu's switches
// (?events= turns them all off).
const eventsParam = import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get('events')
    : null
const requestedEvents = (eventsParam === null ? ACTIVE_EVENTS : eventsParam.split(',')).filter(
    Boolean
)
// Events that can't overlap (events.json) are dropped: the first one requested wins. None in
// real mode (eventMode.ts), where only the auto events run.
const activeEvents = REAL_MODE ? [] : compatibleEvents(requestedEvents)

// In production the server rolls troll (server/api.ts rollTroll), since it holds the question.
const SERVER_TROLL = !import.meta.env.DEV

/** Whether an event can come up by itself: in real mode every auto event, else the ones on. */
const rolls = (name: string) =>
    REAL_MODE
        ? Object.hasOwn(AUTO.events, name) && !(SERVER_TROLL && name === 'troll')
        : activeEvents.includes(name)

/**
 * Whether two events can't run together: events.json `incompatible`, and troll with reverse below
 * TROLL_REVERSE_FROM.
 */
const clashes = (a: string, b: string, score: number) =>
    !compatibleEvents([a, b]).includes(b) ||
    (score < TROLL_REVERSE_FROM && [a, b].sort().join() === 'reverse,troll')

// Switched on, reverse and troll only come up by themselves for a few questions at a time (left
// below) instead of staying on.
const TIMED_EVENTS = ['reverse', 'troll', 'swarm']
const switchedOn = activeEvents.filter((name) => !TIMED_EVENTS.includes(name))

/** A score column of `count` flowers: their size shrinks so they all fit (scene2.css). */
const columnStyle = (count: number) => ({ '--count': count }) as CSSProperties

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
    // Questions left for each event that lasts some questions (events.json `questions`). It counts
    // down as each new question comes up. The question that starts an event has already come up
    // by the time it's set, so it counts as the first one.
    const [left, setLeft] = useState<Record<string, number>>({})
    const reverseOn = (left.reverse ?? 0) > 0
    const troll = (left.troll ?? 0) > 0
    const swarm = (left.swarm ?? 0) > 0
    // Pop-ups swarm as in the swarm event around the spam challenge (PenaltyPopup.tsx) too.
    const crowd = swarm || state.penalty?.kind === 'spam'
    const timedOn = Object.keys(left).filter((name) => left[name] > 0)
    // The events running now. The ones lasting a few questions come first, so they win conflicts
    // (events.json `incompatible`) against those always on: troll hides the clones while it lasts.
    const always = REAL_MODE
        ? Object.keys(ALWAYS).filter((name) => state.level >= ALWAYS[name])
        : []
    const running = compatibleEvents([...timedOn, ...switchedOn, ...always])
    // Questions shown so far, and the question count when each timed event last came up.
    const asked = useRef(0)
    const lastAsked = useRef<Record<string, number>>({})
    useEffect(() => {
        asked.current += 1
        setLeft((counts) =>
            Object.fromEntries(
                Object.entries(counts).map(([name, n]) => [name, Math.max(0, n - 1)])
            )
        )
    }, [state.question.id])
    // Points the last failed penalty pop-up took (the score dropped as it closed), shown by the
    // loser pop-up until it closes (0: none).
    const [lostPoints, setLostPoints] = useState(0)
    const [previous, setPrevious] = useState(state)
    if (state !== previous) {
        if (previous.penalty && !state.penalty && state.score < previous.score) {
            setLostPoints(previous.score - state.score)
        }
        setPrevious(state)
    }
    // How many switches the next switch round does (switchCount, from the score it fired at).
    const [switchTimes, setSwitchTimes] = useState(1)
    const fire = (name: string, switches = switchCount(state.level)) => {
        if (name === 'switch') setSwitchTimes(switches)
        setFired((counts) => ({ ...counts, [name]: (counts[name] ?? 0) + 1 }))
    }
    // How far the session has got: the escalation level (events.json `levels`), from the right
    // answers, so points lost to penalty pop-ups don't calm the events down.
    const level = levelOf(state.level)
    const copyRefs = useRef<(HTMLImageElement | null)[]>([])
    // Each copy's share of the tilt, from -1 to 1.
    const [eyeTilts] = useState(() =>
        Array.from({ length: EYE_COPIES }, () => Math.random() * 2 - 1)
    )
    const eyeTilt =
        state.level < EYE_TILT_FROM
            ? 0
            : Math.min(180, (state.level - EYE_TILT_FROM + 1) * EYE_TILT_STEP)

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

    // From the stage on (troll.json), the face replaces the eye flower and everything vibrates;
    // from the spin level, the face also turns.
    const face = troll && state.level >= TROLL_STAGE.from
    const spin = face && state.level >= TROLL_SPIN.from
    // When each auto event last came up, for its cooldown.
    const lastAuto = useRef<Record<string, number>>({})
    // Each new question (right answer or timer run out) rolls every auto event that can come up
    // (rolls), so they come up by themselves more often as the score grows.
    // Not the always-on events, which make way instead.
    const blocking = () => [...activeEvents, ...timedOn]
    /**
     * Rolls one auto event and starts it if it comes up (and may: switched on or real mode, level,
     * cooldowns, nothing running that it can't overlap with). Returns whether it started.
     */
    const rollAuto = (name: string, score: number, running: string[]) => {
        const { from, cooldown = 0, cooldownQuestions = 0, odds } = AUTO.events[name]
        if (!rolls(name) || score < from) return false
        if (Date.now() - (lastAuto.current[name] ?? -Infinity) < cooldown * 1000) return false
        if (asked.current - (lastAsked.current[name] ?? -Infinity) < cooldownQuestions) return false
        // Not alongside an event it can't run with. Except troll, which wins: it ends those
        // instead (startAuto).
        const others = running.filter((other) => other !== name)
        if (name !== 'troll' && others.some((other) => clashes(other, name, score))) return false
        if (Math.random() >= autoChance(score, odds)) return false
        startAuto(name, score)
        return true
    }
    /** Starts an auto event that came up. */
    const startAuto = (name: string, score: number) => {
        lastAuto.current[name] = Date.now()
        lastAsked.current[name] = asked.current
        const { questions } = AUTO.events[name]
        if (questions) {
            const [low, high] = questions
            const count = low + Math.floor(Math.random() * (high - low + 1))
            setLeft((counts) => {
                const next = { ...counts, [name]: count }
                if (name === 'troll') {
                    for (const other of Object.keys(counts)) {
                        if (clashes('troll', other, score)) next[other] = 0
                    }
                }
                return next
            })
            if (name === 'troll' && !SERVER_TROLL) startTroll().then(onState)
        } else {
            fire(name, switchCount(score))
        }
    }
    /** Rolls the auto events for a new question; `troll`: the server's troll (SERVER_TROLL). */
    const autoFire = (score: number, troll: boolean) => {
        const running = blocking()
        if (SERVER_TROLL && troll) {
            startAuto('troll', score)
            running.push('troll')
        }
        // Troll first, so it keeps out the events it can't run with rather than the reverse.
        const names = Object.keys(AUTO.events)
            .filter((name) => AUTO.events[name].newQuestion !== false)
            .sort((a, b) => +(b === 'troll') - +(a === 'troll'))
        for (const name of names) {
            // Also keeps out the later ones it can't run with, in this same roll.
            if (rollAuto(name, score, running)) running.push(name)
        }
    }

    // Events marked `midQuestion` (events.json `auto`) also roll once per question, at a random
    // moment of its timer (between MID_QUESTION of the way through), unless a penalty pop-up is
    // open.
    const onMidQuestion = useEffectEvent((name: string) => {
        if (!state.penalty) rollAuto(name, state.level, blocking())
    })
    useEffect(() => {
        const [early, late] = MID_QUESTION
        const timeouts = Object.entries(AUTO.events)
            .filter(([name, { midQuestion }]) => midQuestion && !(REAL_MODE && name === 'switch'))
            .map(([name]) => {
                const at = state.expiresIn * (early + Math.random() * (late - early))
                return setTimeout(() => onMidQuestion(name), at)
            })
        return () => timeouts.forEach(clearTimeout)
        // Once per question: a fresh state for the same question (e.g. after a penalty) keeps it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.question.id])
    // In real mode the server rolls switch instead (server/api.ts planSwitch), since it swaps
    // questions: it goes off when the server says, unless an event it can't run with is on.
    const onSwitch = useEffectEvent((times: number) => {
        if (blocking().every((other) => compatibleEvents([other, 'switch']).includes('switch'))) {
            fire('switch', times)
        }
    })
    useEffect(() => {
        if (!REAL_MODE || !state.switch) return
        const timeout = setTimeout(onSwitch, state.switch.in, state.switch.times)
        return () => clearTimeout(timeout)
        // Once per question, and again when a penalty pop-up closes (its time starts over).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.question.id, state.penalty === undefined])
    // The side score flowers: eye flowers with the circles event, troll faces if troll is on too
    // (from TROLL_CIRCLES_FROM).
    const circleSrc = running.includes('circles')
        ? troll && state.level >= TROLL_CIRCLES_FROM
            ? TROLL_FACE
            : '/img/scene2/flowereye.png'
        : '/img/scene2/flower.webp'

    const transition = useTransition()

    // Already playing when coming from scene 1's outro; after a reload, starts here.
    useEffect(playSong, [])

    const onExpire = useEffectEvent(() =>
        fetchState().then((next) => {
            // Auto events also roll when the timer runs out, not only on a right answer.
            transition.start(() => {
                if (next.scene !== 'end') autoFire(next.level, next.troll)
            })
            // Swapped while the GIF covers the scene.
            if (next.scene !== 'end' && next.level >= BACKGROUND_FROM) {
                changeBackground(sceneRef.current!)
            }
            onState(next)
        })
    )

    // The server owns the clock: ask it for the next question when this one expires. Paused
    // while a penalty pop-up is open; when that one runs out, the server takes its points.
    useEffect(() => {
        if (state.penalty) {
            const timeout = setTimeout(() => fetchState().then(onState), state.penalty.expiresIn)
            return () => clearTimeout(timeout)
        }
        const timeout = setTimeout(onExpire, state.expiresIn)
        return () => clearTimeout(timeout)
    }, [state, onState])

    return (
        <>
            <div
                className={['scene', ...running.map((name) => `event-${name}`)].join(' ')}
                id="scene2"
                ref={sceneRef}
            >
                {/* Heat-haze distortion for the unearned side flowers (scene2.css): noise that
                    keeps changing, used to push the image's pixels around. */}
                <svg className="svg-filters" aria-hidden="true">
                    {/* Room around the image, so the stronger push isn't cut off at its edges. */}
                    <filter id="scene2-mirage" x="-25%" y="-25%" width="150%" height="150%">
                        <feTurbulence type="fractalNoise" baseFrequency="0.02 0.08" numOctaves="2">
                            <animate
                                attributeName="baseFrequency"
                                dur="1.5s"
                                values="0.02 0.06; 0.04 0.14; 0.02 0.06"
                                repeatCount="indefinite"
                            />
                        </feTurbulence>
                        <feDisplacementMap in="SourceGraphic" scale="24" />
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
                        style={{
                            display: i < LEVELS.eyes[level] ? undefined : 'none',
                            rotate: `${eyeTilts[i] * eyeTilt}deg`,
                        }}
                    />
                ))}
                <img
                    id="eye-flower"
                    ref={flowerRef}
                    className={
                        [face && 'vibrate', spin && 'spin'].filter(Boolean).join(' ') || undefined
                    }
                    src={face ? TROLL_FACE : '/img/scene2/flowereye.png'}
                    alt=""
                />
                {troll && (
                    <TrollHands
                        key={`troll-hands-${state.question.id}`}
                        stage={face}
                        swap={state.level >= TROLL_SWAP.from}
                    />
                )}
                {/* Holds the elements; the petals event turns it like a wheel. Outside Board, so the
                turning carries on across questions. */}
                <div className="petals">
                    <Board
                        key={state.question.id}
                        question={state.question}
                        copies={LEVELS.copies[level]}
                        buds={LEVELS.buds[level]}
                        animate={animateChance(state.level)}
                        // Troll faces while troll is on.
                        budSrc={troll ? TROLL_FACE : '/img/scene2/flowereye.png'}
                        onSubmit={(answer) =>
                            submitAnswer(answer).then((next) => {
                                if (next.scene === 'end') fadeOutSong(SONG_FADE_MS)
                                if (next.scene !== 'end' && next.level > state.level) {
                                    // No auto events with a penalty pop-up (shown at once,
                                    // over the transition).
                                    transition.start(() => {
                                        if (!next.penalty) autoFire(next.level, next.troll)
                                    })
                                    // Swapped while the GIF covers the scene.
                                    if (next.level >= BACKGROUND_FROM) {
                                        changeBackground(sceneRef.current!)
                                    }
                                }
                                onState(next)
                            })
                        }
                    />
                    {troll && (
                        <TrollText
                            // Restarted with each state: the server owns the countdown.
                            key={`troll-text-${state.question.id}-${state.expiresIn}`}
                            expiresIn={state.expiresIn}
                        />
                    )}
                </div>
                {/* Troll fills the screen with pop-ups, faster than the popups event. */}
                <Popups
                    enabled={activeEvents.includes('popups') || crowd}
                    intervalMs={
                        !crowd
                            ? POPUP_MS
                            : state.level >= SWARM_FAST_FROM
                              ? SWARM_FAST_POPUP_MS
                              : SWARM_POPUP_MS
                    }
                    swarm={crowd}
                    trigger={fired.popups ?? 0}
                />
                <Foxy
                    enabled={rolls('foxy')}
                    trigger={fired.foxy ?? 0}
                    loop={state.penalty?.kind === 'spam'}
                />
                <Jumpscare trigger={fired.jumpscare ?? 0} />
                <Flash enabled={rolls('flash')} trigger={fired.flash ?? 0} />
                <Reverse enabled={reverseOn} sceneRef={sceneRef} score={state.level} />
                <QuestionSwitch
                    trigger={fired.switch ?? 0}
                    times={switchTimes}
                    sceneRef={sceneRef}
                    onState={onState}
                />
                {state.penalty && <PenaltyPopup penalty={state.penalty} onState={onState} />}
                {lostPoints > 0 && (
                    <LoserPopup points={lostPoints} onClose={() => setLostPoints(0)} />
                )}
                {transition.overlay}
                <div className="bottom-float bottom-left" style={columnStyle(half)}>
                    {shapes.slice(0, half).map((lit, i) => (
                        <Circle key={i} lit={lit} src={circleSrc} />
                    ))}
                </div>
                <div
                    className="bottom-float bottom-right"
                    style={columnStyle(shapes.length - half)}
                >
                    {shapes.slice(half).map((lit, i) => (
                        <Circle key={i} lit={lit} src={circleSrc} />
                    ))}
                </div>
            </div>
            {/* Outside #scene2, so they don't fade in, turn or shake with the scene. */}
            <Cursor score={state.level} />
            {ModMenu && (
                <Suspense>
                    <ModMenu
                        onFire={fire}
                        onState={onState}
                        questionId={state.question.id}
                        penaltyOpen={!!state.penalty}
                    />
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
