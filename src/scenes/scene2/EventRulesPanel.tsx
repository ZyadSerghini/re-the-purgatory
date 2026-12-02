import { useState } from 'react'
import rules from './events.json'
import { canOverlap, EVENT_DESCRIPTIONS, EVENTS, isPair, type Pair } from './eventRules.ts'
import { saveEventRules } from '../../api.ts'
import './eventRulesPanel.css'

// Which parts of the panel are open. Kept in sessionStorage because every save rewrites
// events.json, which makes the dev server reload the panel.
const UI_KEY = 'event-rules-ui'
type Ui = { open: boolean; rows: string[] }

function loadUi(): Ui {
    return JSON.parse(sessionStorage.getItem(UI_KEY) ?? '{"open":false,"rows":[]}')
}

/**
 * Dev-only panel (loaded only by the dev server, see Scene2.tsx): for each event, the events it
 * can overlap with, as chips to toggle. Rules are mutual, and every change is saved to
 * events.json.
 */
function EventRulesPanel() {
    const [incompatible, setIncompatible] = useState(rules.incompatible as Pair[])
    const [ui, setUi] = useState(loadUi)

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

    function save(next: Pair[]) {
        setIncompatible(next)
        saveEventRules(next)
    }

    const withoutPair = (a: string, b: string) => incompatible.filter((p) => !isPair(p, a, b))

    const toggle = (a: string, b: string) =>
        save(canOverlap(incompatible, a, b) ? [...withoutPair(a, b), [a, b]] : withoutPair(a, b))

    /** `a` overlaps with every other event (true) or none (false). */
    function setAll(a: string, overlap: boolean) {
        const others = incompatible.filter((pair) => !pair.includes(a))
        const blocked = EVENTS.filter((b) => b !== a).map((b): Pair => [a, b])
        save(overlap ? others : [...others, ...blocked])
    }

    if (!ui.open) {
        return (
            <button
                type="button"
                className="event-rules-open"
                onClick={() => updateUi({ ...ui, open: true })}
            >
                Event rules
            </button>
        )
    }

    return (
        <div className="event-rules">
            <button
                type="button"
                className="event-rules-title"
                onClick={() => updateUi({ ...ui, open: false })}
            >
                ▾ Event rules
            </button>
            <p className="event-rules-hint">
                Green: can run at the same time. Red: can't (the one listed first in ACTIVE_EVENTS
                wins).
            </p>
            {EVENTS.map((a) => {
                const others = EVENTS.filter((b) => b !== a)
                const allowed = others.filter((b) => canOverlap(incompatible, a, b))
                const open = ui.rows.includes(a)
                return (
                    <section key={a} className="event-rules-row">
                        <button
                            type="button"
                            className="event-rules-row-header"
                            onClick={() => toggleRow(a)}
                        >
                            <span>
                                {open ? '▾' : '▸'} <b>{a}</b>
                                <span className="event-rules-description">
                                    {EVENT_DESCRIPTIONS[a]}
                                </span>
                            </span>
                            <span className="event-rules-count">
                                {allowed.length}/{others.length}
                            </span>
                        </button>
                        {open && (
                            <div className="event-rules-body">
                                <div className="event-rules-chips">
                                    {others.map((b) => {
                                        const on = canOverlap(incompatible, a, b)
                                        return (
                                            <button
                                                key={b}
                                                type="button"
                                                className={on ? 'chip on' : 'chip off'}
                                                aria-pressed={on}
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
    )
}

export default EventRulesPanel
