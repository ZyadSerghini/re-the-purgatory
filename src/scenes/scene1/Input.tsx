import { useState } from 'react'
import layouts from './layouts.ts'

type InputProps = {
    layout_choice: number
    order: number
    onSubmit: (answer: string) => void
}

function Input(props: InputProps) {
    const layout = layouts[props.layout_choice][props.order]

    const [userAnswer, setUserAnswer] = useState('')

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        const answer = userAnswer.trim()
        if (!answer) return
        props.onSubmit(answer)
        setUserAnswer('')
    }

    return (
        <div
            id="input_div"
            style={{
                gridArea: `${layout[0]} / ${layout[1]} / span ${layout[2]} / span ${layout[3]}`,
            }}
        >
            <form onSubmit={handleSubmit}>
                <input
                    autoFocus
                    autoComplete="off"
                    placeholder="Type your answer..."
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                />
                <button type="submit">Submit</button>
            </form>
        </div>
    )
}

export default Input
