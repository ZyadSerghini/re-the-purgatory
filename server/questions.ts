import type { QuestionEntry } from '../shared/types.ts'

// Add a question by appending an entry. Answers never leave the server.
// Matching ignores case, spaces and the words "in", "the", "and" (see normalize in api.ts).
// Questions are shared by both scenes unless `scene` restricts them to one. A question
// solved in scene 1 never comes back in scene 2.
// Placeholder questions (Attack on Titan) until the real ones are written.
const questions: QuestionEntry[] = [
    { question: 'What is the 173824981th digit of pi?', answer: '8' },
    {
        question: 'What is the name of the artist whose music is currently blasting your ears?',
        answer: 'lexycat',
    },
    { question: 'How many winning caps were printed in the Pepsi Number Fever scandal?', answer: '800000' },
    { question: 'What is the name of Levi?', answer: 'levi' },
    { question: 'What is the name of Erwin?', answer: 'erwin' },
    { question: 'What is the name of Hange?', answer: 'hange' },
    { question: 'What is the name of Annie?', answer: 'annie' },
    { question: 'What is the name of Reiner?', answer: 'reiner' },
    { question: 'What is the name of Jean?', answer: 'jean' },
    { question: 'What is the name of Sasha?', answer: 'sasha' },
    { question: 'What is the name of Connie?', answer: 'connie' },
    { question: 'What is the name of Historia?', answer: 'historia' },
    { question: 'What is the name of Ymir?', answer: 'ymir' },
    { question: 'What is the name of Bertolt?', answer: 'bertolt' },
    { question: 'What is the name of Porco?', answer: 'porco' },
    { question: 'What is the name of Falco?', answer: 'falco' },
    { question: 'What is the name of Gabi?', answer: 'gabi' },
    { question: 'What is the name of Floch?', answer: 'floch' },
    { question: 'What is the name of Kenny?', answer: 'kenny' },
    { question: 'What is the name of Marco?', answer: 'marco' },
    { question: 'What is the name of Zeke?', answer: 'zeke', scene: 2 },
    { question: 'What is the name of Pieck?', answer: 'pieck', scene: 2 },
]

export default questions
