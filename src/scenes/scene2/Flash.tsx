import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { fireOnce } from './fireOnce.ts'

// A hand holding a camera (public/img/camera/camera.png), arm leaving through the image's
// bottom edge at ARM_ANGLE (degrees, 0 = right, 90 = down). Its screen is see-through: a random
// holo GIF plays behind it.
const ARM_ANGLE = 60
const HOLOS = [1, 2, 3, 4, 5].map((n) => `/img/camera/holo${n}.webp`)
// Plays once and holds its last frame; first frame shortened so the burst lands on the sound.
const FLASH_IMG = '/img/camera/flash.webp'
const flashSound = new Audio('/sounds/flash.mp3')
// How long each flash stays (the flash image's full length), and how long the cameras hold
// still once it goes off before moving on (the flash carries on as they move).
const FLASH_MS = 1150
const HOLD_MS = 350

// Speed, the same all the way, in camera sizes per second (the size is in events.css), and
// how long the cameras wait at each stop before flashing.
const SPEED = 1.2
const POSE_MS = 100
// How far the camera poses from the screen's edges, in camera sizes.
const CORNER_OFFSET = 0.3

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type Pose = { x: number; y: number; rotate: number }
/** A corner: -1 or 1 on each axis (left/right, top/bottom). */
type Corner = { sx: number; sy: number }

const frame = ({ x, y, rotate }: Pose) => ({
    transform: `translate(${x}px, ${y}px) rotate(${rotate}deg)`,
})

/**
 * A camera's whole trip as keyframe lists: in from beyond its corner, a half circle (bulging
 * toward the screen's centre) to the corner above or below, then out. The arm always points
 * away from the screen's centre.
 */
function trip({ sx, sy }: Corner, w: number, h: number, size: number) {
    const offset = CORNER_OFFSET * size
    const x = w / 2 + sx * (w / 2 - offset)
    const radius = h / 2 - offset
    // Pointing away from the centre, never jumping by a full turn from the previous pose.
    let lastRotate: number | null = null
    const pose = (px: number, py: number): Pose => {
        let rotate = (Math.atan2(py - h / 2, px - w / 2) * 180) / Math.PI - ARM_ANGLE
        if (lastRotate !== null) rotate += Math.round((lastRotate - rotate) / 360) * 360
        lastRotate = rotate
        return { x: px, y: py, rotate }
    }

    // Half circle around the middle of the camera's side, from its corner (straight above or
    // below the centre) through the inward point to the other corner.
    const steps = 40
    const from = (sy * Math.PI) / 2
    const turn = Math.PI * sx * sy
    const arc = Array.from({ length: steps + 1 }, (_, i) => {
        const angle = from + (turn * i) / steps
        return pose(x + radius * Math.cos(angle), h / 2 + radius * Math.sin(angle))
    })
    const first = arc[0]
    const last = arc[steps]
    const exitTo = sy > 0 ? -size : h + size
    return {
        // Straight in along the corner's diagonal.
        enter: [{ ...first, x: first.x + sx * size, y: first.y + sy * size }, first].map(frame),
        arc: arc.map(frame),
        // Its side and top/bottom edges are equally near; it leaves through the top/bottom one,
        // the way it was moving.
        exit: [last, { ...last, y: exitTo }].map(frame),
        // Lengths in px, to move at a constant speed.
        distances: {
            enter: Math.SQRT2 * size,
            arc: Math.PI * radius,
            exit: Math.abs(exitTo - last.y),
        },
    }
}

/**
 * The flash event: once when turned on, two cameras come in from opposite corners, flash,
 * swing in a half circle to the corner above or below, flash again and leave.
 */
type FlashProps = {
    enabled: boolean
    /** Goes up each time the mod menu fires the event: one run per press. */
    trigger: number
}

function Flash({ enabled, trigger }: FlashProps) {
    const cameraRefs = useRef<(HTMLDivElement | null)[]>([])
    const holoRefs = useRef<(HTMLImageElement | null)[]>([])
    // Object URL of the flash image while it shows (fresh each time, so it starts over).
    const [flash, setFlash] = useState<string | null>(null)
    const flashBlob = useRef<Promise<Blob> | null>(null)

    const run = useEffectEvent(async (stopped: () => boolean) => {
        flashBlob.current ??= fetch(FLASH_IMG).then((res) => res.blob())
        const blob = await flashBlob.current
        if (stopped()) return
        const scene = cameraRefs.current[0]!.parentElement!
        const w = scene.clientWidth
        const h = scene.clientHeight
        const size = cameraRefs.current[0]!.offsetWidth

        // Both cameras play the same random holo.
        const holo = HOLOS[Math.floor(Math.random() * HOLOS.length)]
        // Two opposite corners, at random: top left and bottom right, or top right and bottom left.
        const sx = Math.random() < 0.5 ? 1 : -1
        const sy = Math.random() < 0.5 ? 1 : -1
        const cameras = [
            { sx, sy },
            { sx: -sx, sy: -sy },
        ].map((corner, i) => {
            holoRefs.current[i]!.src = holo
            return { element: cameraRefs.current[i]!, ...trip(corner, w, h, size) }
        })

        // Both cameras cover the same distance, at SPEED.
        const move = (part: 'enter' | 'arc' | 'exit', distance: number) =>
            Promise.all(
                cameras.map(
                    (camera) =>
                        camera.element.animate(camera[part], {
                            duration: (distance / size / SPEED) * 1000,
                            fill: 'forwards',
                        }).finished
                )
            )
        const { distances } = cameras[0]
        const shoot = async () => {
            const url = URL.createObjectURL(blob)
            setFlash(url)
            ;(flashSound.cloneNode() as HTMLAudioElement).play().catch(() => {})
            setTimeout(() => {
                setFlash((current) => (current === url ? null : current))
                URL.revokeObjectURL(url)
            }, FLASH_MS)
            await sleep(HOLD_MS)
        }

        await move('enter', distances.enter)
        await sleep(POSE_MS)
        if (stopped()) return
        await shoot()
        await move('arc', distances.arc)
        await sleep(POSE_MS)
        if (stopped()) return
        await shoot()
        await move('exit', distances.exit)
    })

    // Only when the game calls it (events.json `auto`) or the mod menu fires it, never by being
    // switched on, so it can't play twice in a row.
    useEffect(() => fireOnce(trigger > 0, run), [trigger])

    // Rendered while the event can run (always on the dev server, for the mod menu's button),
    // so they're there when a run starts moving them. They wait and end up off screen.
    if (!enabled && !import.meta.env.DEV) return null
    return [0, 1].map((i) => (
        <div
            key={i}
            className="flash-camera"
            ref={(element) => {
                cameraRefs.current[i] = element
            }}
        >
            <img
                className="flash-holo"
                ref={(element) => {
                    holoRefs.current[i] = element
                }}
                alt=""
            />
            <img className="flash-hand" src="/img/camera/camera.png" alt="" />
            {flash && <img className="flash-burst" src={flash} alt="" />}
        </div>
    ))
}

export default Flash
