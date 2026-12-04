import { useEffect, useRef, useState } from 'react'
import { fetchImages } from '../../api.ts'

const gifUrl = (file: string) => `/img/transitions/${file}`

const pick = (files: string[]) => files[Math.floor(Math.random() * files.length)]

/**
 * Between questions (a right answer or the timer running out), as in v1: a random GIF from
 * public/img/transitions covers the whole scene for a moment, everything but the eye in the
 * middle (scene2.css). The next GIF is picked and loaded ahead, so it's ready when shown.
 */
export function useTransition() {
    // The GIF on screen, keyed so each transition restarts the animation; null between them.
    const [shown, setShown] = useState<{ id: number; file: string } | null>(null)
    const next = useRef<{ files: string[]; file: string } | null>(null)

    const preloadNext = (files: string[]) => {
        const file = pick(files)
        new Image().src = gifUrl(file)
        next.current = { files, file }
    }

    useEffect(() => {
        let cancelled = false
        fetchImages('transitions').then((files) => {
            if (!cancelled && files.length) preloadNext(files)
        })
        return () => {
            cancelled = true
        }
    }, [])

    const start = () => {
        if (!next.current) return
        const { files, file } = next.current
        setShown((current) => ({ id: (current?.id ?? 0) + 1, file }))
        preloadNext(files)
    }

    const overlay = shown && (
        <img
            key={shown.id}
            className="transition"
            src={gifUrl(shown.file)}
            alt=""
            onAnimationEnd={() => setShown(null)}
        />
    )
    return { start, overlay }
}
