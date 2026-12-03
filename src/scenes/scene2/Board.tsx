import { useState } from 'react'
import type { PublicQuestion } from '../../../shared/types.ts'
import { freeSlots, pickSlots, type Slot } from './slots.ts'
import Placed from './Placed.tsx'

const KINDS = ['question', 'input', 'submit'] as const
type Kind = (typeof KINDS)[number]

// How many copies of each element the clones event adds.
const CLONES: Record<Kind, number> = { question: 1, input: 2, submit: 2 }

// How many small eye flowers the buds event adds, in any of the 8 spots (8 at most).
const BUDS = 8

type Placement = { kind: Kind | 'bud'; slot: Slot; extra?: 'clone' | 'bud' }

/**
 * The originals in 3 random non-neighbour slots; `clones[kind]` copies of each element in the
 * 5 slots left free (past 5 in total, a random 5 are kept); and `buds` small eye flowers in
 * any slots, so a bud can share a slot with an original or a clone.
 */
function placeElements(clones: Record<Kind, number>, buds: number): Placement[] {
    const taken = pickSlots(KINDS.length)
    const originals = KINDS.map((kind, i) => ({ kind, slot: taken[i] }))
    const copies = KINDS.flatMap((kind) => Array<Kind>(clones[kind]).fill(kind)).sort(
        () => Math.random() - 0.5
    )
    const free = freeSlots(taken)
    const placedCopies = copies
        .slice(0, free.length)
        .map((kind, i) => ({ kind, slot: free[i], extra: 'clone' as const }))
    const placedBuds = freeSlots([])
        .slice(0, buds)
        .map((slot) => ({ kind: 'bud' as const, slot, extra: 'bud' as const }))
    return [...originals, ...placedCopies, ...placedBuds]
}

type BoardProps = {
    question: PublicQuestion
    onSubmit: (answer: string) => void
}

/**
 * The elements for one question (remounted per question: new slots, empty input).
 * Clones and buds are always rendered but only shown by their events (events.css). Clones work
 * like the originals: every input shows the same text, and every Submit sends it.
 */
function Board({ question, onSubmit }: BoardProps) {
    const [placements] = useState(() => placeElements(CLONES, BUDS))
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
            return <img className="element bud-flower" src="/img/scene2/flowereye.png" alt="" />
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
                <Placed key={i} slot={placement.slot} extra={placement.extra}>
                    {render(placement)}
                </Placed>
            ))}
        </>
    )
}

export default Board
