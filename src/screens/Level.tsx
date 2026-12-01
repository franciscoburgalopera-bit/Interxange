import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { TopBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { haptic, langLabel, langName } from '../lib';
import { CHECK_LEVELS, LEVEL_CHECK, scoreCheck, type CheckAnswer, type CheckItem, type CheckLevel, type CheckResult, type Topic } from '../data/levelTest';
import { LANGS, type Lang, type Level } from '../data/types';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "Between A2 and B1", "A1 (starting out)" or "C1 or above". */
function useRange() {
  const t = useT();
  return (r: Pick<CheckResult, 'low' | 'high'>) =>
    !r.low ? t('levelRangeStart') : !r.high ? t('levelRangeTop', { level: r.low }) : t('levelRange', { low: r.low, high: r.high });
}

export function LevelHome() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const range = useRange();
  const learning = s.me.learning.map((l) => l.lang);
  const others = LANGS.filter((l) => !learning.includes(l) && !s.me.native.includes(l));
  const last = (lang: Lang) => s.levelChecks.find((r) => r.lang === lang);

  const row = (lang: Lang) => {
    const r = last(lang);
    return (
      <li key={lang} className="card" style={{ marginBottom: 10 }}>
        <div className="row between gap-12">
          <div className="grow">
            <p style={{ fontSize: 17, lineHeight: '22px', fontWeight: 600 }}>{langLabel(lang, locale)}</p>
            <p className="meta num" style={{ marginTop: 2 }}>
              {r ? <>{range(r)} · {new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(r.at)}</> : t('levelNotDone')}
            </p>
          </div>
          <Link to={`/practice/level/${lang}`} className={`btn btn-sm ${r ? 'btn-outline' : 'btn-primary'}`} style={{ flex: 'none' }}>{r ? t('levelRepeat') : t('levelStart')}</Link>
        </div>
        {r && (
          <div style={{ marginTop: 12 }}>
            <TopicLists r={r} compact />
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="screen">
      <TopBar title={t('levelTitle')} back="/practice" />
      <div className="scroll pad" style={{ paddingTop: 16, paddingBottom: 32 }}>
        <p className="body">{t('levelIntro')}</p>
        <p className="row gap-8 meta" style={{ marginTop: 8, alignItems: 'flex-start' }}><Icon name="shield" size={14} stroke={1.8} style={{ flex: 'none', marginTop: 2 }} />{t('levelNotOfficial')}</p>
        <h2 className="label" style={{ margin: '22px 0 8px' }}>{t('levelYourLanguages')}</h2>
        <ul>{learning.map(row)}</ul>
        {others.length > 0 && (
          <>
            <h2 className="label" style={{ margin: '18px 0 8px' }}>{t('levelOtherLanguages')}</h2>
            <ul>{others.map(row)}</ul>
          </>
        )}
      </div>
    </div>
  );
}

function TopicLists({ r, compact = false }: { r: CheckResult; compact?: boolean }) {
  const t = useT();
  const lists: { key: 'mastered' | 'review' | 'learn'; icon: 'check' | 'rotate' | 'plus'; color: string; items: Topic[] }[] = [
    { key: 'mastered', icon: 'check', color: 'var(--success)', items: r.mastered },
    { key: 'review', icon: 'rotate', color: 'var(--orange-text)', items: r.review },
    { key: 'learn', icon: 'plus', color: 'var(--accent)', items: r.learn },
  ];
  return (
    <div className="stack" style={{ gap: compact ? 6 : 14 }}>
      {lists.filter((l) => l.items.length > 0).map((l) => (
        <div key={l.key} className={compact ? 'row gap-8' : undefined} style={compact ? { alignItems: 'flex-start' } : undefined}>
          <p className="row gap-6" style={{ fontSize: compact ? 13 : 15, fontWeight: 600, color: l.color, flex: 'none', minWidth: compact ? 108 : undefined }}>
            <Icon name={l.icon} size={compact ? 14 : 16} stroke={2} />{t(`levelList_${l.key}`)}
          </p>
          {compact ? (
            <p className="small" style={{ fontSize: 13 }}>{l.items.map((x) => t(`topic_${x}`)).join(' · ')}</p>
          ) : (
            <div className="row gap-8" style={{ flexWrap: 'wrap', marginTop: 8 }}>
              {l.items.map((x) => <span key={x} className="chip static">{t(`topic_${x}`)}</span>)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function LevelCheck() {
  const { lang = 'en' } = useParams();
  const l = (LANGS.includes(lang as Lang) ? lang : 'en') as Lang;
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  // Questions grouped by level, each level shuffled once; options shuffled once per question.
  const byLevel = useMemo(() => {
    const m = new Map<CheckLevel, (CheckItem & { shown: string[] })[]>();
    CHECK_LEVELS.forEach((lv) => m.set(lv, shuffle(LEVEL_CHECK[l].filter((i) => i.level === lv)).map((i) => ({ ...i, shown: shuffle(i.options) }))));
    return m;
  }, [l]);
  const [levelIdx, setLevelIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<CheckAnswer[]>([]);
  const [picked, setPicked] = useState<string | null | undefined>(undefined); // undefined = not answered, null = "I don't know"
  const [result, setResult] = useState<CheckResult | null>(null);

  const level = CHECK_LEVELS[levelIdx];
  const items = byLevel.get(level)!;
  const item = items[qIdx];
  const answered = picked !== undefined;
  const correct = item?.options[0];
  const maxQuestions = CHECK_LEVELS.length * 3;

  const choose = (opt: string | null) => {
    if (answered) return;
    haptic(6);
    setPicked(opt);
    setAnswers((a) => [...a, { id: item.id, picked: opt, right: opt === correct }]);
  };

  const next = () => {
    const done = [...answers];
    const levelAnswers = done.filter((a) => items.some((i) => i.id === a.id));
    if (qIdx + 1 < items.length) { setQIdx(qIdx + 1); setPicked(undefined); return; }
    // Level finished: go up only when at least 2 of 3 were right.
    const passed = levelAnswers.filter((a) => a.right).length >= 2;
    if (passed && levelIdx + 1 < CHECK_LEVELS.length) { setLevelIdx(levelIdx + 1); setQIdx(0); setPicked(undefined); return; }
    const r = scoreCheck(l, done);
    s.saveLevelCheck(r);
    setResult(r);
  };

  if (result) return <LevelResult r={result} onDone={() => navigate('/practice/level', { replace: true })} />;

  return (
    <div className="screen">
      <div className="row gap-12" style={{ flex: 'none', padding: '14px 16px 10px' }}>
        <button className="icon-btn" aria-label={t('close')} onClick={() => navigate('/practice/level')}><Icon name="close" size={22} /></button>
        <div className="quiz-progress grow" aria-hidden="true"><span style={{ width: `${Math.max(3, Math.round((answers.length / maxQuestions) * 100))}%` }} /></div>
        <span className="meta num" style={{ flex: 'none' }}>{t('levelQuestionN', { n: answers.length + (answered ? 0 : 1) })}</span>
      </div>
      <div className="scroll" style={{ padding: '12px 16px 24px' }}>
        <section key={item.id} className="quiz-in">
          <p className="label">{t('levelCheckOf', { lang: langName(l, locale) })}</p>
          <h1 style={{ marginTop: 6, fontSize: 18, lineHeight: '24px', fontWeight: 600 }}>{t('levelPrompt')}</h1>
          <p className="quiz-prompt" lang={l}>{item.q.split('___').map((part, k, arr) => (
            <span key={k}>{part}{k < arr.length - 1 && <span style={{ display: 'inline-block', minWidth: 56, borderBottom: '1.5px solid var(--ink-3)', margin: '0 4px', color: answered ? (picked === correct ? 'var(--success)' : 'var(--error)') : 'inherit', fontWeight: 600 }}>{answered ? correct : ' '}</span>}</span>
          ))}</p>
          <div className="stack gap-10 quiz-options" style={{ marginTop: 20 }} lang={l}>
            {item.shown.map((o) => {
              const state = !answered ? '' : o === correct ? 'right' : picked === o ? 'wrong' : 'dim';
              return <button key={o} className={`quiz-option ${state}`} disabled={answered} onClick={() => choose(o)}>{o}</button>;
            })}
          </div>
          {!answered && <button className="btn btn-block" style={{ marginTop: 12, color: 'var(--ink-2)' }} onClick={() => choose(null)}>{t('levelDontKnow')}</button>}
        </section>
      </div>
      {answered && (
        <div className={`quiz-feedback ${picked === correct ? 'right' : 'wrong'}`} role="status">
          <p style={{ fontSize: 16, fontWeight: 600 }}>{picked === correct ? t('levelRight') : picked === null ? t('levelNoWorries') : t('levelAlmost')}</p>
          {picked !== correct && <p style={{ marginTop: 4, fontSize: 16, lineHeight: '22px', fontWeight: 600 }} lang={l}>{item.q.replace('___', correct)}</p>}
          <button className="quiz-cta" style={{ marginTop: 14 }} onClick={next}>{t('continueBtn')}</button>
        </div>
      )}
    </div>
  );
}

function LevelResult({ r, onDone }: { r: CheckResult; onDone: () => void }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const range = useRange();
  const [added, setAdded] = useState(false);
  const missed = r.answers.filter((a) => !a.right).map((a) => LEVEL_CHECK[r.lang].find((i) => i.id === a.id)!);
  const learning = s.me.learning.find((x) => x.lang === r.lang);
  const suggested: Level = (r.low ?? 'A1') as Level;
  const canUpdate = !!learning && learning.level !== suggested;

  const addMissed = () => {
    missed.forEach((i) => s.saveCard({ lang: r.lang, front: i.q, back: i.q.replace('___', i.options[0]), note: t(`topic_${i.topic}`), source: 'manual' }));
    setAdded(true);
    s.showToast(t('levelAddedToReview', { n: missed.length }));
  };

  return (
    <div className="screen">
      <TopBar title={t('levelResultTitle')} back={false} />
      <div className="scroll pad" style={{ paddingTop: 20, paddingBottom: 24 }}>
        <p className="label">{langLabel(r.lang, locale)}</p>
        <p style={{ marginTop: 4, fontSize: 30, lineHeight: '36px', fontWeight: 700, letterSpacing: '-0.02em' }}>{range(r)}</p>
        <p className="small num" style={{ marginTop: 6 }}>{t('levelScore', { right: r.right, total: r.total })}</p>
        <p className="row gap-8 meta" style={{ marginTop: 10, alignItems: 'flex-start' }}><Icon name="shield" size={14} stroke={1.8} style={{ flex: 'none', marginTop: 2 }} />{t('levelNotOfficial')}</p>

        <div className="card" style={{ marginTop: 20 }}>
          <TopicLists r={r} />
        </div>

        <div className="stack gap-8" style={{ marginTop: 20 }}>
          {missed.length > 0 && (
            <button className="btn btn-outline btn-block" disabled={added} onClick={addMissed}>
              <Icon name="bookmark" size={18} stroke={1.8} />{added ? t('levelAddedShort') : t('levelAddMissed', { n: missed.length })}
            </button>
          )}
          {canUpdate && (
            <button className="btn btn-outline btn-block" onClick={() => {
              s.updateMe({ learning: s.me.learning.map((x) => (x.lang === r.lang ? { ...x, level: suggested } : x)) });
              s.showToast(t('levelProfileUpdated', { level: suggested }));
            }}>{t('levelUpdateProfile', { level: suggested })}</button>
          )}
          <button className="btn btn-primary btn-block" onClick={onDone}>{t('levelDone')}</button>
        </div>
      </div>
    </div>
  );
}
