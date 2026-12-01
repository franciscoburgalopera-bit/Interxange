import type { Lang } from './types';

/** Levels the quick check can place someone in. C2 is out of scope for a 5-minute test. */
export const CHECK_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type CheckLevel = (typeof CHECK_LEVELS)[number];

export type Topic =
  | 'basics' | 'present' | 'past' | 'future' | 'articles' | 'prepositions' | 'pronouns' | 'comparatives'
  | 'conditionals' | 'subjunctive' | 'modals' | 'reported' | 'phrasal' | 'connectors' | 'idioms' | 'vocabulary' | 'verbforms';

export interface CheckItem {
  id: string;
  level: CheckLevel;
  topic: Topic;
  /** Sentence with ___ where the answer goes. */
  q: string;
  /** The correct option first; the screen shuffles them. */
  options: [string, string, string, string];
}

/**
 * A short, unofficial placement check: three questions per level, one sentence each.
 * It only estimates a range to guide what to practise; it is not an exam.
 */
export const LEVEL_CHECK: Record<Lang, CheckItem[]> = {
  es: [
    { id: 'es1', level: 'A1', topic: 'basics', q: 'Yo ___ de México.', options: ['soy', 'estoy', 'es', 'eres'] },
    { id: 'es2', level: 'A1', topic: 'present', q: 'Nosotros ___ en una oficina.', options: ['trabajamos', 'trabajan', 'trabajo', 'trabajáis'] },
    { id: 'es3', level: 'A1', topic: 'articles', q: 'Me gusta ___ música.', options: ['la', 'el', 'los', 'un'] },
    { id: 'es4', level: 'A2', topic: 'past', q: 'Ayer ___ al cine con mis amigos.', options: ['fui', 'voy', 'iré', 'vaya'] },
    { id: 'es5', level: 'A2', topic: 'basics', q: 'La sopa ___ muy caliente, espera un poco.', options: ['está', 'es', 'hay', 'tiene'] },
    { id: 'es6', level: 'A2', topic: 'pronouns', q: '¿Has visto a Ana? Sí, ___ vi ayer.', options: ['la', 'le', 'lo', 'se'] },
    { id: 'es7', level: 'B1', topic: 'subjunctive', q: 'Espero que ___ buen tiempo mañana.', options: ['haga', 'hace', 'hará', 'hizo'] },
    { id: 'es8', level: 'B1', topic: 'past', q: 'Cuando era niño, ___ al parque todos los días.', options: ['iba', 'fui', 'voy', 'había ido'] },
    { id: 'es9', level: 'B1', topic: 'prepositions', q: 'Este regalo es ___ ti.', options: ['para', 'por', 'a', 'de'] },
    { id: 'es10', level: 'B2', topic: 'conditionals', q: 'Si ___ más tiempo, aprendería otro idioma.', options: ['tuviera', 'tengo', 'tendría', 'tenga'] },
    { id: 'es11', level: 'B2', topic: 'subjunctive', q: 'No creo que ___ razón.', options: ['tengas', 'tienes', 'tendrás', 'has tenido'] },
    { id: 'es12', level: 'B2', topic: 'connectors', q: 'No estudió nada; ___, aprobó el examen.', options: ['sin embargo', 'por eso', 'además', 'es decir'] },
    { id: 'es13', level: 'C1', topic: 'conditionals', q: 'Si me lo hubieras dicho, te ___.', options: ['habría ayudado', 'había ayudado', 'ayudé', 'habré ayudado'] },
    { id: 'es14', level: 'C1', topic: 'idioms', q: 'Cuando dijo eso en la reunión, metió ___ y todos se enfadaron.', options: ['la pata', 'la mano', 'el pie', 'la cabeza'] },
    { id: 'es15', level: 'C1', topic: 'vocabulary', q: 'Tras el accidente, el conductor salió ___: no se hizo ni un rasguño.', options: ['ileso', 'ilegal', 'ilustre', 'inerte'] },
  ],
  en: [
    { id: 'en1', level: 'A1', topic: 'basics', q: 'She ___ a teacher.', options: ['is', 'are', 'am', 'be'] },
    { id: 'en2', level: 'A1', topic: 'present', q: 'He ___ coffee every morning.', options: ['drinks', 'drink', 'drinking', 'is drink'] },
    { id: 'en3', level: 'A1', topic: 'prepositions', q: 'I was born ___ 1995.', options: ['in', 'on', 'at', 'of'] },
    { id: 'en4', level: 'A2', topic: 'past', q: 'Last weekend we ___ to the beach.', options: ['went', 'go', 'have gone', 'were go'] },
    { id: 'en5', level: 'A2', topic: 'comparatives', q: 'My sister is ___ than me.', options: ['taller', 'more tall', 'tallest', 'the taller'] },
    { id: 'en6', level: 'A2', topic: 'future', q: 'Look at those clouds! It ___ rain.', options: ['is going to', 'will to', 'going', 'goes to'] },
    { id: 'en7', level: 'B1', topic: 'past', q: 'I ___ in London since 2019.', options: ['have lived', 'live', 'lived', 'am living'] },
    { id: 'en8', level: 'B1', topic: 'conditionals', q: 'If it rains tomorrow, we ___ at home.', options: ['will stay', 'would stay', 'stayed', 'would have stayed'] },
    { id: 'en9', level: 'B1', topic: 'modals', q: 'You ___ wear a seatbelt. It’s the law.', options: ['must', 'might', 'could', 'would'] },
    { id: 'en10', level: 'B2', topic: 'conditionals', q: 'If I ___ you, I would accept the offer.', options: ['were', 'am', 'will be', 'had'] },
    { id: 'en11', level: 'B2', topic: 'reported', q: 'She told me she ___ tired.', options: ['was', 'be', 'being', 'will'] },
    { id: 'en12', level: 'B2', topic: 'phrasal', q: 'Can you ___ my cat while I’m away?', options: ['look after', 'look for', 'look up', 'look into'] },
    { id: 'en13', level: 'C1', topic: 'conditionals', q: 'If she had taken the job, she ___ in Paris now.', options: ['would be living', 'would have lived', 'will live', 'lives'] },
    { id: 'en14', level: 'C1', topic: 'idioms', q: 'Don’t worry about the exam, it’ll be a piece of ___.', options: ['cake', 'bread', 'pie', 'sugar'] },
    { id: 'en15', level: 'C1', topic: 'connectors', q: '___ the bad weather, the match went ahead.', options: ['Despite', 'Although', 'However', 'Even'] },
  ],
  pt: [
    { id: 'pt1', level: 'A1', topic: 'basics', q: 'Eu ___ brasileiro.', options: ['sou', 'estou', 'é', 'és'] },
    { id: 'pt2', level: 'A1', topic: 'present', q: 'Nós ___ português.', options: ['falamos', 'falam', 'falo', 'fala'] },
    { id: 'pt3', level: 'A1', topic: 'articles', q: '___ casa é grande.', options: ['A', 'O', 'Os', 'Um'] },
    { id: 'pt4', level: 'A2', topic: 'past', q: 'Ontem eu ___ ao mercado.', options: ['fui', 'vou', 'irei', 'vá'] },
    { id: 'pt5', level: 'A2', topic: 'basics', q: 'Hoje eu ___ cansado.', options: ['estou', 'sou', 'tenho', 'há'] },
    { id: 'pt6', level: 'A2', topic: 'prepositions', q: 'Moro ___ São Paulo.', options: ['em', 'no', 'na', 'de'] },
    { id: 'pt7', level: 'B1', topic: 'subjunctive', q: 'Espero que você ___ bem.', options: ['esteja', 'está', 'estará', 'estava'] },
    { id: 'pt8', level: 'B1', topic: 'past', q: 'Quando eu era criança, ___ futebol todos os dias.', options: ['jogava', 'joguei', 'jogo', 'jogarei'] },
    { id: 'pt9', level: 'B1', topic: 'pronouns', q: 'Eu vi a Ana e ___ cumprimentei.', options: ['a', 'lhe', 'o', 'se'] },
    { id: 'pt10', level: 'B2', topic: 'conditionals', q: 'Se eu ___ dinheiro, viajaria pelo mundo.', options: ['tivesse', 'tenho', 'tiver', 'teria'] },
    { id: 'pt11', level: 'B2', topic: 'subjunctive', q: 'Quando você ___ ao Brasil, me avise.', options: ['vier', 'vem', 'vir', 'viria'] },
    { id: 'pt12', level: 'B2', topic: 'connectors', q: 'Ele estudou muito; ___, não passou na prova.', options: ['mesmo assim', 'por isso', 'além disso', 'ou seja'] },
    { id: 'pt13', level: 'C1', topic: 'verbforms', q: 'É importante nós ___ cedo amanhã.', options: ['sairmos', 'saímos', 'sairíamos', 'saíssemos'] },
    { id: 'pt14', level: 'C1', topic: 'idioms', q: 'Ele ficou ___ quando soube da notícia: não conseguia acreditar.', options: ['de queixo caído', 'de mão cheia', 'de olho grande', 'de cabeça cheia'] },
    { id: 'pt15', level: 'C1', topic: 'vocabulary', q: 'Apesar do acidente, o motorista saiu ___, sem nenhum arranhão.', options: ['ileso', 'ilegal', 'ilustre', 'inerte'] },
  ],
  fr: [
    { id: 'fr1', level: 'A1', topic: 'basics', q: 'Je ___ étudiant.', options: ['suis', 'es', 'est', 'ai'] },
    { id: 'fr2', level: 'A1', topic: 'present', q: 'Nous ___ à Paris.', options: ['habitons', 'habitez', 'habitent', 'habite'] },
    { id: 'fr3', level: 'A1', topic: 'articles', q: 'J’aime ___ chocolat.', options: ['le', 'la', 'un', 'du'] },
    { id: 'fr4', level: 'A2', topic: 'past', q: 'Hier, nous ___ allés au cinéma.', options: ['sommes', 'avons', 'étions', 'serons'] },
    { id: 'fr5', level: 'A2', topic: 'prepositions', q: 'J’habite ___ France.', options: ['en', 'à', 'au', 'dans'] },
    { id: 'fr6', level: 'A2', topic: 'pronouns', q: 'Tu connais Marie ? Oui, je ___ connais bien.', options: ['la', 'lui', 'le', 'leur'] },
    { id: 'fr7', level: 'B1', topic: 'past', q: 'Quand j’étais petit, je ___ au parc tous les jours.', options: ['jouais', 'ai joué', 'joue', 'jouerai'] },
    { id: 'fr8', level: 'B1', topic: 'subjunctive', q: 'Il faut que tu ___ tes devoirs.', options: ['fasses', 'fais', 'feras', 'faisais'] },
    { id: 'fr9', level: 'B1', topic: 'future', q: 'Demain, il ___ beau, d’après la météo.', options: ['fera', 'faisait', 'a fait', 'ferait'] },
    { id: 'fr10', level: 'B2', topic: 'conditionals', q: 'Si j’avais le temps, j’___ une autre langue.', options: ['apprendrais', 'apprendrai', 'apprenais', 'apprenne'] },
    { id: 'fr11', level: 'B2', topic: 'subjunctive', q: 'Bien qu’il ___ tard, nous sommes sortis.', options: ['soit', 'est', 'était', 'sera'] },
    { id: 'fr12', level: 'B2', topic: 'pronouns', q: 'Tu as des frères ? Oui, j’___ ai deux.', options: ['en', 'y', 'les', 'leur'] },
    { id: 'fr13', level: 'C1', topic: 'conditionals', q: 'Si tu m’avais prévenu, je ___ venu.', options: ['serais', 'aurais', 'étais', 'serai'] },
    { id: 'fr14', level: 'C1', topic: 'idioms', q: 'Il pleut ___ : prends ton parapluie.', options: ['des cordes', 'des chats', 'des seaux', 'des pierres'] },
    { id: 'fr15', level: 'C1', topic: 'connectors', q: '___ ses efforts, il n’a pas réussi.', options: ['Malgré', 'Bien que', 'Pourtant', 'Car'] },
  ],
};

export interface CheckAnswer { id: string; picked: string | null; right: boolean }

export interface CheckResult {
  lang: Lang;
  at: number;
  /** Highest level passed (2 of 3 right), or null if none. */
  low: CheckLevel | null;
  /** Next level up, where it stopped; null when every level was passed. */
  high: CheckLevel | null;
  mastered: Topic[];
  review: Topic[];
  learn: Topic[];
  right: number;
  total: number;
  answers: CheckAnswer[];
}

/** Turns the answers into a level range and three topic lists: mastered, to review, to learn. */
export function scoreCheck(lang: Lang, answers: CheckAnswer[]): CheckResult {
  const items = LEVEL_CHECK[lang];
  const byId = new Map(items.map((i) => [i.id, i]));
  let low: CheckLevel | null = null;
  let stoppedAt: CheckLevel | null = null;
  for (const level of CHECK_LEVELS) {
    const asked = answers.filter((a) => byId.get(a.id)?.level === level);
    if (!asked.length) break;
    if (asked.filter((a) => a.right).length >= 2) low = level;
    else { stoppedAt = level; break; }
  }
  const nextIdx = low ? CHECK_LEVELS.indexOf(low) + 1 : 0;
  const high = stoppedAt ?? (nextIdx < CHECK_LEVELS.length ? CHECK_LEVELS[nextIdx] : null);

  const right = new Map<Topic, number>();
  const wrong = new Map<Topic, number>();
  for (const a of answers) {
    const topic = byId.get(a.id)!.topic;
    const m = a.right ? right : wrong;
    m.set(topic, (m.get(topic) ?? 0) + 1);
  }
  const topics = new Set<Topic>([...right.keys(), ...wrong.keys()]);
  const mastered = [...topics].filter((t) => !wrong.get(t));
  const review = [...topics].filter((t) => wrong.get(t) && right.get(t));
  const learn = new Set<Topic>([...topics].filter((t) => wrong.get(t) && !right.get(t)));
  // Topics of the level just above where the check stopped are the natural next things to learn.
  const aboveIdx = stoppedAt ? CHECK_LEVELS.indexOf(stoppedAt) + 1 : -1;
  if (aboveIdx > 0 && aboveIdx < CHECK_LEVELS.length) {
    items.filter((i) => i.level === CHECK_LEVELS[aboveIdx]).forEach((i) => { if (!topics.has(i.topic)) learn.add(i.topic); });
  }
  return {
    lang, at: Date.now(), low, high,
    mastered, review, learn: [...learn],
    right: answers.filter((a) => a.right).length, total: answers.length, answers,
  };
}
