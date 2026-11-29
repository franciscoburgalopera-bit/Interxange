import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { useT } from '../i18n';
import { Icon } from '../components/Icon';
import { haptic, speak } from '../lib';
import type { Card } from '../data/types';

type Kind = 'choose' | 'order' | 'listen';
interface Exercise { kind: Kind; card: Card; options: string[]; words: string[] }

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Swaps two neighbouring words in the middle of a sentence to make a plausible but wrong option. */
function scramble(sentence: string): string | undefined {
  const w = sentence.split(/\s+/);
  if (w.length < 3) return undefined;
  const i = Math.max(0, Math.floor(w.length / 2) - 1);
  [w[i], w[i + 1]] = [w[i + 1], w[i]];
  const out = w.join(' ');
  return out === sentence ? undefined : out;
}

/** Turns due Notebook cards into short exercises: pick the right sentence, order the words, or pick what you hear. */
function buildExercises(cards: Card[]): Exercise[] {
  const due = cards.filter((c) => c.due <= Date.now()).slice(0, 8);
  return due.map((card, i) => {
    const others = cards.filter((c) => c.id !== card.id && c.lang === card.lang).map((c) => c.back);
    // Correction cards: the learner's original mistake plus a scrambled version, so only one option is right.
    // Vocabulary cards: other saved words are the distractors.
    const wrong = card.source === 'correction' ? card.front : others[0] ?? card.front;
    const extra = card.source === 'correction' ? scramble(card.back) : others.find((o) => o !== wrong && o !== card.back);
    const options = shuffle([card.back, wrong, ...(extra ? [extra] : [])].filter((v, k, a) => a.indexOf(v) === k));
    const words = card.back.split(/\s+/).filter(Boolean);
    const canOrder = card.source !== 'forum' && words.length >= 3 && words.length <= 10;
    const rota: Kind[] = canOrder ? ['choose', 'order', 'listen'] : ['choose', 'listen'];
    const kind = rota[i % rota.length];
    let shuffled = shuffle(words);
    if (kind === 'order' && shuffled.join(' ') === card.back) shuffled = [...words].reverse();
    return { kind, card, options, words: shuffled };
  });
}

export default function Review() {
  const t = useT();
  const s = useStore();
  const navigate = useNavigate();
  const [exercises] = useState(() => buildExercises(s.cards));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [built, setBuilt] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const ex = exercises[idx];

  useEffect(() => {
    if (ex?.kind === 'listen') speak(ex.card.back, ex.card.lang, 0.9);
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = useMemo(() => (ex?.kind === 'order' ? built.map((b) => ex.words[b]).join(' ') : picked), [ex, built, picked]);

  if (!exercises.length || !ex) {
    return <Finished total={exercises.length} right={right} onDone={() => navigate('/practice')} />;
  }

  const check = () => {
    const ok = (answer ?? '').trim() === ex.card.back.trim();
    setStatus(ok ? 'right' : 'wrong');
    if (ok) { setRight((r) => r + 1); setStreak((n) => n + 1); } else setStreak(0);
    haptic(ok ? 12 : 30);
    if (ok) speak(ex.card.back, ex.card.lang, 1);
  };
  const next = () => {
    s.reviewCard(ex.card.id, status === 'right' ? 2 : 0);
    setPicked(null);
    setBuilt([]);
    setStatus('idle');
    setIdx(idx + 1);
  };
  const title = ex.kind === 'choose' ? t('quizChoose') : ex.kind === 'order' ? t('quizOrder') : t('quizListen');
  const progress = (idx + (status === 'idle' ? 0 : 1)) / exercises.length;

  return (
    <div className="screen quiz">
      <header className="row gap-12" style={{ padding: '14px 16px 8px', flex: 'none' }}>
        <button className="icon-btn" aria-label={t('close')} onClick={() => navigate('/practice')} style={{ marginLeft: -8 }}><Icon name="close" /></button>
        <div className="quiz-progress grow" role="progressbar" aria-valuemin={0} aria-valuemax={exercises.length} aria-valuenow={idx}>
          <span style={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
        {streak >= 2 && <span key={streak} className="quiz-streak num">{t('inARow', { n: streak })}</span>}
      </header>

      <div className="scroll" style={{ padding: '12px 16px 24px' }}>
        <section key={idx} className="quiz-in">
          <h1 style={{ fontSize: 22, lineHeight: '28px', fontWeight: 700, letterSpacing: '-0.01em' }}>{title}</h1>

          {ex.kind === 'choose' && ex.card.source !== 'correction' && (
            <p className="quiz-prompt">{ex.card.front}</p>
          )}

          {ex.kind === 'listen' && (
            <button className="quiz-speaker press" onClick={() => speak(ex.card.back, ex.card.lang, 0.9)} aria-label={t('replay')}>
              <Icon name="speaker" size={34} stroke={1.8} />
            </button>
          )}

          {(ex.kind === 'choose' || ex.kind === 'listen') && (
            <div className="stack gap-10" style={{ marginTop: 20 }}>
              {ex.options.map((o) => {
                const state = status === 'idle' ? (picked === o ? 'picked' : '') : o === ex.card.back ? 'right' : picked === o ? 'wrong' : 'dim';
                return (
                  <button key={o} className={`quiz-option ${state}`} disabled={status !== 'idle'} onClick={() => { setPicked(o); haptic(6); }} aria-pressed={picked === o}>
                    {o}
                  </button>
                );
              })}
            </div>
          )}

          {ex.kind === 'order' && (
            <>
              <div className={`quiz-answer ${status}`} aria-live="polite">
                {built.map((b, k) => (
                  <button key={`${b}-${k}`} className="quiz-word in" disabled={status !== 'idle'} onClick={() => setBuilt(built.filter((x) => x !== b))}>{ex.words[b]}</button>
                ))}
              </div>
              <div className="quiz-bank">
                {ex.words.map((w, b) => (
                  <span key={b} className="quiz-slot">
                    <button className={`quiz-word${built.includes(b) ? ' used' : ''}`} disabled={built.includes(b) || status !== 'idle'} onClick={() => { setBuilt([...built, b]); haptic(6); }}>{w}</button>
                  </span>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {status === 'idle' ? (
        <div style={{ flex: 'none', padding: '12px 16px calc(16px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--line)' }}>
          <button className="quiz-cta" disabled={!answer} onClick={check}>{t('check')}</button>
        </div>
      ) : (
        <div className={`quiz-feedback ${status}`} role="status">
          <p className="row gap-8" style={{ fontSize: 20, fontWeight: 700 }}>
            <span className="quiz-badge"><Icon name={status === 'right' ? 'check' : 'close'} size={18} stroke={3} /></span>
            {status === 'right' ? t('feedbackRight') : t('feedbackWrong')}
          </p>
          {status === 'wrong' && <p style={{ marginTop: 6, fontSize: 16, lineHeight: '22px', fontWeight: 600 }}>{ex.card.back}</p>}
          {ex.card.note && <p style={{ marginTop: 4, fontSize: 14, lineHeight: '20px', opacity: 0.85 }}>{ex.card.note}</p>}
          <button className="quiz-cta" style={{ marginTop: 14 }} onClick={next}>{t('continueBtn')}</button>
        </div>
      )}
    </div>
  );
}

function Finished({ total, right, onDone }: { total: number; right: number; onDone: () => void }) {
  const t = useT();
  const xp = right * 10 + (total - right) * 2;
  const dots = Array.from({ length: 14 }, (_, i) => i);
  const colors = ['var(--accent)', 'var(--green)', 'var(--orange)', 'var(--pink)', 'var(--indigo)', 'var(--yellow)'];
  return (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
      <div style={{ position: 'relative', width: 120, height: 120 }}>
        {total > 0 && dots.map((i) => (
          <span key={i} className="confetti" style={{ background: colors[i % colors.length], transform: `rotate(${(360 / dots.length) * i}deg)`, animationDelay: `${(i % 4) * 30}ms` }} />
        ))}
        <span className="quiz-trophy"><Icon name="check" size={52} stroke={3} /></span>
      </div>
      <h1 className="h1" style={{ marginTop: 20 }}>{total ? t('quizDone') : t('allCaughtUp')}</h1>
      {total > 0 ? (
        <div className="row gap-12" style={{ marginTop: 18 }}>
          <div className="quiz-stat" style={{ borderColor: 'var(--orange)' }}><span style={{ background: 'var(--orange)' }}>XP</span><strong className="num">+{xp}</strong></div>
          <div className="quiz-stat" style={{ borderColor: 'var(--green)' }}><span style={{ background: 'var(--green)' }}>{t('quizAccuracy')}</span><strong className="num">{Math.round((right / total) * 100)}%</strong></div>
        </div>
      ) : (
        <p className="small" style={{ marginTop: 8 }}>{t('nextReviewSoon')}</p>
      )}
      {total > 0 && <p className="small num" style={{ marginTop: 14 }}>{t('quizScore', { right, total })}</p>}
      <button className="quiz-cta" style={{ marginTop: 28, maxWidth: 320 }} onClick={onDone}>{t('continueBtn')}</button>
    </div>
  );
}
