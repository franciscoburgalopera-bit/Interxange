import type { Card, Conversation, EventItem, Question, Room, User } from './types';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const now = Date.now();
const ago = (ms: number) => now - ms;
const atHour = (days: number, hour: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.getTime(); };

/** The person using the app. Editable from Profile → Edit and Settings. */
export const ME: User = {
  id: 'me',
  name: 'Alex Morgan',
  photo: '/photos/alex.jpg',
  tone: '#CFCBC4',
  country: 'us',
  native: ['en'],
  learning: [{ lang: 'es', level: 'B1' }],
  verified: true,
  online: true,
  age: 29,
  prompts: [
    { key: 'wordILove', answer: 'Serendipity. Ask me about the time a wrong train got me my first job.' },
    { key: 'wantToPractice', answer: 'Ordering at markets without switching to English when it gets fast.' },
  ],
  interests: ['photography', 'hiking', 'film'],
  replyMinutes: 120,
  availability: [
    { day: 0, from: 19, to: 21 },
    { day: 2, from: 19, to: 21 },
    { day: 4, from: 18, to: 20 },
    { day: 5, from: 10, to: 12 },
  ],
  stats: { corrections: 46, answers: 12 },
  voiceIntro: { seconds: 15, script: 'Hi! I’m Alex, from Portland. I love film cameras and long hikes.' },
  joined: '2026-09-02',
};

export const USERS: User[] = [
  {
    id: 'sofia', name: 'Sofía Ramírez', photo: '/photos/sofia.jpg', tone: '#D8CDBF', country: 'mx',
    native: ['es'], learning: [{ lang: 'en', level: 'B2' }], verified: true, online: false, utcOffset: -6,
    prompts: [
      { key: 'wordILove', answer: 'Sobremesa: the conversation that keeps going long after the plates are empty.' },
      { key: 'wantToPractice', answer: 'Phrasal verbs. I never know when to say “get on” or “get over”.' },
    ],
    interests: ['photography', 'hiking', 'cooking'], replyMinutes: 60,
    availability: [{ day: 0, from: 19, to: 21 }, { day: 2, from: 19, to: 21 }, { day: 3, from: 19, to: 21 }],
    stats: { corrections: 212, answers: 58 }, voiceIntro: { seconds: 14, script: '¡Hola! Soy Sofía, de Guadalajara.' }, joined: '2026-03-11',
  },
  {
    id: 'mateo', name: 'Mateo Fernández', photo: '/photos/mateo.jpg', tone: '#C9D0C8', country: 'ar',
    native: ['es'], learning: [{ lang: 'en', level: 'B1' }], verified: false, online: true,
    prompts: [
      { key: 'wantToPractice', answer: 'Small talk before job interviews. I freeze after “nice to meet you”.' },
      { key: 'askMeAbout', answer: 'Why football is basically a religion in Buenos Aires.' },
    ],
    interests: ['football', 'cooking', 'music'], replyMinutes: 20,
    availability: [{ day: 1, from: 18, to: 20 }, { day: 3, from: 18, to: 21 }, { day: 6, from: 11, to: 13 }],
    stats: { corrections: 97, answers: 21 }, voiceIntro: { seconds: 15, script: '¡Buenas! Soy Mateo, de Rosario.' }, joined: '2026-06-20',
  },
  {
    id: 'lucia', name: 'Lucía Ortega', photo: '/photos/lucia.jpg', tone: '#D4C8C1', country: 'es',
    native: ['es'], learning: [{ lang: 'en', level: 'A2' }], verified: true, online: false, utcOffset: 1, age: 31,
    prompts: [{ key: 'askMeAbout', answer: 'Why people in Madrid have dinner at 10 pm, and still go out after.' }],
    interests: ['travel', 'books', 'art'], replyMinutes: 180,
    availability: [{ day: 5, from: 10, to: 13 }, { day: 6, from: 10, to: 13 }],
    stats: { corrections: 64, answers: 40 }, joined: '2026-01-28',
  },
  {
    id: 'camila', name: 'Camila Quispe', photo: '/photos/camila.jpg', tone: '#D4CFC4', country: 'pe',
    native: ['es'], learning: [{ lang: 'en', level: 'B1' }], verified: false, online: false,
    prompts: [{ key: 'wordILove', answer: 'Bacán. It means cool, and nobody outside Peru believes me.' }],
    interests: ['music', 'travel', 'cooking'], replyMinutes: 240,
    availability: [{ day: 1, from: 20, to: 22 }, { day: 4, from: 20, to: 22 }],
    stats: { corrections: 33, answers: 9 }, joined: '2026-08-14',
  },
  {
    id: 'valentina', name: 'Valentina Gómez', tone: '#D9D2C5', country: 'co',
    native: ['es'], learning: [{ lang: 'en', level: 'B2' }], verified: true, online: true,
    prompts: [{ key: 'wantToPractice', answer: 'Presenting my design work in English without reading from notes.' }],
    interests: ['art', 'tech', 'photography'], replyMinutes: 45,
    availability: [{ day: 0, from: 18, to: 20 }, { day: 2, from: 18, to: 20 }],
    stats: { corrections: 18, answers: 4 }, joined: '2026-11-20',
  },
  {
    id: 'ana', name: 'Ana Carvalho', photo: '/photos/ana.jpg', tone: '#D6CABF', country: 'br',
    native: ['pt'], learning: [{ lang: 'en', level: 'B2' }], verified: true, online: true,
    prompts: [{ key: 'wordILove', answer: 'Saudade. There is no clean translation, so let me explain it.' }],
    interests: ['music', 'books', 'travel'], replyMinutes: 30,
    availability: [{ day: 1, from: 19, to: 21 }, { day: 3, from: 19, to: 21 }],
    stats: { corrections: 140, answers: 37 }, joined: '2026-04-02',
  },
  {
    id: 'joao', name: 'João Silva', tone: '#CDD3CC', country: 'pt',
    native: ['pt'], learning: [{ lang: 'en', level: 'B1' }], verified: false, online: false,
    prompts: [{ key: 'askMeAbout', answer: 'The best pastel de nata in Lisbon is not where tourists go.' }],
    interests: ['football', 'cooking', 'film'], replyMinutes: 300,
    availability: [{ day: 5, from: 15, to: 17 }],
    stats: { corrections: 22, answers: 6 }, joined: '2026-10-05',
  },
  {
    id: 'kenji', name: 'Kenji Tremblay', photo: '/photos/kenji.jpg', tone: '#C9D0C8', country: 'ca',
    native: ['fr', 'en'], learning: [{ lang: 'es', level: 'A2' }], verified: true, online: false,
    prompts: [{ key: 'wordILove', answer: 'Dépanneur: in Québec it is the corner shop, and it saves lives at midnight.' }],
    interests: ['tech', 'hiking', 'film'], replyMinutes: 90,
    availability: [{ day: 1, from: 19, to: 21 }, { day: 4, from: 19, to: 21 }],
    stats: { corrections: 76, answers: 15 }, joined: '2026-05-17',
  },
  {
    id: 'elodie', name: 'Élodie Martin', tone: '#D8CFC8', country: 'fr',
    native: ['fr'], learning: [{ lang: 'en', level: 'A2' }], verified: false, online: true,
    prompts: [{ key: 'wantToPractice', answer: 'Understanding British TV without subtitles.' }],
    interests: ['film', 'books', 'art'], replyMinutes: 60,
    availability: [{ day: 2, from: 20, to: 22 }],
    stats: { corrections: 12, answers: 3 }, joined: '2026-11-01',
  },
  {
    id: 'awa', name: 'Awa Diop', tone: '#CFC6BB', country: 'sn',
    native: ['fr'], learning: [{ lang: 'en', level: 'B1' }], verified: true, online: false,
    prompts: [{ key: 'askMeAbout', answer: 'Thiéboudienne, and why the rice at the bottom is the best part.' }],
    interests: ['cooking', 'music', 'travel'], replyMinutes: 120,
    availability: [{ day: 6, from: 14, to: 16 }],
    stats: { corrections: 41, answers: 11 }, joined: '2026-07-09',
  },
];

export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: 'c-sofia', userId: 'sofia', unread: 0, status: 'active',
    messages: [
      { id: 'm1', from: 'sofia', kind: 'text', lang: 'es', at: ago(32 * MIN), text: '¡Hola, Alex! Vi que te gusta la fotografía analógica. ¿Qué cámara usas?', translation: 'Hi Alex! I saw you like film photography. What camera do you use?' },
      { id: 'm2', from: 'me', kind: 'text', lang: 'es', at: ago(29 * MIN), text: 'Uso una Canon AE-1 de mi padre. Yo tengo desde hace diez años.' },
      { id: 'm3', from: 'sofia', kind: 'correction', at: ago(27 * MIN), correction: { original: 'Yo tengo desde hace diez años.', corrected: 'La tengo desde hace diez años.', note: '“Tener” needs its object here: la = la cámara. And you can drop “yo”, the verb already says who.' } },
      { id: 'm4', from: 'sofia', kind: 'voice', at: ago(24 * MIN), lang: 'es', voice: { seconds: 18, transcript: 'Qué bonita cámara. Mi abuelo tenía una parecida, pero nunca aprendí a usarla bien.' }, translation: 'What a beautiful camera. My grandfather had a similar one, but I never learned to use it properly.' },
      { id: 'm5', from: 'sofia', kind: 'text', lang: 'en', at: ago(20 * MIN), text: 'Can I ask you something? Is it correct to say “I am agree”?' },
      { id: 'm6', from: 'me', kind: 'correction', at: ago(18 * MIN), correction: { original: 'I am agree.', corrected: 'I agree.', note: '“Agree” is already a verb, so no “am”: I agree, I don’t agree.', helpful: true } },
    ],
  },
  {
    id: 'c-mateo', userId: 'mateo', unread: 2, status: 'active',
    scheduledCall: { at: atHour(1, 19), minutes: 30, firstLang: 'es' },
    messages: [
      { id: 'n1', from: 'me', kind: 'text', lang: 'es', at: ago(3 * HOUR), text: 'Me gustaría que practicamos mañana por la tarde.' },
      { id: 'n2', from: 'mateo', kind: 'correction', at: ago(2 * HOUR), correction: { original: 'Me gustaría que practicamos mañana por la tarde.', corrected: 'Me gustaría que practicáramos mañana por la tarde.', note: 'After “me gustaría que” we use the past subjunctive: practicáramos.' } },
      { id: 'n3', from: 'mateo', kind: 'text', lang: 'en', at: ago(2 * HOUR - 5 * MIN), text: 'Tomorrow at 7 works for me! We start in Spanish and switch after 15 minutes?' },
    ],
  },
  {
    id: 'c-camila', userId: 'camila', unread: 0, status: 'active',
    messages: [
      { id: 'k1', from: 'me', kind: 'text', lang: 'es', at: ago(DAY + 3 * HOUR), text: '¿Qué música escuchas cuando cocinas?' },
      { id: 'k2', from: 'camila', kind: 'voice', lang: 'es', at: ago(DAY), voice: { seconds: 42, transcript: 'Depende del día. Los domingos pongo cumbia, y cuando estoy cansada, Chabuca Granda.' }, translation: 'It depends on the day. On Sundays I play cumbia, and when I’m tired, Chabuca Granda.' },
    ],
  },
  {
    id: 'c-lucia', userId: 'lucia', unread: 0, status: 'active',
    messages: [
      { id: 'l1', from: 'me', kind: 'text', lang: 'en', at: ago(3 * DAY), text: 'Do you want to do a call this weekend? Half English, half Spanish.' },
      { id: 'l2', from: 'lucia', kind: 'text', lang: 'es', at: ago(3 * DAY - HOUR), text: '¿Te viene bien el sábado a las 11?', translation: 'Does Saturday at 11 work for you?' },
    ],
  },
  {
    id: 'c-valentina', userId: 'valentina', unread: 1, status: 'request',
    messages: [
      { id: 'v1', from: 'valentina', kind: 'text', lang: 'en', at: ago(5 * HOUR), text: 'Hi Alex! I saw you like film photography too. Do you develop your own rolls?' },
    ],
  },
  {
    id: 'c-awa', userId: 'awa', unread: 1, status: 'request',
    messages: [
      { id: 'w1', from: 'awa', kind: 'text', lang: 'en', at: ago(9 * HOUR), text: 'Hello! Your prompt about the wrong train made me laugh. What happened?' },
    ],
  },
];

/** Canned replies used to simulate the partner answering until the real backend exists. */
export const AUTO_REPLIES: Record<string, { text: string; lang: 'es' | 'en' | 'pt' | 'fr'; translation?: string }[]> = {
  sofia: [
    { text: '¡Me encanta! ¿Me mandas una foto que hayas hecho con ella?', lang: 'es', translation: 'I love it! Will you send me a photo you took with it?' },
    { text: 'Your Spanish is getting really natural, by the way.', lang: 'en' },
  ],
  mateo: [{ text: '¡Dale! Mañana hablamos entonces.', lang: 'es', translation: 'Sure! We’ll talk tomorrow then.' }],
  camila: [{ text: '¿Y tú? ¿Cocinas mucho?', lang: 'es', translation: 'And you? Do you cook a lot?' }],
  lucia: [{ text: '¡Perfecto! Te mando el enlace el sábado.', lang: 'es', translation: 'Perfect! I’ll send you the link on Saturday.' }],
  default: [{ text: '¡Qué bien! Cuéntame más.', lang: 'es', translation: 'Great! Tell me more.' }],
};

export const SEED_QUESTIONS: Question[] = [
  {
    id: 'q-cool', lang: 'es', space: 'all', authorId: 'me', at: ago(2 * HOUR),
    title: 'How do you say “cool” in your country?',
    body: 'Like when a friend shows you their new sneakers. Is there one word that works everywhere?',
    answers: [
      { id: 'a1', authorId: 'sofia', word: 'Chido', body: 'Also “qué padre”. Both are casual; with your boss, just say “qué bonito”.', example: '¡Qué chidos tus tenis!', votes: 128, at: ago(100 * MIN) },
      { id: 'a2', authorId: 'mateo', word: 'Copado', body: 'Or “re piola”. “Re” before almost anything makes it stronger.', example: '¡Están re copadas tus zapatillas!', votes: 96, at: ago(90 * MIN) },
      { id: 'a3', authorId: 'lucia', word: 'Guay', body: 'Very common. “Mola” works as a verb: something “mola” when it is cool.', example: '¡Qué guay! Me molan tus zapatillas.', votes: 87, at: ago(80 * MIN) },
      { id: 'a4', authorId: 'camila', word: 'Bacán', body: 'You will hear “chévere” too, all over Latin America.', example: '¡Qué bacanes tus zapatillas!', votes: 54, at: ago(70 * MIN) },
      { id: 'a5', authorId: 'valentina', word: 'Chévere', body: 'In Colombia “bacano” too. “Chimba” exists, but careful: it is very informal.', example: '¡Qué chéveres tus tenis!', votes: 31, at: ago(40 * MIN) },
    ],
  },
  {
    id: 'q-ahorita', lang: 'es', space: 'mx', authorId: 'kenji', at: ago(DAY),
    title: 'Is “ahorita” now, later, or never?',
    body: 'A friend in Mexico said “ahorita voy” and arrived two hours later.',
    answers: [
      { id: 'a6', authorId: 'sofia', body: 'All three, honestly. The tone tells you. “Ahorita ahorita” means right now.', votes: 74, at: ago(20 * HOUR) },
    ],
  },
  {
    id: 'q-usted', lang: 'es', space: 'all', authorId: 'elodie', at: ago(2 * DAY),
    title: 'When do people say “usted” to someone their own age?',
    body: 'In Spain I almost never hear it, but in Colombia I hear it everywhere.',
    answers: [
      { id: 'a7', authorId: 'valentina', body: 'In Colombia “usted” can be warm, even between friends and couples. It is not only formal.', votes: 52, at: ago(40 * HOUR) },
      { id: 'a8', authorId: 'lucia', body: 'In Spain we keep it for older people, doctors, or very formal situations.', votes: 38, at: ago(38 * HOUR) },
    ],
  },
  {
    id: 'q-saudade', lang: 'pt', space: 'all', authorId: 'me', at: ago(4 * DAY),
    title: 'How would you explain “saudade” to a friend?',
    body: 'Every dictionary says “missing someone”, but people tell me it is more than that.',
    answers: [
      { id: 'a9', authorId: 'ana', word: 'Saudade', body: 'It is missing something and loving that you miss it. You can have saudade of a place you still live in.', example: 'Que saudade da praia!', votes: 66, at: ago(3 * DAY) },
      { id: 'a10', authorId: 'joao', body: 'In Portugal it also has a fado feeling: a bit of sadness you do not want to fix.', votes: 29, at: ago(3 * DAY) },
    ],
  },
  {
    id: 'q-tu', lang: 'fr', space: 'all', authorId: 'valentina', at: ago(5 * DAY),
    title: '“Tu” or “vous” with a new coworker?',
    body: 'I start a job in Montréal next month. Is “vous” too cold?',
    answers: [
      { id: 'a11', authorId: 'kenji', body: 'In Québec almost everyone says “tu” at work from day one. “Vous” can sound distant.', votes: 44, at: ago(4 * DAY) },
      { id: 'a12', authorId: 'elodie', body: 'In France, start with “vous” and wait for them to suggest “tu”.', votes: 39, at: ago(4 * DAY) },
      { id: 'a13', authorId: 'awa', body: 'In Senegal, use “vous” with older colleagues; with people your age, “tu” comes fast.', votes: 21, at: ago(4 * DAY) },
    ],
  },
  {
    id: 'q-tea', lang: 'en', space: 'gb', authorId: 'sofia', at: ago(6 * DAY),
    title: 'What does “I’m knackered” mean?',
    body: 'My British coworker says it every Friday.',
    answers: [],
  },
];

export const ROOMS: Room[] = [
  { id: 'r1', lang: 'es', band: 'beginner', title: 'Introduce yourself in 30 seconds', levels: 'A1–A2', hostId: 'lucia', speakers: ['lucia', 'kenji', 'elodie'], listeners: 11 },
  { id: 'r2', lang: 'es', band: 'beginner', title: 'Numbers, prices and the market', levels: 'A2', hostId: 'camila', speakers: ['camila', 'joao'], listeners: 6 },
  { id: 'r3', lang: 'es', band: 'intermediate', title: 'Ordering food in Mexico City', levels: 'B1–B2', hostId: 'sofia', speakers: ['sofia', 'mateo', 'valentina', 'awa'], listeners: 14 },
  { id: 'r4', lang: 'es', band: 'intermediate', title: 'Talk about a film you loved', levels: 'B1', hostId: 'mateo', speakers: ['mateo', 'ana'], listeners: 9 },
  { id: 'r5', lang: 'es', band: 'advanced', title: 'Debate: is “ahorita” a lie?', levels: 'C1', hostId: 'sofia', speakers: ['sofia', 'valentina', 'lucia'], listeners: 30 },
  { id: 'r6', lang: 'pt', band: 'beginner', title: 'Greetings in Brazil vs Portugal', levels: 'A1–A2', hostId: 'ana', speakers: ['ana', 'joao'], listeners: 8 },
  { id: 'r7', lang: 'fr', band: 'intermediate', title: 'Québec French survival kit', levels: 'B1–B2', hostId: 'kenji', speakers: ['kenji', 'elodie'], listeners: 12 },
  { id: 'r8', lang: 'en', band: 'intermediate', title: 'Job interview small talk', levels: 'B1–B2', hostId: 'me', speakers: ['mateo', 'valentina'], listeners: 17 },
];

export const EVENTS: EventItem[] = [
  { id: 'e3', kind: 'discussion', lang: 'es', country: 'es', title: 'Open debate: should social media have age limits?', description: 'A 45-minute debate in Spanish. The host opens with two short positions, then everyone can raise a hand. Intermediate level and up.', at: now - 15 * MIN, minutes: 45, going: 18, hostId: 'lucia', speakers: ['lucia', 'valentina', 'mateo'] },
  { id: 'e5', kind: 'discussion', lang: 'es', country: 'co', title: 'Book club: the first chapter of Cien años de soledad', description: 'Read chapter one before the session. We discuss the characters, the vocabulary that trips people up and how García Márquez writes time.', at: atHour(4, 19), minutes: 60, going: 27, hostId: 'valentina', speakers: ['valentina', 'sofia'] },
  { id: 'e1', kind: 'workshop', lang: 'es', country: 'ar', title: 'Christmas cookie bake-along, live from Rosario', description: 'A family in Rosario bakes on camera and explains each step in Spanish. Bake along from your kitchen; the recipe is sent the day before.', photo: '/photos/baking.jpg', at: atHour(13, 18), minutes: 90, going: 23, hostId: 'mateo' },
  { id: 'e2', kind: 'culture', lang: 'es', country: 'mx', title: 'Las Posadas live: songs, piñatas and ponche', description: 'Streamed from Guadalajara: the songs of Las Posadas, why the piñata has seven points, and how to make ponche.', photo: '/photos/pinata.jpg', at: atHour(17, 20), minutes: 60, going: 41, hostId: 'sofia' },
  { id: 'e6', kind: 'qa', lang: 'en', country: 'ca', title: 'Ask a Canadian: English and French in Montréal', description: 'Bring your questions about Canadian English, switching languages mid-sentence and life in a bilingual city.', at: atHour(6, 18), minutes: 45, going: 31, hostId: 'kenji', speakers: ['kenji'] },
  { id: 'e4', kind: 'culture', lang: 'pt', country: 'br', title: 'Bossa nova lyrics, line by line', description: 'Read and sing two classics slowly, with the meaning behind each line.', at: atHour(9, 19), minutes: 60, going: 18, hostId: 'ana', speakers: ['ana', 'joao'] },
  { id: 'e7', kind: 'workshop', lang: 'fr', country: 'ca', title: 'Le temps des sucres: maple season vocabulary', description: 'The traditions of maple season, the words of the sugar shack, and a short quiz at the end.', at: atHour(20, 17), minutes: 45, going: 15, hostId: 'kenji', speakers: ['kenji', 'elodie'] },
  { id: 'e8', kind: 'discussion', lang: 'fr', country: 'sn', title: 'Café-débat: how is French changing in West Africa?', description: 'An open conversation about new words, Wolof influence and what French sounds like in Dakar today.', at: atHour(5, 20), minutes: 60, going: 22, hostId: 'awa', speakers: ['awa', 'elodie'] },
];

export const SEED_CARDS: Card[] = [
  { id: 'card-1', lang: 'es', front: 'Yo tengo desde hace diez años.', back: 'La tengo desde hace diez años.', note: '“Tener” needs its object: la = la cámara.', source: 'correction', due: ago(HOUR), interval: 1, ease: 2.5, reps: 1 },
  { id: 'card-2', lang: 'es', front: 'Me gustaría que practicamos mañana.', back: 'Me gustaría que practicáramos mañana.', note: 'After “me gustaría que”: past subjunctive.', source: 'correction', due: ago(2 * HOUR), interval: 1, ease: 2.5, reps: 0 },
  { id: 'card-3', lang: 'es', front: 'Estoy aburrido de esperar.', back: 'Estoy harto de esperar.', note: '“Harto de” = fed up with. “Aburrido” = bored.', source: 'correction', due: ago(DAY), interval: 2, ease: 2.4, reps: 2 },
  { id: 'card-4', lang: 'es', front: 'Fui a la tienda para comprar pan ayer.', back: 'Ayer fui a la tienda a comprar pan.', note: 'With verbs of movement, “a” + infinitive sounds more natural.', source: 'correction', due: ago(3 * HOUR), interval: 1, ease: 2.5, reps: 0 },
  { id: 'card-5', lang: 'es', front: 'cool (Mexico)', back: 'chido · qué padre', note: 'From the forum: casual only.', source: 'forum', due: ago(30 * MIN), interval: 1, ease: 2.5, reps: 0 },
  { id: 'card-6', lang: 'es', front: 'Soy emocionado por el viaje.', back: 'Estoy emocionado por el viaje.', note: 'Feelings and temporary states use “estar”.', source: 'correction', due: now + 2 * DAY, interval: 4, ease: 2.6, reps: 3 },
];

export const VISITORS: { userId: string; at: number }[] = [
  { userId: 'valentina', at: ago(40 * MIN) },
  { userId: 'ana', at: ago(3 * HOUR) },
  { userId: 'kenji', at: ago(5 * HOUR) },
  { userId: 'awa', at: ago(DAY) },
  { userId: 'joao', at: ago(2 * DAY) },
  { userId: 'elodie', at: ago(3 * DAY) },
];

export const TIME = { MIN, HOUR, DAY };
