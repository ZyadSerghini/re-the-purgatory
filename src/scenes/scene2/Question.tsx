import { type Slot, slotStyle } from './slots.ts'
import { useRandomStyle } from './randomStyle.ts'

type QuestionProps = {
    question: string
    slot: Slot
}

function Question({ question, slot }: QuestionProps) {
    const randomStyle = useRandomStyle()
    return (
        <p
            className="slot"
            id="question"
            style={{ ...slotStyle(slot), ...randomStyle }}
            // Questions come from server/questions.ts and may contain <em> tags.
            dangerouslySetInnerHTML={{ __html: question }}
        />
    )
}

export default Question
