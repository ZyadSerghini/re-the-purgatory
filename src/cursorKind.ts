// The cursor's two looks, from the "Weirdcore flying eye" set (public/cursors/CREDITS.txt).
export const CURSOR_IMAGES = { arrow: '/cursors/eye-arrow.webp', link: '/cursors/eye-link.webp' }
// Over these the link cursor shows instead of the arrow.
const LINKS = 'button:not(:disabled), #enter'

export type CursorKind = keyof typeof CURSOR_IMAGES

/** Which cursor shows over `element`. */
export const cursorKind = (element: Element | null): CursorKind =>
    element?.closest(LINKS) ? 'link' : 'arrow'
