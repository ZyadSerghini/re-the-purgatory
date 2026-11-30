import { useEffect, useEffectEvent, useState } from 'react'
import type { GameState, PublicQuestion, QuizState } from '../../../shared/types.ts'
import { fetchState, submitAnswer } from '../../api.ts'
import { pickSlots } from './slots.ts'
import { useRandomStyle } from './randomStyle.ts'
import Input from './Input.tsx'
import Question from './Question.tsx'
import './scene2.css'
import './events.css'

// The random event currently on: the `event-<name>` class from events.css.
const ACTIVE_EVENT = 'rotate'

// Dev-only: ?events=a,b turns on exactly those events instead (?events= turns them all off).
const eventsParam = import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get('events')
    : null
const eventClasses = (eventsParam === null ? [ACTIVE_EVENT] : eventsParam.split(','))
    .filter(Boolean)
    .map((name) => `event-${name}`)

type Scene2Props = {
    state: QuizState
    onState: (state: GameState) => void
}

function Scene2({ state, onState }: Scene2Props) {
    // One shape per point, split between the two bottom corners; earned ones light up.
    const shapes = Array.from({ length: state.pointsToWin }, (_, i) => i < state.score)
    const half = Math.ceil(shapes.length / 2)

    const onExpire = useEffectEvent(() => fetchState().then(onState))

    // The server owns the clock: ask it for the next question when this one expires.
    useEffect(() => {
        const timeout = setTimeout(onExpire, state.expiresIn)
        return () => clearTimeout(timeout)
    }, [state])

    return (
        <div className={['scene', ...eventClasses].join(' ')} id="scene2">
            <img id="eye-flower" src="/img/scene2/flowereye.png" alt="" />
            <Board
                key={state.question.id}
                question={state.question}
                onSubmit={(answer) => submitAnswer(answer).then(onState)}
            />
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
