import { lazy } from 'react'

// The dev-only mod menu (EventRulesPanel.tsx). In the production build this is null and the
// menu's code isn't included at all.
// It lives in its own module, which doesn't import events.json: every save rewrites that file
// and makes the dev server re-run the modules that import it. Created there, the lazy component
// would be new each time, and React would throw the menu away and rebuild it (a flicker).
export const ModMenu = import.meta.env.DEV ? lazy(() => import('./EventRulesPanel.tsx')) : null
