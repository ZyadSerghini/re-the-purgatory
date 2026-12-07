import { useState } from 'react'
import type { PublicQuestion } from '../../../shared/types.ts'
import { freeSlots, pickSlots, type Slot } from './slots.ts'
import Placed from './Placed.tsx'

const KINDS = ['question', 'input', 'submit'] as const
type Kind = (typeof KINDS)[number]

// Small eye flowers for the buds event sit in any of the 8 spots.
type Placement = {
    kind: Kind | 'bud'
    slot: Slot
    extra?: 'clone' | 'bud'
    rotate: boolean
}

/**
 * The originals in 3 random non-neighbour slots; `copies` extra copies of the elements (round
 * robin over the kinds) in the slots left free (a random few when there are more than fit); and
 * `buds` small eye flowers in any slots, so a bud can share a slot with an original or a copy.
 * Each element (original or copy) spins with chance `animate`; buds always do. (With the shake
 * event, every element shakes.)
 */
function placeElements(copies: number, buds: number, animate: number): Placement[] {
    const taken = pickSlots(KINDS.length)
    const originals = KINDS.map((kind, i) => ({ kind, slot: taken[i] }))
    const kinds = Array.from({ length: copies }, (_, i) => KINDS[i % KINDS.length]).sort(
        () => Math.random() - 0.5
    )
    const free = freeSlots(taken)
    const placedCopies = kinds
        .slice(0, free.length)
        .map((kind, i) => ({ kind, slot: free[i], extra: 'clone' as const }))
    const elements = [...originals, ...placedCopies].map((placement) => ({
        ...placement,
        rotate: Math.random() < animate,
    }))
    const placedBuds = freeSlots([])
        .slice(0, buds)
        .map((slot) => ({
            kind: 'bud' as const,
            slot,
            extra: 'bud' as const,
            rotate: true,
        }))
    return [...elements, ...placedBuds]
}

type BoardProps = {
    question: PublicQuestion
    onSubmit: (answer: string) => void
    /** Extra copies of the elements and buds for the current level (events.json `levels`). */
    copies: number
    buds: number
    /** Chance each element spins (animateChance in eventRules.ts). */
    animate: number
    /** The buds' image. */
    budSrc: string
}

/**
 * The elements for one question (remounted per question: new slots, empty input).
 * Clones and buds are always rendered but only shown by their events (events.css). Clones work
 * like the originals: every input shows the same text, and every Submit sends it.
 */
function Board({ question, onSubmit, copies, buds, animate, budSrc }: BoardProps) {
    const [placements] = useState(() => placeElements(copies, buds, animate))
    const [answer, setAnswer] = useState('')

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        const trimmed = answer.trim()
        if (!trimmed) return
        onSubmit(trimmed)
        setAnswer('')
    }

    function render({ kind, extra }: Placement) {
        if (kind === 'bud') {
            return <img className="element bud-flower" src={budSrc} alt="" />
        }
        if (kind === 'question') {
            return (
                <p
                    className="element question"
                    // Questions come from server/questions.ts and may contain <em> tags.
                    dangerouslySetInnerHTML={{ __html: question.question }}
                />
            )
        }
        // Inputs and buttons join the form through its id, wherever they sit.
        if (kind === 'input') {
            // Wrapped with its eye flower, so the events move both together.
            return (
                <span className="element answer-field">
                    <input
                        className="answer-input"
                        form="answer-form"
                        autoFocus={!extra}
                        autoComplete="off"
                        placeholder="Type your answer..."
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                    />
                    <img className="input-flower" src="/img/scene2/flowereye.png" alt="" />
                </span>
            )
        }
        return (
            <button className="element submit" form="answer-form" type="submit">
                <img className="submit-flower" src="/img/scene2/flowereye.png" alt="" />
                Submit
            </button>
        )
    }

    return (
        <>
            <form id="answer-form" onSubmit={handleSubmit} />
            {placements.map((placement, i) => (
                <Placed
                    key={i}
                    slot={placement.slot}
                    extra={placement.extra}
                    rotate={placement.rotate}
                >
                    {render(placement)}
                </Placed>
            ))}
        </>
    )
}

export default Board
