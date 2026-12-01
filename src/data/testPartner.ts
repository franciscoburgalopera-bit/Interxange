import type { Lang, Message, User } from './types';

/**
 * TEMPORARY test partner so the owner can try the chat features (pin, translate, correct,
 * notebook) before real 1:1 chat exists. It lives only in the app, never in Supabase, so no
 * one else sees it. Remove by setting TEST_PARTNER_ENABLED to false (or deleting this file).
 */
export const TEST_PARTNER_ENABLED = true;
export const TEST_PARTNER_ID = 'test-partner';

const PEOPLE: Record<Lang, { name: string; country: string }> = {
  en: { name: 'Emma (prueba)', country: 'gb' },
  es: { name: 'Lucía (prueba)', country: 'es' },
  pt: { name: 'Ana (prueba)', country: 'br' },
  fr: { name: 'Camille (prueba)', country: 'fr' },
};

/** Speaks the language I am practising right now and learns my native one, so it always shows up in Discover. */
export function testPartner(me: User, practising?: Lang): User {
  const lang: Lang = practising && !me.native.includes(practising) ? practising : me.learning[0]?.lang ?? 'en';
  const p = PEOPLE[lang];
  return {
    id: TEST_PARTNER_ID,
    name: p.name,
    tone: '#D9CDBE',
    country: p.country,
    native: [lang],
    learning: [{ lang: me.native.find((l) => l !== lang) ?? (lang === 'es' ? 'en' : 'es'), level: 'B1' }],
    verified: false,
    online: true,
    prompts: [{ key: 'wantToPractice', answer: 'Test profile: replies automatically so you can try the chat.' }],
    interests: me.interests.length ? me.interests.slice(0, 3) : ['travel', 'music', 'film'],
    replyMinutes: 5,
    availability: [{ day: 1, from: 19, to: 21 }, { day: 3, from: 19, to: 21 }, { day: 5, from: 10, to: 12 }],
    stats: { corrections: 0, answers: 0 },
    joined: new Date().toISOString().slice(0, 10),
  };
}

type Reply = { text: string } | { voice: string; seconds: number };

/** Natural replies full of everyday expressions worth pinning. */
const REPLIES: Record<Lang, Reply[]> = {
  en: [
    { text: 'Ha, that sounds brilliant! Over here we’d say it was a piece of cake.' },
    { text: 'I’m absolutely knackered today, it’s been a long week. What about you?' },
    { voice: 'Hi! Just a quick voice note: I’m popping to the shops, but I’ll text you later. Cheers!', seconds: 7 },
    { text: 'It’s been a bit nippy here, so I stayed in with a cuppa and a good film.' },
    { text: 'That’s spot on! Fancy a call this weekend? Half English, half Spanish.' },
    { text: 'No worries at all, take your time. I’m not in a rush.' },
  ],
  es: [
    { text: '¡Qué guay! Aquí diríamos que eso es pan comido.' },
    { text: 'Hoy estoy hecha polvo, ha sido una semana larguísima. ¿Y tú qué tal?' },
    { voice: '¡Hola! Te mando un audio rápido: me voy a hacer la compra, luego te escribo. ¡Un abrazo!', seconds: 7 },
    { text: 'Aquí hace un frío que pela, así que me he quedado en casa con un café y una peli.' },
    { text: '¡Lo has clavado! ¿Te apetece una llamada el finde? Mitad y mitad.' },
    { text: 'Tranquilo, no hay prisa. Cuando puedas me cuentas.' },
  ],
  pt: [
    { text: 'Que massa! Aqui a gente diria que isso é moleza.' },
    { text: 'Hoje estou morta de cansaço, a semana foi longa. E você, tudo bem?' },
    { voice: 'Oi! Mando um áudio rapidinho: vou ao mercado, depois te escrevo. Beijo!', seconds: 6 },
    { text: 'Aqui está um frio de rachar, então fiquei em casa com um café e um filme.' },
    { text: 'Mandou bem! Bora fazer uma chamada no fim de semana? Metade e metade.' },
    { text: 'Fica tranquilo, sem pressa. Quando puder, me conta.' },
  ],
  fr: [
    { text: 'Trop bien ! Ici on dirait que c’est du gâteau.' },
    { text: 'Je suis crevée aujourd’hui, la semaine a été longue. Et toi, ça va ?' },
    { voice: 'Coucou ! Petit message vocal : je vais faire les courses, je t’écris plus tard. Bisous !', seconds: 7 },
    { text: 'Il fait un froid de canard ici, alors je suis restée chez moi avec un café et un film.' },
    { text: 'Nickel ! Ça te dit un appel ce week-end ? Moitié-moitié.' },
    { text: 'T’inquiète, rien ne presse. Tu me racontes quand tu peux.' },
  ],
};

/**
 * What the test partner sends after one of my messages: a correction when my message in its
 * language starts without a capital letter or ends without punctuation, then a reply that cycles
 * through the list above.
 */
export function testPartnerReplies(partner: User, history: Message[], mine: { text: string; lang?: Lang }): Omit<Message, 'id' | 'at'>[] {
  const lang = partner.native[0];
  const out: Omit<Message, 'id' | 'at'>[] = [];
  const text = mine.text.trim();
  if (text && mine.lang === lang) {
    let fixed = text.charAt(0).toUpperCase() + text.slice(1);
    if (lang === 'en') fixed = fixed.replace(/\bi\b/g, 'I');
    if (!/[.!?…]$/.test(fixed)) fixed += '.';
    if (fixed !== text) {
      const note = { en: 'Capital letter at the start and a full stop at the end.', es: 'Mayúscula al principio y punto al final.', pt: 'Letra maiúscula no começo e ponto no final.', fr: 'Majuscule au début et point à la fin.' }[lang];
      out.push({ from: partner.id, kind: 'correction', correction: { original: text, corrected: fixed, note } });
    }
  }
  const sent = history.filter((m) => m.from === partner.id && m.kind !== 'correction').length;
  const r = REPLIES[lang][sent % REPLIES[lang].length];
  out.push('text' in r
    ? { from: partner.id, kind: 'text', text: r.text, lang }
    : { from: partner.id, kind: 'voice', lang, voice: { seconds: r.seconds, transcript: r.voice } });
  return out;
}
