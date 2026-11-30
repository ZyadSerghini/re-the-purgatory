import { useState } from 'react'
import type { Slot } from './slots.ts'
import Placed from './Placed.tsx'

type InputProps = {
    inputSlot: Slot
    buttonSlot: Slot
    onSubmit: (answer: string) => void
}

/** The input and its Submit button share one form but sit in separate slots. */
function Input({ inputSlot, buttonSlot, onSubmit }: InputProps) {
    const [userAnswer, setUserAnswer] = useState('')

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        const answer = userAnswer.trim()
        if (!answer) return
        onSubmit(answer)
        setUserAnswer('')
    }

    return (
        <form onSubmit={handleSubmit}>
            <Placed slot={inputSlot}>
                <input
                    className="element"
                    id="answer-input"
                    autoFocus
                    autoComplete="off"
                    placeholder="Type your answer..."
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                />
            </Placed>
            <Placed slot={buttonSlot}>
                <button className="element" id="submit" type="submit">
                    Submit
                </button>
            </Placed>
        </form>
    )
}

export default Input
