import { useState } from 'react'
import { type Slot, slotStyle } from './slots.ts'
import { useRandomStyle } from './randomStyle.ts'

type InputProps = {
    inputSlot: Slot
    buttonSlot: Slot
    onSubmit: (answer: string) => void
}

/** The input and its Submit button share one form but sit in separate slots. */
function Input({ inputSlot, buttonSlot, onSubmit }: InputProps) {
    const [userAnswer, setUserAnswer] = useState('')
    const inputRandomStyle = useRandomStyle()
    const buttonRandomStyle = useRandomStyle()

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        const answer = userAnswer.trim()
        if (!answer) return
        onSubmit(answer)
        setUserAnswer('')
    }

    return (
        <form onSubmit={handleSubmit}>
            <input
                className="slot"
                id="answer-input"
                style={{ ...slotStyle(inputSlot), ...inputRandomStyle }}
                autoFocus
                autoComplete="off"
                placeholder="Type your answer..."
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
            />
            <button
                className="slot"
                id="submit"
                type="submit"
                style={{ ...slotStyle(buttonSlot), ...buttonRandomStyle }}
            >
                Submit
            </button>
        </form>
    )
}

export default Input
