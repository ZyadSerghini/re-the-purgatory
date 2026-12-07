import type { QuestionEntry } from '../shared/types.ts'

// Add a question by appending an entry. Answers never leave the server.
// Matching ignores case, punctuation, spaces and the words "in", "the", "and" (normalize in api.ts).
// Questions are shared by both scenes unless `scene` restricts them to one. A question
// solved in scene 1 never comes back in scene 2.
const questions: QuestionEntry[] = [
    {
        question: 'What are the 9 numbers that follow the 129072251th digit of pi?',
        answer: '123721609',
    },
    {
        question: 'What is the name of the artist whose music is currently blasting your ears?',
        answer: 'lexycat',
        scene: 2,
    },
    {
        question: 'How many winning caps were printed in the Pepsi Number Fever scandal?',
        answer: '800000',
    },
    {
        question:
            'What is the model of the car parked in the 33rd parking spot in 7 Aleea Saturn, Deva, Romania?',
        answer: 'logan',
    },
    { question: 'What is the 114th track of the losercore playlist?', answer: 'exhale' },
    {
        question: 'What was the first word of the question before this one?',
        answer: '',
        derived: 'previousFirstWord',
    },
    { question: 'How many answers did you get wrong so far?', answer: '', derived: 'wrongAnswers' },
    {
        question: 'How many questions did you get right so far?',
        answer: '',
        derived: 'rightAnswers',
    },
    {
        question:
            "What is the latest video released on PewDiePie's channel as of November 6, 2013?",
        answer: 'BROKE BACK ZAMBIES! (State of Decay)',
    },
    { question: 'What world is spelled incorrectly in this question?', answer: 'world' },
    {
        question: 'Name the purple minimarket located at 408 Jr. Manco Inca, Tarapoto, Peru',
        answer: 'reiner',
    },
    {
        question: 'What sentence is pronounced at 1:13:36 of Lord of the Flies?',
        answer: "why didn't it work?",
    },
    {
        question:
            'What word is at page 48 of book "pobewqj ixydpdgdtssifrq.i" in the library of Babel?',
        answer: 'void',
    },
    {
        question:
            'What is the pull request number of the earliest commit of the React repo on May 19, 2016?',
        answer: '6801',
    },
    {
        question:
            'What is the name of the scandal caused by a famous soda company in the Phillipines?',
        answer: 'pepsi number fever',
    },
    {
        question: 'What is the name shared by 2 female characters in Attack On Titan?',
        answer: 'ymir',
    },
    {
        question: "What was Wiktionary's Word of the Day on January 13, 2020?",
        answer: 'vim',
    },

    {
        question: "What was English Wikipedia's featured article on March 13, 2009?",
        answer: 'megatokyo',
    },
    {
        question: 'What is the last name of the author of Project Gutenberg eBook #31337?',
        answer: 'prittwitz',
    },
    { question: 'What game has the Steam app ID 211820?', answer: 'starbound' },
    {
        question:
            'On the oldest Wayback Machine snapshot of the OMORI story page, what is the second image called?',
        answer: 'under',
    },
    { question: 'What is the last word of the alt text of xkcd #1846?', answer: 'perfectly' },
    { question: 'Who posted Hacker News item #77777?', answer: 'zach' },
    { question: 'What is the name of asteroid number 6666?', answer: 'fro' },
    { question: 'What satellite has the NORAD catalog number 27424?', answer: 'aqua' },
    {
        question: 'What is the title of object #503940 in the Metropolitan Museum of Art?',
        answer: 'double whistle',
    },
    {
        question: 'What is the last name of the author of arXiv paper 0905.2093?',
        answer: 'zenchuk',
    },
    {
        question: 'OEIS sequence A262079 is about palindromes in which base?',
        answer: '60',
    },
    {
        question: 'What kind of bacteria is Project Euler problem #666 about?',
        answer: 'polymorphic',
    },
    { question: 'Who is the artist of Deezer track 3135556?', answer: 'daft punk' },
    {
        question: 'Which service does IANA register on port 31337?',
        answer: 'eldim',
    },
    {
        question:
            'What is the name of card #77 of the Magic: The Gathering set Champions of Kamigawa?',
        answer: 'part the veil',
    },
    {
        question: 'What is the title of the 2nd episode of Eerie, Indiana?',
        answer: 'the retainer',
    },
    {
        question: 'Python PEP 313 proposed adding which kind of numeral literals?',
        answer: 'roman',
    },
    {
        question: 'Which brand makes the product with the barcode 8714100635674?',
        answer: 'magnum',
    },
    {
        question: 'Who played white in the game behind Lichess puzzle 00008?',
        answer: 'nelubin',
    },
    { question: 'In which ward is the UK postcode YO24 1AB?', answer: 'micklegate' },
    {
        question: 'Which web server is affected by CVE-2017-17562?',
        answer: 'goahead',
    },
    {
        question: 'In which town is the airfield with the identifier 00AK?',
        answer: 'anchor point',
    },
    { question: 'What dish has the ID 52811 on TheMealDB?', answer: 'ribollita' },
    {
        question: 'In which city was the car with the VIN 1HGCM82633A004352 built?',
        answer: 'marysville',
    },
    {
        question: 'Which studio animated the anime with the AniList ID 9756?',
        answer: 'shaft',
    },
    {
        question: 'Who published the first version of the Rust crate cowsay on crates.io?',
        answer: 'prabirshrestha',
    },
    {
        question: 'What was the ECB exchange rate from euros to Romanian lei on March 3, 2015?',
        answer: '4.4563',
    },
    {
        question: 'What is the scientific name of the species in iNaturalist observation #1000?',
        answer: 'doto amyra',
    },
    { question: 'Who finished 13th at the 1994 Pacific Grand Prix?', answer: 'wendlinger' },
    {
        question:
            'Near which Romanian town was the USGS earthquake usb000sz38 of November 22, 2014?',
        answer: 'panciu',
    },
    { question: 'Who set the speedrun.com run y9qevjkz?', answer: 'yourboijuan' },
    {
        question: 'In which town was the baseball player with the MLB ID 571578 born?',
        answer: 'clay',
    },
    {
        question: 'Which company made congolese women dependent on their powedered milk?',
        answer: 'nestle',
    },
    { question: 'What was the Wordle answer on January 19, 2023?', answer: 'mucky' },
    {
        question: 'What is the last word of the title of Stack Overflow question #1000000?',
        answer: 'processing',
    },
    { question: 'Which animal is UniProt entry P12345 from?', answer: 'rabbit' },
    { question: 'What compound has the PubChem CID 6000?', answer: 'tubocurarine' },
    {
        question: 'Which genus has the taxon number 40000 in the Paleobiology Database?',
        answer: 'aquiladelphis',
    },
    { question: 'What does color.pizza name the colour #C0FFEE?', answer: 'arabica mint' },
    { question: 'What is the last name of the author of RFC 4321?', answer: 'sparks' },
    {
        question: 'What is the scientific name of the plant in Protein Data Bank entry 5XNL?',
        answer: 'pisum sativum',
    },
    { question: 'What is the brand name of the drug with the NDC 0002-7510?', answer: 'humalog' },
    { question: 'Which city is NOAA tide station 9452210 in?', answer: 'juneau' },
    { question: 'Which League of Legends champion has the key 427?', answer: 'ivern' },
    {
        question: 'What is the last word of the summary of Mozilla Bugzilla bug 100000?',
        answer: 'celebrate',
    },
    {
        question: 'What is the last name of the laureate with ID 777 in the Nobel Prize API?',
        answer: 'politzer',
    },
    {
        question:
            "Which constituency did member 1500 of the UK Parliament's Members API last sit for?",
        answer: 'chipping barnet',
    },
    {
        question: 'What is the last name of the first author of PubMed article 4242424?',
        answer: 'mebs',
    },
    { question: 'Which company holds the autonomous system AS29447?', answer: 'scaleway' },
    { question: 'Which Pokemon move has the ID 777 in PokeAPI?', answer: 'decorate' },
    {
        question: 'What is the last word of the name of Unicode character U+A9C1?',
        answer: 'rerenggan',
    },
    {
        question: 'What is the first word of the company assigned the MAC address prefix 00:1A:2B?',
        answer: 'ayecom',
    },
    { question: 'What place is OpenStreetMap node 26819236?', answer: 'san francisco' },
    { question: 'Which language has the ISO 639-3 code tvd?', answer: 'tsuvadi' },
    { question: 'Which company has the SEC CIK 1000180?', answer: 'sandisk' },
    { question: 'Which mining pool mined Bitcoin block 500000?', answer: 'btc.com' },
    { question: 'Who shared Scratch project #1000000?', answer: 'wmh3com' },
    { question: 'Who designed the Google Font Bigshot One?', answer: 'gesine todt' },
    { question: 'Which area of London is TfL BikePoint 123 in?', answer: 'finsbury' },
    {
        question: "Which city is Angry Hank's Microbrewery in, according to Open Brewery DB?",
        answer: 'billings',
    },
    {
        question: 'Which volcano has the number 252110 in the Global Volcanism Program?',
        answer: 'bamus',
    },
]

export default questions
