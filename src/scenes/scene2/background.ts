import { fetchImages } from '../../api.ts'

/** Swaps the scene's background for another one from public/img/backgrounds. */
export function switchBackground(scene: HTMLElement, backgrounds: string[]) {
    const current = getComputedStyle(scene).backgroundImage
    const others = backgrounds.filter((file) => !current.includes(`/${file}`))
    if (!others.length) return
    const next = others[Math.floor(Math.random() * others.length)]
    scene.style.backgroundImage = `url('/img/backgrounds/${next}')`
    // Picks Submit's colours for it (scene2.css).
    scene.dataset.background = next
}

/** Swaps the scene's background for another random one from public/img/backgrounds. */
export async function changeBackground(scene: HTMLElement) {
    switchBackground(scene, await fetchImages('backgrounds'))
}
