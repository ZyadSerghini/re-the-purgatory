import { useEffect, useEffectEvent, type RefObject } from 'react'
import type { GameState } from '../../../shared/types.ts'
import { fetchImages, skipQuestion } from '../../api.ts'
import { switchBackground } from './background.ts'
import { fireOnce } from './fireOnce.ts'

// Length of the glitch on each switch, and the pause between switches when there are several.
const GLITCH_MS = 220
const FRENZY_GAP_MS = 180

// Played on every switch: Mixkit's "Glitch static" (Mixkit Free License, no attribution
// required), trimmed. Loaded once; each switch plays its own copy, so in a frenzy they overlap.
const glitchSound = new Audio('/sounds/glitch.mp3')

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * A short glitch on the whole scene: a slight shake with colour and contrast flicker. An
 * animation on the element itself, so it doesn't override the scene's CSS animations.
 */
function glitch(scene: HTMLElement) {
    scene.animate(
        [
            { translate: '0 0', filter: 'none' },
            { translate: '-5px 2px', filter: 'hue-rotate(90deg) saturate(2.5)' },
            { translate: '4px -3px', filter: 'invert(0.12) contrast(1.6)' },
            { translate: '-3px -1px', filter: 'hue-rotate(-70deg)' },
            { translate: '0 0', filter: 'none' },
        ],
        { duration: GLITCH_MS, easing: 'steps(4, end)' }
    )
}

/**
 * Switches the question and the background `times` times, each with a glitch; several
 * switches come in a frenzy,
 * FRENZY_GAP_MS apart. The server swaps the question each time, and the new state goes to
 * `onState`. Stops early if `stopped()` turns true.
 */
async function switchQuestions(
    times: number,
    scene: HTMLElement,
    onState: (state: GameState) => void,
    stopped: () => boolean
) {
    const backgrounds = await fetchImages('backgrounds')
    for (let i = 0; i < times && !stopped(); i++) {
        if (i > 0) await sleep(FRENZY_GAP_MS)
        glitch(scene)
        switchBackground(scene, backgrounds)
        const sound = glitchSound.cloneNode() as HTMLAudioElement
        sound.play().catch(() => {})
        const state = await skipQuestion()
        if (!stopped()) onState(state)
    }
}

type QuestionSwitchProps = {
    /** Goes up each time the event comes up (Scene2.tsx decides when): one round per step. */
    trigger: number
    /** How many switches this round does. */
    times: number
    sceneRef: RefObject<HTMLDivElement | null>
    onState: (state: GameState) => void
}

/**
 * The switch event: switches the question and the background `times` times when `trigger` goes up.
 * The last background stays.
 */
function QuestionSwitch({ trigger, times, sceneRef, onState }: QuestionSwitchProps) {
    const run = useEffectEvent((stopped: () => boolean) => {
        switchQuestions(times, sceneRef.current!, onState, stopped)
    })

    useEffect(() => fireOnce(trigger > 0, run), [trigger])

    return null
}

export default QuestionSwitch
