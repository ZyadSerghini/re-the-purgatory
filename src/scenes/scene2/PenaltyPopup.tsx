import {
    useEffect,
    useEffectEvent,
    useRef,
    useState,
    type CSSProperties,
    type FormEvent,
} from 'react'
import type { GameState, PenaltyPopup as Penalty } from '../../../shared/types.ts'
import { answerPenalty, fillSpam, pressPenalty } from '../../api.ts'
import { TROLL_FACE } from './troll.ts'

// Plays from when the pop-up shows until it closes (answered or run out).
const ALARM = '/sounds/alarm.mp3'

// How long the loser pop-up stays, unless clicked away sooner, and the laugh it plays (left to
// finish even if it's clicked away).
const LOSER_MS = 3000
const LAUGH = '/sounds/laugh.mp3'

// The spam challenge: PRESSES_TO_FILL presses of F fill its bar (about 10 s of spamming). After
// DRAIN_AFTER_MS without one, it empties by DRAIN_PER_S of the bar each second.
const PRESSES_TO_FILL = 70
const DRAIN_AFTER_MS = 250
const DRAIN_PER_S = 0.2
const DRAIN_TICK_MS = 50

type PenaltyPopupProps = {
    penalty: Penalty
    onState: (state: GameState) => void
}

/**
 * A penalty pop-up (server/penalties.ts) over the scene: a colour word written in another
 * colour, to answer with the colour, or a sentence to type out, in one try. Or a button not to
 * press, labelled like one clicked without reading (PROCEED). Or the F key to spam
 * (SpamChallenge).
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

    if (penalty.kind === 'spam') return <SpamChallenge onState={onState} />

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
                        PROCEED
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

/**
 * The spam challenge: spamming F fills the bar, which drains when F rests. Full, it's won (the
 * server checks it wasn't too fast). The key shrinks while F is held down.
 */
function SpamChallenge({ onState }: { onState: (state: GameState) => void }) {
    const [fill, setFill] = useState(0)
    const [pressed, setPressed] = useState(false)
    const lastPress = useRef(0)
    const sending = useRef(false)

    useEffect(() => {
        const isF = (event: KeyboardEvent) => event.key.toLowerCase() === 'f'
        const down = (event: KeyboardEvent) => {
            if (!isF(event)) return
            // Not typed into the answer field behind.
            event.preventDefault()
            setPressed(true)
            // Holding F down doesn't count.
            if (event.repeat) return
            lastPress.current = Date.now()
            setFill((full) => Math.min(1, full + 1 / PRESSES_TO_FILL))
        }
        const up = (event: KeyboardEvent) => {
            if (isF(event)) setPressed(false)
        }
        const drain = setInterval(() => {
            if (Date.now() - lastPress.current < DRAIN_AFTER_MS) return
            setFill((full) => Math.max(0, full - (DRAIN_PER_S * DRAIN_TICK_MS) / 1000))
        }, DRAIN_TICK_MS)
        window.addEventListener('keydown', down)
        window.addEventListener('keyup', up)
        return () => {
            clearInterval(drain)
            window.removeEventListener('keydown', down)
            window.removeEventListener('keyup', up)
        }
    }, [])

    const onFull = useEffectEvent(() => {
        if (sending.current) return
        sending.current = true
        fillSpam().then((state) => {
            sending.current = false
            onState(state)
        })
    })
    useEffect(() => {
        if (fill >= 1) onFull()
    }, [fill])

    return (
        <div className="penalty-backdrop">
            <div className="penalty penalty-spam">
                <p className="penalty-warning">SPAM F</p>
                <div className="penalty-spam-row">
                    <div className="penalty-spam-key">
                        <img className="penalty-spam-arrow" src="/img/key/arrow.png" alt="" />
                        <img
                            className={pressed ? 'pressed' : undefined}
                            src="/img/key/f.png"
                            alt="F key"
                        />
                    </div>
                    <div className="penalty-spam-bar" style={{ '--fill': fill } as CSSProperties}>
                        <div />
                    </div>
                </div>
            </div>
        </div>
    )
}

/**
 * After a failed penalty pop-up: the troll face mocks the points lost, laughing. Closed by its
 * button or a click anywhere.
 */
export function LoserPopup({ points, onClose }: { points: number; onClose: () => void }) {
    const close = useEffectEvent(onClose)
    useEffect(() => {
        new Audio(LAUGH).play().catch(() => {})
        const timeout = setTimeout(close, LOSER_MS)
        return () => clearTimeout(timeout)
    }, [])

    return (
        <div className="penalty-backdrop" onClick={onClose}>
            <div className="penalty penalty-loser">
                <img src={TROLL_FACE} alt="" />
                <p className="penalty-warning">-{points} POINTS LOSER!</p>
                <button className="submit penalty-ok" type="button" onClick={onClose}>
                    CLOSE
                </button>
            </div>
        </div>
    )
}

export default PenaltyPopup
