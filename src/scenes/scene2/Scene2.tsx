import { useEffect, useEffectEvent, useState } from 'react'
import type { GameState, PublicQuestion, QuizState } from '../../../shared/types.ts'
import { fetchState, submitAnswer } from '../../api.ts'
import { pickSlots } from './slots.ts'
import Input from './Input.tsx'
import Question from './Question.tsx'
import './scene2.css'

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
        <div className="scene" id="scene2">
            <img id="eye-flower" src="/img/scene2/flowereye.png" alt="" />
            <Board
                key={state.question.id}
                question={state.question}
                onSubmit={(answer) => submitAnswer(answer).then(onState)}
            />
            <div className="bottom-float bottom-left">{shapes.slice(0, half).map(renderShape)}</div>
            <div className="bottom-float bottom-right">{shapes.slice(half).map(renderShape)}</div>
        </div>
    )
}

function renderShape(lit: boolean, i: number) {
    return <img key={i} src="/img/scene2/flower.png" className={lit ? 'lit' : undefined} />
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
