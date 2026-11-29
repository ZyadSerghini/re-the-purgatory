import { useEffect, useEffectEvent, useState } from 'react'
import type { GameState, PublicQuestion, QuizState } from '../../../shared/types.ts'
import { fetchState, submitAnswer } from '../../api.ts'
import layouts from './layouts.ts'
import Picture from './Picture.tsx'
import Input from './Input.tsx'
import Question from './Question.tsx'
import './scene1.css'

type Scene1Props = {
    state: QuizState
    onState: (state: GameState) => void
}

function Scene1({ state, onState }: Scene1Props) {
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
        <div className="scene" id="scene1">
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
    return <img key={i} src="/img/shape.png" className={lit ? 'lit' : undefined} />
}

function randomLayout() {
    return {
        layoutChoice: Math.floor(Math.random() * layouts.length),
        orders: [0, 1, 2].sort(() => Math.random() - 0.5),
    }
}

type BoardProps = {
    question: PublicQuestion
    onSubmit: (answer: string) => void
}

/** Remounted per question (see key above): new random layout, empty input. */
function Board({ question, onSubmit }: BoardProps) {
    const [{ layoutChoice, orders }] = useState(randomLayout)

    return (
        <div id="main">
            <Picture
                src={question.image ?? 'ph.jpg'}
                layout_choice={layoutChoice}
                order={orders[0]}
            />
            <Input layout_choice={layoutChoice} order={orders[1]} onSubmit={onSubmit} />
            <Question question={question.question} layout_choice={layoutChoice} order={orders[2]} />
        </div>
    )
}

export default Scene1
