// Scene 2's cursor, from the "Weirdcore flying eye" set (public/cursors/CREDITS.txt) and two
// animated ones. From a correct-answer score on, a cursor replaces the one before it. The
// animated ones are one image, so they're used for both arrow and link.
const CURSORS = [
    { from: 0, arrow: '/cursors/eye-arrow.webp', link: '/cursors/eye-link.webp' },
    { from: 7, arrow: '/cursors/cursor2.webp', link: '/cursors/cursor2.webp' },
    { from: 14, arrow: '/cursors/cursor3.webp', link: '/cursors/cursor3.webp' },
] as const

// Over these the link cursor shows instead of the arrow.
const LINKS = 'button:not(:disabled)'

export type CursorKind = 'arrow' | 'link'

/** Which cursor shows over `element`. */
export const cursorKind = (element: Element | null): CursorKind =>
    element?.closest(LINKS) ? 'link' : 'arrow'

/** The image for a cursor kind at a score. */
export const cursorSrc = (kind: CursorKind, score: number) =>
    CURSORS.filter((cursor) => score >= cursor.from).at(-1)![kind]
