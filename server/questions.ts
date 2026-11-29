import type { QuestionEntry } from '../shared/types.ts'

// Add a question by appending an entry. Answers never leave the server.
// Matching ignores case, spaces and the words "in", "the", "and" (see normalize in api.ts).
const questions: QuestionEntry[] = [
    { question: 'What is the main danger of the 368th floor of the Backrooms?', answer: 'fire' },
    { question: 'In <em>MyHouse.wad</em>, where can the player find the D20 die?', answer: 'pool' },
    {
        question: "What is the name of 'victim one' in <em>Mandela Catalogue</em> Vol. 1?",
        answer: 'mark',
    },
    {
        question:
            'What disease is portrayed by the <em>Everywhere at the End of Time</em> musical album?',
        answer: 'alzheimer',
    },
    {
        question: 'What is the name of the 18th character introduced in <em>Too Many Cooks</em>?',
        answer: 'smarf',
    },
    {
        question: "What is the name of Beelzebub's third piece of art in <em>Sally Face</em>?",
        answer: 'trapanrot',
    },
    {
        question: 'How long did the Hawaiians think they were going to die in 2018?',
        answer: '38 minutes and 13 seconds',
    },
    {
        question: "What is the Twin's Husband phone number in <em>No, I'm not a Human</em>?",
        answer: '060-171',
    },
    { question: 'What skill does Sunny learn after jumping in the lake?', answer: 'persist' },
    { question: 'What word instantly breaks down Kotoko Utsugi?', answer: 'gentle' },
    {
        question:
            "What is the first name of the traumatized orphan photographed by David 'Chim' Seymour after being asked to draw 'home'?",
        answer: 'tereska',
    },
    {
        question: 'In <em>Iron Lung</em>, how many points of interest must the player photograph?',
        answer: '10',
    },
    {
        question:
            'What is the name of the actress that plays the witch in the 847th episode of <em>Sesame Street</em>?',
        answer: 'margaret hamilton',
    },
]

export default questions
