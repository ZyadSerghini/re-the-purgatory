import { useEffect, useEffectEvent, useState } from 'react'
import { fetchImages } from '../../api.ts'
import { fireOnce } from './fireOnce.ts'

// Longest the jumpscare lasts: a longer sound is cut there. The image shows exactly while the
// sound plays.
const MAX_DURATION_MS = 3000
const SOUND = '/sounds/jumpscare.mp3'
// Has its own event (Foxy.tsx); every other image in public/img/jumpscares can come up here.
const FOXY = 'foxy.gif'

type JumpscareProps = {
    /** Goes up each time the mod menu fires the event: one jumpscare per press. */
    trigger: number
}

/**
 * The jumpscare event: a random image from public/img/jumpscares (Foxy aside) covers the
 * background exactly while jumpscare.mp3 plays (MAX_DURATION_MS at most), starting from its
 * first frame. Over the background, under the question and the flower (events.css).
 */
function Jumpscare({ trigger }: JumpscareProps) {
    // Object URL of the image on screen (fresh each time, so it starts from its first frame),
    // or null.
    const [image, setImage] = useState<string | null>(null)

    const run = useEffectEvent(async (stopped: () => boolean) => {
        const images = (await fetchImages('jumpscares')).filter((file) => file !== FOXY)
        if (stopped() || !images.length) return
        const file = images[Math.floor(Math.random() * images.length)]
        // Loaded before the sound starts, so nothing waits once it does.
        const blob = await fetch(`/img/jumpscares/${file}`).then((res) => res.blob())
        if (stopped()) return
        const url = URL.createObjectURL(blob)
        const sound = new Audio(SOUND)
        const stop = () => {
            clearTimeout(cut)
            sound.pause()
            setImage(null)
            URL.revokeObjectURL(url)
        }
        let cut: ReturnType<typeof setTimeout>
        sound.addEventListener(
            'playing',
            () => {
                setImage(url)
                cut = setTimeout(stop, MAX_DURATION_MS)
            },
            { once: true }
        )
        sound.addEventListener('ended', stop, { once: true })
        // If the browser blocks the sound, the image shows alone for the longest duration.
        sound.play().catch(() => {
            setImage(url)
            cut = setTimeout(stop, MAX_DURATION_MS)
        })
    })

    // Only when the game calls it (events.json `auto`) or the mod menu fires it, never by being
    // switched on, so it can't play twice in a row.
    useEffect(() => fireOnce(trigger > 0, run), [trigger])

    return image && <div className="jumpscare" style={{ backgroundImage: `url('${image}')` }} />
}

export default Jumpscare
