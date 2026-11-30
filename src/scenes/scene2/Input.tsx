import { useState } from 'react'
import { type Slot, slotStyle } from './slots.ts'
import { useRandomPhase } from './phase.ts'

type InputProps = {
    inputSlot: Slot
    buttonSlot: Slot
    onSubmit: (answer: string) => void
}

/** The input and its Submit button share one form but sit in separate slots. */
function Input({ inputSlot, buttonSlot, onSubmit }: InputProps) {
    const [userAnswer, setUserAnswer] = useState('')
    const inputPhase = useRandomPhase()
    const buttonPhase = useRandomPhase()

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
                style={{ ...slotStyle(inputSlot), ...inputPhase }}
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
                style={{ ...slotStyle(buttonSlot), ...buttonPhase }}
            >
                Submit
            </button>
        </form>
    )
}

export default Input
