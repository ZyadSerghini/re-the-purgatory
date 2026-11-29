import type { QuestionEntry } from '../shared/types.ts'

// Add a question by appending an entry. Answers never leave the server.
// Matching ignores case, spaces and the words "in", "the", "and" (see normalize in api.ts).
// Questions are shared by both scenes unless `scene` restricts them to one. A question
// solved in scene 1 never comes back in scene 2.
// Placeholder questions (Attack on Titan) until the real ones are written.
const questions: QuestionEntry[] = [
    { question: 'Eren', answer: 'eren' },
    { question: 'Mikasa', answer: 'mikasa' },
    { question: 'Armin', answer: 'armin' },
    { question: 'Levi', answer: 'levi' },
    { question: 'Erwin', answer: 'erwin' },
    { question: 'Hange', answer: 'hange' },
    { question: 'Annie', answer: 'annie' },
    { question: 'Reiner', answer: 'reiner' },
    { question: 'Jean', answer: 'jean' },
    { question: 'Sasha', answer: 'sasha' },
    { question: 'Connie', answer: 'connie' },
    { question: 'Historia', answer: 'historia' },
    { question: 'Zeke', answer: 'zeke', scene: 2 },
    { question: 'Pieck', answer: 'pieck', scene: 2 },
]

export default questions
