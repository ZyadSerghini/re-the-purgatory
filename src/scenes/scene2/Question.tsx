import { type Slot, slotStyle } from './slots.ts'
import { useRandomPhase } from './phase.ts'

type QuestionProps = {
    question: string
    slot: Slot
}

function Question({ question, slot }: QuestionProps) {
    const phase = useRandomPhase()
    return (
        <p
            className="slot"
            id="question"
            style={{ ...slotStyle(slot), ...phase }}
            // Questions come from server/questions.ts and may contain <em> tags.
            dangerouslySetInnerHTML={{ __html: question }}
        />
    )
}

export default Question
