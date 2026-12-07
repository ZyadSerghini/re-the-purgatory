import { useEffect, useState } from 'react'
import type { GameState } from '../../../shared/types.ts'
import { canOverlap, isPair, keepCompatible, type Pair } from './overlap.ts'
import {
    fetchAnswer,
    fetchEventRules,
    fetchPenalties,
    openPenalty,
    fetchQuestionTime,
    saveEventRules,
    saveQuestionTime,
} from '../../api.ts'
import { REAL_MODE, setRealMode } from './eventMode.ts'
import './eventRulesPanel.css'

// Which parts of the panel are open, kept in sessionStorage so they survive page reloads.
const UI_KEY = 'event-rules-ui'
type Ui = { open: boolean; rows: string[] }

function loadUi(): Ui {
    return JSON.parse(sessionStorage.getItem(UI_KEY) ?? '{"open":false,"rows":[]}')
}

// Whether the current answer shows at the top of the screen, kept in localStorage.
const SHOW_ANSWER_KEY = 'show-answer'

// While the URL has ?events=, it decides which events run instead of the switches.
const urlOverride = new URLSearchParams(window.location.search).has('events')

/**
 * Dev-only mod menu (loaded only by the dev server, see modMenu.ts): for each event, a switch to
 * turn it on (or, for the one-shot events, a button that fires it right away through `onFire`),
 * and the events it can overlap with as chips to toggle. Overlap rules are mutual. Every change
 * is saved to events.json. The rules are fetched from the dev server rather than imported, so
 * saving doesn't make the dev server rebuild the menu (see overlap.ts).
 */
function EventRulesPanel({
    onFire,
    onState,
    questionId,
    penaltyOpen,
}: {
    onFire: (name: string) => void
    onState: (state: GameState) => void
    questionId: number
    /** A penalty pop-up is open: its answer shows instead. */
    penaltyOpen: boolean
}) {
    const [descriptions, setDescriptions] = useState<Record<string, string> | null>(null)
    const [oneShot, setOneShot] = useState<string[]>([])
    const [active, setActive] = useState<string[]>([])
    const [incompatible, setIncompatible] = useState<Pair[]>([])
    // Seconds each question stays (the dev server's timer), as typed.
    const [questionTime, setQuestionTime] = useState('')
    const [ui, setUi] = useState(loadUi)
    const [showAnswer, setShowAnswer] = useState(
        () => localStorage.getItem(SHOW_ANSWER_KEY) === 'on'
    )
    const [answer, setAnswer] = useState('')
    const [penalties, setPenalties] = useState<{ at: number | 'last'; kind: string }[]>([])

    useEffect(() => {
        if (showAnswer) fetchAnswer().then((res) => setAnswer(res.answer))
    }, [showAnswer, questionId, penaltyOpen])

    useEffect(() => {
        fetchQuestionTime().then(({ seconds }) => setQuestionTime(String(seconds)))
        fetchPenalties().then(setPenalties)
        fetchEventRules().then((rules) => {
            setDescriptions(rules.events)
            setOneShot(rules.oneShot)
            setActive(rules.active)
            setIncompatible(rules.incompatible)
        })
    }, [])

    const events = Object.keys(descriptions ?? {})
    // The events actually running: switched on and not beaten by an earlier incompatible one.
    const running = keepCompatible(active, incompatible)

    function updateUi(next: Ui) {
        setUi(next)
        sessionStorage.setItem(UI_KEY, JSON.stringify(next))
    }

    const toggleRow = (name: string) =>
        updateUi({
            ...ui,
            rows: ui.rows.includes(name)
                ? ui.rows.filter((row) => row !== name)
                : [...ui.rows, name],
        })

    function save(next: { active?: string[]; incompatible?: Pair[] }) {
        const saved = { active, incompatible, ...next }
        setActive(saved.active)
        setIncompatible(saved.incompatible)
        saveEventRules(saved)
    }

    /** Turning an event on adds it last, so events already on win its conflicts. */
    const switchEvent = (name: string) =>
        save({
            active: active.includes(name)
                ? active.filter((other) => other !== name)
                : [...active, name],
        })

    const withoutPair = (a: string, b: string) => incompatible.filter((p) => !isPair(p, a, b))

    const toggle = (a: string, b: string) =>
        save({
            incompatible: canOverlap(incompatible, a, b)
                ? [...withoutPair(a, b), [a, b]]
                : withoutPair(a, b),
        })

    /** `a` overlaps with every other event (true) or none (false). */
    function setAll(a: string, overlap: boolean) {
        const others = incompatible.filter((pair) => !pair.includes(a))
        const blocked = events.filter((b) => b !== a).map((b): Pair => [a, b])
        save({ incompatible: overlap ? others : [...others, ...blocked] })
    }

    // Click to copy; the text is also selected whole on click.
    const answerBar = showAnswer && (
        <button
            type="button"
            className="event-rules-answer"
            title="Click to copy"
            onClick={() => navigator.clipboard.writeText(answer)}
        >
            {answer}
        </button>
    )

    if (!descriptions) return answerBar || null

    if (!ui.open) {
        return (
            <>
                {answerBar}
                <button
                    type="button"
                    className="event-rules-open"
                    onClick={() => updateUi({ ...ui, open: true })}
                >
                    Mod menu
                </button>
            </>
        )
    }

    return (
        <>
            {answerBar}
            <div className="event-rules">
                <button
                    type="button"
                    className="event-rules-title"
                    onClick={() => updateUi({ ...ui, open: false })}
                >
                    ▾ Mod menu
                </button>
                <label className="event-rules-time">
                    Question time (s), from the next question
                    <input
                        type="number"
                        min={1}
                        max={600}
                        value={questionTime}
                        onChange={(event) => {
                            setQuestionTime(event.target.value)
                            const seconds = Number(event.target.value)
                            if (seconds >= 1 && seconds <= 600) saveQuestionTime(seconds)
                        }}
                    />
                </label>
                <label className="event-rules-time">
                    Show answer (top of the screen, click to copy)
                    <input
                        type="checkbox"
                        checked={showAnswer}
                        onChange={(event) => {
                            setShowAnswer(event.target.checked)
                            localStorage.setItem(
                                SHOW_ANSWER_KEY,
                                event.target.checked ? 'on' : 'off'
                            )
                        }}
                    />
                </label>
                <p className="event-rules-hint">Penalty pop-ups: open one now.</p>
                <div className="event-rules-mode" role="group" aria-label="Penalty pop-ups">
                    {penalties.map(({ at, kind }, index) => (
                        <button
                            key={at}
                            type="button"
                            title={at === 'last' ? 'One point from winning' : `Level ${at}`}
                            onClick={() => openPenalty(index).then(onState)}
                        >
                            ▶ {kind}
                        </button>
                    ))}
                </div>
                <div className="event-rules-mode" role="group" aria-label="Mode">
                    <button
                        type="button"
                        aria-pressed={!REAL_MODE}
                        onClick={() => REAL_MODE && setRealMode(false)}
                    >
                        Test: switches
                    </button>
                    <button
                        type="button"
                        aria-pressed={REAL_MODE}
                        onClick={() => !REAL_MODE && setRealMode(true)}
                    >
                        Real: odds
                    </button>
                </div>
                {REAL_MODE && (
                    <p className="event-rules-warning">
                        Real mode, as in production: the switches are ignored and each auto event
                        (events.json `auto`) rolls its odds on every right answer. ▶ still fires.
                    </p>
                )}
                <p className="event-rules-hint">
                    Switch: event on or off. ▶: fires a one-shot event now. Chips: green can run at
                    the same time, red can't (the one turned on first wins).
                </p>
                <button
                    type="button"
                    className="event-rules-all-off"
                    disabled={active.length === 0}
                    onClick={() => save({ active: [] })}
                >
                    Turn all events off
                </button>
                {urlOverride && (
                    <p className="event-rules-warning">
                        The URL's ?events= decides which events run; the switches apply without it.
                    </p>
                )}
                {events.map((a) => {
                    const others = events.filter((b) => b !== a)
                    const allowed = others.filter((b) => canOverlap(incompatible, a, b))
                    const open = ui.rows.includes(a)
                    const on = active.includes(a)
                    // Active events it can't run with: they lock its switch while it's off, and its
                    // fire button.
                    const conflicts = active.filter(
                        (b) => b !== a && !canOverlap(incompatible, a, b)
                    )
                    const locked = !on && conflicts.length > 0
                    const fires = oneShot.includes(a)
                    return (
                        <section key={a} className="event-rules-row">
                            <div className="event-rules-row-top">
                                {fires ? (
                                    <button
                                        type="button"
                                        aria-label={`Fire ${a}`}
                                        className="fire"
                                        disabled={locked}
                                        onClick={() => onFire(a)}
                                    >
                                        ▶
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={on}
                                        aria-label={`Turn ${a} ${on ? 'off' : 'on'}`}
                                        className={on ? 'switch on' : 'switch'}
                                        disabled={locked || REAL_MODE}
                                        onClick={() => switchEvent(a)}
                                    />
                                )}
                                <button
                                    type="button"
                                    className="event-rules-row-header"
                                    onClick={() => toggleRow(a)}
                                >
                                    <span>
                                        {open ? '▾' : '▸'} <b>{a}</b>
                                        <span className="event-rules-description">
                                            {descriptions[a]}
                                        </span>
                                        {conflicts.length > 0 && (
                                            <span className="event-rules-conflict">
                                                Incompatible events active: {conflicts.join(', ')}
                                                {on &&
                                                    !running.includes(a) &&
                                                    ' (so this one is not running)'}
                                            </span>
                                        )}
                                    </span>
                                    <span className="event-rules-count">
                                        {allowed.length}/{others.length}
                                    </span>
                                </button>
                            </div>
                            {open && (
                                <div className="event-rules-body">
                                    <div className="event-rules-chips">
                                        {others.map((b) => {
                                            const allowedHere = canOverlap(incompatible, a, b)
                                            return (
                                                <button
                                                    key={b}
                                                    type="button"
                                                    className={allowedHere ? 'chip on' : 'chip off'}
                                                    aria-pressed={allowedHere}
                                                    onClick={() => toggle(a, b)}
                                                >
                                                    {b}
                                                </button>
                                            )
                                        })}
                                    </div>
                                    <div className="event-rules-buttons">
                                        <button type="button" onClick={() => setAll(a, false)}>
                                            No events
                                        </button>
                                        <button type="button" onClick={() => setAll(a, true)}>
                                            All events
                                        </button>
                                    </div>
                                </div>
                            )}
                        </section>
                    )
                })}
            </div>
        </>
    )
}

export default EventRulesPanel
