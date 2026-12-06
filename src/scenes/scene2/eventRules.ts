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

/** The one-shot events (the mod menu's buttons), which a correct answer can also trigger. */
export const ONE_SHOT: string[] = rules.oneShot

/**
 * Escalation (events.json `levels`): one value per level, in the order of `scores`. The level
 * is the last threshold the score has reached.
 */
export const LEVELS = rules.levels
export const levelOf = (score: number) => LEVELS.scores.filter((from) => score >= from).length - 1

/**
 * Events that a correct answer can trigger by themselves (events.json `auto`): from `from`
 * correct answers on, at most once per `cooldown` seconds (none if omitted).
 */
export const AUTO: {
    every: number
    step: number
    events: Record<
        string,
        {
            from: number
            cooldown?: number
            cooldownQuestions?: number
            every?: number
            questions?: number[]
        }
    >
    extra: { every: number; base: number; step: number; max: number }
} = rules.auto

/**
 * Chance per correct answer that an auto event comes up: `step` for every `every` correct answers
 * (the event's own `every` if it has one).
 */
export const autoChance = (score: number, every = AUTO.every) =>
    AUTO.step * Math.floor(score / every)

/**
 * How many switches a switch event does: one, plus one more for each roll that wins. Each roll's
 * chance is `base` and grows by `step` for every `every` correct answers, up to `max` switches.
 */
export const switchCount = (score: number) => {
    const { every, base, step, max } = AUTO.extra
    const chance = Math.min(1, base + step * Math.floor(score / every))
    let count = 1
    while (count < max && Math.random() < chance) count++
    return count
}
