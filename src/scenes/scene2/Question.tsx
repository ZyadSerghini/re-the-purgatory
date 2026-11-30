import { type Slot, slotStyle } from './slots.ts'

type QuestionProps = {
    question: string
    slot: Slot
}

function Question({ question, slot }: QuestionProps) {
    return (
        <p
            className="slot"
            id="question"
            style={slotStyle(slot)}
            // Questions come from server/questions.ts and may contain <em> tags.
            dangerouslySetInnerHTML={{ __html: question }}
        />
    )
}

export default Question
