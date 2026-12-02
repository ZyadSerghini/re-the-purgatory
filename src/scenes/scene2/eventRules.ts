import rules from './events.json'
import { keepCompatible, type Pair } from './overlap.ts'

// Scene 2 events (events.json): the ones switched on (`active`), every event with a short
// description, and the pairs that can't run at the same time. The dev mod menu
// (EventRulesPanel.tsx) edits `active` and the pairs and saves events.json.

/** The events switched on, in the order they were turned on (earlier ones win conflicts). */
export const ACTIVE_EVENTS: string[] = rules.active

/** The requested events minus those that can't overlap with one requested earlier. */
export const compatibleEvents = (requested: string[]) =>
    keepCompatible(requested, rules.incompatible as Pair[])
