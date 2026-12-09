import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import type { GameState, PublicQuestion, QuizState } from '../../../shared/types.ts'
import { fetchPictures, fetchState, submitAnswer } from '../../api.ts'
import music from './music.ts'
import './scene1.css'

// A copy of The Purgatory v1 (indie-web/The Purgatory), always at its craziest tier: every
// question swap turns sections and adds effects at v1's highest odds.

const IMG = '/img/scene1'
const INSANITY_GIFS = [0, 1, 2, 3, 4].map((n) => `${IMG}/insanity/${n}.webp`)
const CHIBIS = [1, 2, 3, 4, 5].map((n) => `${IMG}/chibis/${n}.jpg`)
const DIALOG_LINES = [
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
    'THIS IS HORRIBLE',
    'PLEASE JUST MAKE IT STOP',
    "I can't take it anymore..",
    "COME ON THOSE ARE JUST SILLY QUESTIONS IT'S DEFINITELY NOT THAT HARD TO FIGURE OUT",
    'JUST LOOK THEM UP ONLINE OH MY GOD',
    "IT REALLY ISN'T THAT HARD COME ON",
    'THIS GOTTA BE A JOKE',
    'How much time will it take you to finish this?',
    'sOMEBODY mOre COMPetEnt frEE Me from THIS PURGATORY!!1!1',
    'YOU ARE GENUINLY TERRIBLE AT THIS',
]

// The four sections take the four grid cells in random order.
const GRID_SLOTS = ['1 / 1 / 2 / 2', '1 / 2 / 2 / 3', '2 / 1 / 3 / 2', '2 / 2 / 3 / 3']
const SECTIONS = ['pic', 'question', 'answer', 'character'] as const
const EFFECTS = ['floating', 'wavy', 'vibrate']
// v1's highest tier: each section turns (up to 45° either way) half the time, and gets each
// effect half the time.
const ROTATE_CHANCE = 0.5
const EFFECT_CHANCE = 0.5

// Once the scene is won, the music fades out by this step at this interval (the game fades
// out over 1s in scene1.css).
const MUSIC_FADE_STEP = 0.05
const MUSIC_FADE_EVERY_MS = 100

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
const shuffled = <T,>(list: readonly T[]) => [...list].sort(() => Math.random() - 0.5)

type Scene1Props = {
    state: QuizState
    onState: (state: GameState) => void
}

function Scene1({ state, onState }: Scene1Props) {
    // Fading out after the winning answer.
    const [won, setWon] = useState(false)

    // One shape per point, split between the two bottom corners; earned ones light up.
    const shapes = Array.from({ length: state.pointsToWin }, (_, i) => i < state.score)
    const half = Math.ceil(shapes.length / 2)

    // The picture pool for questions with no image of their own; read live (new files show up).
    const [pictures, setPictures] = useState<string[]>([])
    useEffect(() => {
        fetchPictures().then(setPictures)
    }, [])

    // Only a winning answer leaves scene 1, and answer() brings the outro with it: a timer firing
    // during its fade (or its request) would otherwise skip straight to scene 2.
    const onExpire = useEffectEvent(() =>
        fetchState().then((next) => {
            if (next.scene === 1) onState(next)
        })
    )

    // The server owns the clock: ask it for the next question when this one expires.
    useEffect(() => {
        const timeout = setTimeout(onExpire, state.expiresIn)
        return () => clearTimeout(timeout)
    }, [state])

    async function answer(text: string) {
        const next = await submitAnswer(text)
        if (next.scene === 1) return onState(next)
        // Won: the game fades out and the music fades away before the next part starts.
        setWon(true)
        const fade = setInterval(() => {
            if (music.volume > MUSIC_FADE_STEP) {
                music.volume = Math.max(0, music.volume - MUSIC_FADE_STEP)
                return
            }
            music.pause()
            clearInterval(fade)
            onState(next)
        }, MUSIC_FADE_EVERY_MS)
    }

    return (
        <div id="scene1" className={won ? 'won' : undefined}>
            {/* Fades in once, not on every question. */}
            <div className="game">
                <Board
                    key={state.question.id}
                    question={state.question}
                    pictures={pictures}
                    onSubmit={answer}
                />
                <div className="bottom-float bottom-left">
                    {shapes.slice(0, half).map(renderShape)}
                </div>
                <div className="bottom-float bottom-right">
                    {shapes.slice(half).map(renderShape)}
                </div>
            </div>
            <Insanity key={state.question.id} />
        </div>
    )
}

function renderShape(lit: boolean, i: number) {
    return <img key={i} src={`${IMG}/shape.png`} className={lit ? 'lit' : undefined} alt="" />
}

/** Random placement of one section: grid cell, offset, turn and effects. */
function sectionStyle(slot: string) {
    const turned = Math.random() < ROTATE_CHANCE
    return {
        style: {
            gridArea: slot,
            transform: `translate(${Math.random() * 10 - 6}vw, ${Math.random() * 6 - 3}vw)`,
            rotate: turned ? `${Math.random() * 90 - 45}deg` : undefined,
        },
        className: EFFECTS.filter(() => Math.random() < EFFECT_CHANCE).join(' ') || undefined,
    }
}

/** Everything a swap randomizes, picked once per question. */
function randomBoard() {
    const slots = shuffled(GRID_SLOTS)
    return {
        sections: Object.fromEntries(SECTIONS.map((id, i) => [id, sectionStyle(slots[i])])),
        buttonFirst: Math.random() < 0.5,
        chibiFirst: Math.random() < 0.5,
        chibi: pick(CHIBIS),
        line: pick(DIALOG_LINES),
    }
}

type BoardProps = {
    question: PublicQuestion
    pictures: string[]
    onSubmit: (answer: string) => void
}

/** Remounted per question (see key above): a new random board and an empty input. */
function Board({ question, pictures, onSubmit }: BoardProps) {
    const [board] = useState(randomBoard)
    const [text, setText] = useState('')
    const { sections } = board

    // The question's own image, else a random one from the pool (ph.jpg until it has loaded).
    const picture = useMemo(() => {
        if (question.image) return `/img/${question.image}`
        if (!pictures.length) return '/img/ph.jpg'
        return `/img/scene1/pictures/${encodeURIComponent(pick(pictures))}`
    }, [question.image, pictures])

    // Like v1: only the button submits (Enter does nothing), and it always empties the input.
    function submit() {
        if (text.trim()) onSubmit(text.trim())
        setText('')
    }

    const input = (
        <input
            key="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
        />
    )
    const button = (
        <button key="button" type="button" onClick={submit}>
            Submit
        </button>
    )
    const dialog = (
        <p key="dialog" className="dialog">
            {board.line}
        </p>
    )
    const chibi = <img key="chibi" src={board.chibi} alt="" />

    return (
        <div id="layout" className="template">
            <div id="pic" {...sections.pic}>
                <img className="picture" src={picture} alt="" />
            </div>
            <div id="question" {...sections.question}>
                {/* Questions come from server/questions.ts and may contain <em> tags. */}
                <p className="text" dangerouslySetInnerHTML={{ __html: question.question }} />
            </div>
            <div id="answer" {...sections.answer}>
                {board.buttonFirst ? [button, input] : [input, button]}
            </div>
            <div id="character" {...sections.character}>
                {board.chibiFirst ? [chibi, dialog] : [dialog, chibi]}
            </div>
        </div>
    )
}

/** A random insanity GIF over the whole screen for a moment, on every new question. */
function Insanity() {
    const [gif] = useState(() => pick(INSANITY_GIFS))
    return <div className="insanity" style={{ backgroundImage: `url('${gif}')` }} />
}

export default Scene1
