import { useEffect, useRef } from 'react'

// How far the haze pushes pixels (px), and how far when `calm` (the flowers' first, gentler
// mirage). CALM_MS: how long it takes to slide from one to the other.
const SCALE = 24
const CALM_SCALE = 8
const CALM_MS = 400

// The haze: a TILE_W x TILE_H px block of noise, repeated, rising one block every RISE_S
// seconds. The block sits at the element's top, and the noise it takes when risen comes from up
// to 2 * TILE_H px below that top, inside the filter area (five element heights below the
// element's top), so it suits elements at least 2 * TILE_H / 5 = 16 px tall.
const TILE_W = 200
const TILE_H = 40
const RISE_S = 3

/**
 * The mirage SVG filter, `filter: url(#mirage-flow)`: a heat haze rising steadily through the
 * element ("enter", scene 2's flowers). `calm` progressively tunes it down. Render this once in
 * any screen that uses it. It takes no space and shows nothing.
 */
function MirageFilter({ calm = false }: { calm?: boolean }) {
    const flowRef = useRef<SVGFEDisplacementMapElement>(null)

    useEffect(() => {
        const map = flowRef.current!
        const from = Number(map.getAttribute('scale'))
        const to = calm ? CALM_SCALE : SCALE
        const start = performance.now()
        let frame = requestAnimationFrame(function step(now) {
            const t = Math.min(1, (now - start) / CALM_MS)
            // Fast at first, easing into place.
            map.setAttribute('scale', String(from + (to - from) * (1 - (1 - t) ** 3)))
            if (t < 1) frame = requestAnimationFrame(step)
        })
        return () => cancelAnimationFrame(frame)
    }, [calm])

    return (
        <svg aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0 }}>
            {/* Room around the element, so the push isn't cut off at its edges, and five element
                heights below it for the risen noise (see TILE_H). */}
            <filter id="mirage-flow" x="-25%" y="-400%" width="150%" height="900%">
                {/* One seamless block of noise, repeated over the whole filter area. */}
                <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.02 0.08"
                    numOctaves="2"
                    stitchTiles="stitch"
                    x="0"
                    y="0"
                    width={TILE_W}
                    height={TILE_H}
                    result="tile"
                />
                <feTile in="tile" result="field" />
                {/* Slides the whole repeated noise up by up to one block, then starts over: the
                    blocks are identical, so the loop doesn't show. */}
                <feOffset in="field" result="risen">
                    <animate
                        attributeName="dy"
                        from="0"
                        to={-TILE_H}
                        dur={`${RISE_S}s`}
                        repeatCount="indefinite"
                    />
                </feOffset>
                {/* Cuts one block back out of it to repeat. (Offsetting the block alone would
                    drag empty space into it: Chrome clips a step's input to its own area.) */}
                <feMerge x="0" y="0" width={TILE_W} height={TILE_H} result="block">
                    <feMergeNode in="risen" />
                </feMerge>
                <feTile in="block" result="haze" />
                <feDisplacementMap ref={flowRef} in="SourceGraphic" in2="haze" scale={SCALE} />
            </filter>
        </svg>
    )
}

export default MirageFilter
