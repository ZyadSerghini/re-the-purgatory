import { useEffect, useState, type FormEvent } from 'react'
import type { GameState, PenaltyPopup as Penalty } from '../../../shared/types.ts'
import { answerPenalty, pressPenalty } from '../../api.ts'

// Plays from when the pop-up shows until it closes (answered or run out).
const ALARM = '/sounds/alarm.mp3'

type PenaltyPopupProps = {
    penalty: Penalty
    onState: (state: GameState) => void
}

/**
 * A penalty pop-up (server/penalties.ts) over the scene: a colour word written in another
 * colour, to answer with the colour, or a sentence to type out, in one try. Or a button not to
 * press, labelled like one clicked without reading.
 */
function PenaltyPopup({ penalty, onState }: PenaltyPopupProps) {
    const [answer, setAnswer] = useState('')

    useEffect(() => {
        const alarm = new Audio(ALARM)
        alarm.play().catch(() => {})
        return () => alarm.pause()
    }, [])

    function handleSubmit(event: FormEvent) {
        event.preventDefault()
        answerPenalty(answer).then(onState)
        setAnswer('')
    }

    if (penalty.kind === 'button') {
        return (
            <div className="penalty-backdrop">
                <div className="penalty penalty-tall">
                    <p className="penalty-warning">
                        Don't press this button or you'll lose {penalty.lose} points!!
                    </p>
                    <button
                        className="submit penalty-ok"
                        type="button"
                        onClick={() => pressPenalty().then(onState)}
                    >
                        OK
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="penalty-backdrop">
            <form className="penalty" onSubmit={handleSubmit}>
                <p className="penalty-warning">
                    Answer this or you will lose {penalty.lose} points
                </p>
                {penalty.kind === 'color' ? (
                    <>
                        <p className="penalty-question">What color is this word written in?</p>
                        <p className="penalty-word" style={{ color: penalty.color }}>
                            {penalty.word}
                        </p>
                    </>
                ) : (
                    <>
                        <p className="penalty-question">Type this sentence:</p>
                        <p
                            className="penalty-sentence"
                            dangerouslySetInnerHTML={{ __html: penalty.sentence }}
                        />
                    </>
                )}
                <input
                    className="answer-input"
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    autoFocus
                />
                <button className="submit" type="submit">
                    Submit
                </button>
            </form>
        </div>
    )
}

export default PenaltyPopup
