import type { QuestionEntry } from '../shared/types.ts'

// Add a question by appending an entry. Answers never leave the server.
// Matching ignores case, spaces and the words "in", "the", "and" (see normalize in api.ts).
// Questions are shared by both scenes unless `scene` restricts them to one. A question
// solved in scene 1 never comes back in scene 2. The game needs at least 20 (scene 2's target)
// plus a few spare.
const questions: QuestionEntry[] = [
    // From The Purgatory v1.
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

    // Added for v2 (same theme) to reach 20+; replace with your own whenever you like.
    {
        question: 'Which SCP moves whenever nobody is looking at it? (number only)',
        answer: '173',
    },
    {
        question: "What is the Purple Guy's last name in <em>Five Nights at Freddy's</em>?",
        answer: 'afton',
    },
    {
        question:
            'What is the faceless figure stalking the cast of <em>Marble Hornets</em> called?',
        answer: 'the operator',
    },
    { question: "What is the name of Sunny's sister in <em>OMORI</em>?", answer: 'mari' },
    {
        question: "Which creepypasta killer tells his victims to 'go to sleep'?",
        answer: 'jeff the killer',
    },
    {
        question: "Which creepypasta is about a haunted cartridge of <em>Majora's Mask</em>?",
        answer: 'ben drowned',
    },
    {
        question: "What is the name of the TV station in Kris Straub's analog horror series?",
        answer: 'local 58',
    },
    {
        question:
            'In <em>Doki Doki Literature Club</em>, which club member knows she is in a game?',
        answer: 'monika',
    },
    {
        question:
            'In <em>Undertale</em>, what is the name of the flower that greets you at the start?',
        answer: 'flowey',
    },
]

export default questions
