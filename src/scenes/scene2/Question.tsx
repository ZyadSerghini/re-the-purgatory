import type { Slot } from './slots.ts'
import Placed from './Placed.tsx'

type QuestionProps = {
    question: string
    slot: Slot
}

function Question({ question, slot }: QuestionProps) {
    return (
        <Placed slot={slot}>
            <p
                className="element"
                id="question"
                // Questions come from server/questions.ts and may contain <em> tags.
                dangerouslySetInnerHTML={{ __html: question }}
            />
        </Placed>
    )
}

export default Question
